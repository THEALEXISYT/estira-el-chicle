// Carga ~/.claude/estira-el-chicle.json.
import type { EngineInterface } from 'claude-code'
import type { Ajustes } from '../ajustes/tipos'
import { leeAjustes } from '../ajustes/validar'
import { memoria } from './memoria'

const ARCHIVO = 'estira-el-chicle.json'

async function contenido($: EngineInterface): Promise<string | undefined> {
  const casa = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE'))
  const carpeta = (await $.env.get('CLAUDE_CONFIG_DIR')) ?? (casa && `${casa}/.claude`)
  if (!carpeta) return undefined
  try {
    const ruta = `${carpeta}/${ARCHIVO}`
    return (await $.fs.exists(ruta)) ? String(await $.fs.read(ruta)) : undefined
  } catch {
    $.ui.log(`${ARCHIVO}: no se ha podido leer; se usan los valores de serie.`)
    return undefined
  }
}

export async function cargaAjustes($: EngineInterface): Promise<Ajustes> {
  const { ajustes, avisos } = leeAjustes(await contenido($))
  for (const aviso of avisos) $.ui.log(`${ARCHIVO}: ${aviso}`)
  if (avisos.length) $.ui.toast(`Revisa ${ARCHIVO}: ${avisos[0]}${avisos.length > 1 ? ` (y ${avisos.length - 1} más)` : ''}`, { timeoutMs: 10_000 })
  memoria.ajustes = ajustes
  return ajustes
}

export async function ajustesActuales($: EngineInterface): Promise<Ajustes> {
  return memoria.ajustes ?? cargaAjustes($)
}
