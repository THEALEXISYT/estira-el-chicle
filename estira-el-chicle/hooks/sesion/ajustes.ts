// Carga ~/.claude/estira-el-chicle.json.
import type { EngineInterface } from 'claude-code'
import type { Ajustes } from '../ajustes/tipos'
import { leeAjustes } from '../ajustes/validar'
import { detectaLengua, IDIOMAS, type Lengua } from '../idiomas'
import { temporal } from './limite'
import { memoria } from './memoria'

export const ARCHIVO = 'estira-el-chicle.json'

export async function ruta($: EngineInterface): Promise<string | undefined> {
  const casa = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
  const carpeta = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? (casa && `${casa}/.claude`)
  return carpeta ? `${carpeta}/${ARCHIVO}` : undefined
}

/** El idioma de las respuestas elegido en Claude Code y, si no hay, el del sistema. */
async function lenguaDelSistema($: EngineInterface): Promise<Lengua> {
  const elegido = await $.settings.read().then(s => s.language, () => undefined)
  return detectaLengua(elegido, await $.env.get('LC_ALL'), await $.env.get('LC_MESSAGES'), await $.env.get('LANG'))
}

export async function cargaAjustes($: EngineInterface): Promise<Ajustes> {
  const sistema = await lenguaDelSistema($)
  const donde = await ruta($)
  let contenido: string | undefined
  try {
    if (donde && (await $.fs.exists(donde))) contenido = String(await $.fs.read(donde))
  } catch {
    $.ui.log(`${ARCHIVO}: ${IDIOMAS[sistema].avisos.noLeido}`)
  }
  const { ajustes: delArchivo, avisos } = leeAjustes(contenido, sistema)
  memoria.archivo = { contenido, sistema, ahorro: delArchivo.ahorro }
  const elegido = await temporal($)
  const ajustes = elegido ? leeAjustes(contenido, sistema, elegido).ajustes : delArchivo
  for (const aviso of avisos) $.ui.log(`${ARCHIVO}: ${aviso}`)
  if (avisos.length) $.ui.toast(IDIOMAS[ajustes.lengua].avisos.revisa(ARCHIVO, avisos[0]!, avisos.length - 1), { timeoutMs: 10_000 })
  memoria.ajustes = ajustes
  return ajustes
}

export async function ajustesActuales($: EngineInterface): Promise<Ajustes> {
  const { ajustes, archivo } = memoria
  if (!ajustes || !archivo) return cargaAjustes($)
  // El modo puede haberlo cambiado otra conversación, o haber caducado.
  const elegido = await temporal($)
  if ((elegido ?? archivo.ahorro) === ajustes.ahorro) return ajustes
  memoria.ajustes = leeAjustes(archivo.contenido, archivo.sistema, elegido).ajustes
  // Lo aprendido con el modo anterior ya no vale.
  memoria.completo = undefined
  memoria.negado = false
  memoria.intentado.clear()
  return memoria.ajustes
}
