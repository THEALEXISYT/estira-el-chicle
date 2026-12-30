// Saber si hay una versión nueva y, solo cuando la persona lo pide, instalarla.
import type { EngineInterface } from 'claude-code'
import type { Ajustes } from '../ajustes/tipos'
import { IDIOMAS, type Lengua } from '../idiomas'
import { esVersion, mayor, mercadoDe, versionDe } from '../logica/version'
import { leeLinea } from './linea'
import { memoria } from './memoria'

/** Lo único que se pide a la red. No lleva ningún dato de la persona. */
export const URL_VERSION = 'https://raw.githubusercontent.com/THEALEXISYT/estira-el-chicle/main/estira-el-chicle/.claude-plugin/plugin.json'
const UN_DIA = 24 * 60 * 60 * 1000

type Revisado = { cuando: number; ultima?: string }

async function instalada($: EngineInterface): Promise<string | undefined> {
  return $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).then(t => versionDe(String(t)), () => undefined)
}

async function publicada($: EngineInterface): Promise<string | undefined> {
  try {
    const r = await $.http.fetch(URL_VERSION, { timeoutMs: 8000 })
    return r.ok ? versionDe(r.text) : undefined
  } catch {
    return undefined
  }
}

/** La primera sesión con una versión nueva lo dice una vez. En una instalación nueva no. */
async function estrena($: EngineInterface, lengua: Lengua, actual: string): Promise<void> {
  const antes = await $.store.get('version')
  if (antes === actual) return
  await $.store.set('version', actual)
  // Hasta la 2.4.7 no se guardaba la versión: se sabe que había otra si sigue su carpeta junto a esta.
  const habia = esVersion(antes)
    ? mayor(actual, antes)
    : mercadoDe($.plugin.root) !== undefined &&
      (await $.fs.list($.plugin.root.replace(/[\\/][^\\/]+[\\/]?$/, '')).then(l => l.some(x => esVersion(x.name) && mayor(actual, x.name)), () => false))
  if (habia) await $.ui.toast(IDIOMAS[lengua].actualizacion.estrenada(actual), { timeoutMs: 10_000 })
}

/** Como mucho una petición al día; entre medias se usa lo último que se supo. */
async function busca($: EngineInterface, { lengua }: Ajustes, actual: string): Promise<void> {
  const ahora = await $.clock.now()
  let { cuando, ultima } = ((await $.store.get('revisado')) ?? {}) as Partial<Revisado>
  if (cuando === undefined || ahora - cuando >= UN_DIA || ahora < cuando) {
    // Se anota antes de pedir: un fallo también cuenta.
    await $.store.set('revisado', { cuando: ahora, ...(ultima && { ultima }) })
    const leida = await publicada($)
    if (leida) await $.store.set('revisado', { cuando: ahora, ultima: (ultima = leida) })
  }
  if (!esVersion(ultima) || !mayor(ultima, actual) || (await $.store.get('descartada')) === ultima) return
  memoria.nueva = { version: ultima }
  $.ui.invalidate('ui.render')
  if ((await leeLinea($)) === 'oculta') await $.ui.toast(IDIOMAS[lengua].actualizacion.hayToast(ultima), { timeoutMs: 10_000 })
}

/** Al empezar la sesión, ya sin hacer esperar a nadie. Si algo falla, no se dice nada. */
export async function alArrancar($: EngineInterface, ajustes: Ajustes): Promise<void> {
  try {
    const actual = await instalada($)
    if (!actual) return
    await estrena($, ajustes.lengua, actual)
    if (ajustes.funciones.comprobarActualizaciones) await busca($, ajustes, actual)
  } catch {
    // Sin red o sin almacén: se probará otro día.
  }
}

export async function descarta($: EngineInterface): Promise<void> {
  const version = memoria.nueva?.version
  memoria.nueva = undefined
  if (version) await $.store.set('descartada', version)
  $.ui.invalidate('ui.render')
}

async function corre($: EngineInterface, argv: string[], timeoutMs = 120_000): Promise<boolean> {
  try {
    return (await $.process.run(argv, { timeoutMs })).exitCode === 0
  } catch {
    return false
  }
}

/** En la app de escritorio `claude` puede no estar en el PATH: primero la ruta que da el propio Claude Code. */
async function ejecutable($: EngineInterface): Promise<string | undefined> {
  const dado = await $.env.get('CLAUDE_CODE_EXECPATH')
  const casa = await $.env.get('HOME')
  const posibles = [dado, 'claude', casa && `${casa}/.local/bin/claude`, casa && `${casa}/.claude/local/claude`, '/opt/homebrew/bin/claude', '/usr/local/bin/claude']
  for (const uno of posibles) if (uno && (await corre($, [uno, '--version'], 15_000))) return uno
  return undefined
}

async function instala($: EngineInterface, lengua: Lengua, version: string): Promise<{ texto: string; bien: boolean }> {
  const m = IDIOMAS[lengua].actualizacion
  const mercado = mercadoDe($.plugin.root)
  if (!mercado) return { bien: false, texto: m.sinMarketplace(version) }
  const claude = await ejecutable($)
  const bien =
    claude !== undefined &&
    (await corre($, [claude, 'plugin', 'marketplace', 'update', mercado])) &&
    (await corre($, [claude, 'plugin', 'update', `estira-el-chicle@${mercado}`])) &&
    // La orden también acaba bien sin haber cambiado nada: solo vale si la versión nueva está en disco.
    (await $.fs.exists(`${$.plugin.root.replace(/[\\/][^\\/]+[\\/]?$/, '')}/${version}/.claude-plugin/plugin.json`).catch(() => false))
  return { bien, texto: bien ? m.hecha(version) : m.aMano(version, mercado) }
}

/** El botón: instala la versión avisada y deja el resultado en la línea. */
export async function actualiza($: EngineInterface, lengua: Lengua): Promise<string | undefined> {
  const nueva = memoria.nueva
  if (!nueva || nueva.enCurso) return undefined
  memoria.nueva = { version: nueva.version, enCurso: true }
  $.ui.invalidate('ui.render')
  const { bien, texto } = await instala($, lengua, nueva.version)
  memoria.nueva = { version: nueva.version, resultado: texto, ...(bien && { hecha: true }) }
  $.ui.invalidate('ui.render')
  return texto
}

/** `/chicle actualizar`: comprueba ahora y, si hay versión nueva, la instala. */
export async function comprueba($: EngineInterface, lengua: Lengua): Promise<string> {
  const m = IDIOMAS[lengua].actualizacion
  const actual = await instalada($)
  const ultima = await publicada($)
  if (!actual || !ultima) return m.noComprobada
  await $.store.set('revisado', { cuando: await $.clock.now(), ultima }).catch(() => {})
  if (!mayor(ultima, actual)) return m.alDia(actual)
  if (memoria.nueva?.version !== ultima) memoria.nueva = { version: ultima }
  if (memoria.nueva.hecha) return memoria.nueva.resultado!
  return (await actualiza($, lengua)) ?? m.enCurso
}
