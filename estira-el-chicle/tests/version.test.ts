// Aviso de versión nueva y botón de actualizar, con red y procesos simulados.
import { describe, expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'
import { porDefecto } from '../hooks/ajustes/porDefecto'
import { leeMensaje } from '../hooks/logica/mensaje'
import { mayor, mercadoDe, versionDe } from '../hooks/logica/version'
import { memoria } from '../hooks/sesion/memoria'
import { actualiza } from '../hooks/sesion/version'

const BANDA = {
  plugin: 'estira-el-chicle', surface: 'terminal',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

type Opciones = { publicada?: string | 'sin red'; archivo?: string; guardado?: Record<string, unknown> }

function sesion(on: On, { publicada = '9.0.0', archivo, guardado = {} }: Opciones = {}) {
  const visto = { pedidas: [] as string[], ordenes: [] as (readonly string[])[], avisos: [] as string[] }
  const reloj = mock.clock(on, { now: 1_000_000_000 })
  mock.store(on, guardado)
  mock.env(on, { HOME: '/casa', CLAUDE_CODE_EXECPATH: '/app/claude' })
  on('env.set', () => ({ value: {} }))
  on('fs.exists', (_, e) => ({ value: e.path.endsWith('estira-el-chicle.json') && archivo !== undefined }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('plugin.json') ? '{"version":"2.4.8"}' : (archivo ?? '') }))
  on('fs.list', () => ({ value: [] }))
  on('settings.read', () => ({ value: {} }))
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('session.surfaces', () => ({ value: ['terminal'] as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('agent.register', (_, e) => ({ value: { agent: e.name } }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.toast', (_, e) => {
    visto.avisos.push(e.text ?? '')
    return { value: undefined }
  })
  on('http.fetch', (_, e) => {
    visto.pedidas.push(e.url)
    if (publicada === 'sin red') throw new Error('offline')
    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ version: publicada }) } }
  })
  on('process.run', (_, e) => {
    visto.ordenes.push(e.argv)
    return { value: { exitCode: 0, stdout: '', stderr: '' } as never }
  })
  return { ...visto, reloj }
}

async function arranca($: Engine, reloj: ReturnType<typeof mock.clock>) {
  await $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })
  await reloj.advance(10)
}

const chicle = async ($: Engine, args: string) => (await $.command.run({ command: 'chicle', args } as never)).text

describe('versiones', () => {
  test('se comparan por números y solo se aceptan tres', () => {
    expect(mayor('2.4.10', '2.4.9')).toBe(true)
    expect(mayor('3.0.0', '2.9.9')).toBe(true)
    expect(mayor('2.4.8', '2.4.8')).toBe(false)
    expect(mayor('2.4.7', '2.4.8')).toBe(false)
    for (const mala of ['2.4', '2.4.9-beta', 'v2.4.9', '2.4.9; rm', '<b>']) expect(versionDe(JSON.stringify({ version: mala }))).toBeUndefined()
    expect(versionDe('<html>')).toBeUndefined()
  })

  test('el marketplace sale de la ruta de la caché', () => {
    expect(mercadoDe('/casa/.claude/plugins/cache/mi-tienda/estira-el-chicle/2.4.8')).toBe('mi-tienda')
    for (const otra of ['/proyectos/repo/estira-el-chicle', '/x/plugins/cache/--all/estira-el-chicle/1.0.0', '/x/plugins/cache/m/otro/1.0.0']) expect(mercadoDe(otra)).toBeUndefined()
  })
})

describe('palabras cortas', () => {
  const tipo = (t: string) => leeMensaje(t, porDefecto('es')).tipo

  test('«ya», «listo» o «done» siguen con lo mismo', () => {
    for (const t of ['ya', 'Listo', 'hecho.', 'ya está', 'ya ta', 'done', 'ready', 'vale, ya está']) expect(tipo(t)).toBe('continua')
  })

  test('una tarea que empieza igual sigue siendo tarea', () => {
    for (const t of ['ya no funciona', 'esta mal', 'está listo el informe?', 'hecho un desastre, arréglalo']) expect(tipo(t)).toBe('tarea')
  })
})

describe('aviso de versión nueva', () => {
  test('pregunta como mucho una vez cada 24 horas', async ($, on) => {
    const s = sesion(on)
    await arranca($, s.reloj)
    await arranca($, s.reloj)
    expect(s.pedidas).toHaveLength(1)
    await s.reloj.advance(24 * 60 * 60 * 1000)
    await arranca($, s.reloj)
    expect(s.pedidas).toHaveLength(2)
  })

  test('sin red no falla ni avisa, y no insiste ese día', async ($, on) => {
    const s = sesion(on, { publicada: 'sin red' })
    await arranca($, s.reloj)
    await arranca($, s.reloj)
    expect(s.pedidas).toHaveLength(1)
    expect(s.avisos).toEqual([])
    expect(await chicle($, 'actualizar')).toContain('No se ha podido comprobar')
    expect(s.ordenes).toEqual([])
  })

  test('apagado no pregunta', async ($, on) => {
    const s = sesion(on, { archivo: '{"funciones":{"comprobarActualizaciones":false}}' })
    await arranca($, s.reloj)
    expect(s.pedidas).toEqual([])
  })

  test('avisa en la línea y no ejecuta nada sin pulsar; ocultar no vuelve a insistir', async ($, on) => {
    const s = sesion(on)
    await arranca($, s.reloj)
    const linea = async () => JSON.stringify(await $.ui.render(BANDA as never))
    expect(await linea()).toContain('9.0.0')
    expect(s.ordenes).toEqual([])
    await $.ui.press({ plugin: 'estira-el-chicle', key: 'ocultar-version' } as never)
    await arranca($, s.reloj)
    expect(await linea()).not.toContain('9.0.0')
  })

  test('al cambiar de versión lo dice una sola vez; en una instalación nueva no', async ($, on) => {
    const s = sesion(on, { publicada: '2.4.8', guardado: { version: '2.4.7' } })
    await arranca($, s.reloj)
    await arranca($, s.reloj)
    expect(s.avisos.filter(a => a.includes('Actualizado a 2.4.8'))).toHaveLength(1)
  })

  test('instalación nueva sin aviso', async ($, on) => {
    const s = sesion(on, { publicada: '2.4.8' })
    await arranca($, s.reloj)
    expect(s.avisos).toEqual([])
  })
})

// La raíz del plugin en las pruebas es la del repositorio: la instalación desde marketplace se prueba con una sesión de mentira.
function deMarketplace({ falla, sinEfecto, sinClaude }: { falla?: string; sinEfecto?: boolean; sinClaude?: boolean } = {}) {
  const ordenes: string[] = []
  const vistas: string[] = []
  const $ = {
    plugin: { name: 'estira-el-chicle', root: '/casa/.claude/plugins/cache/mi-tienda/estira-el-chicle/2.4.8' },
    env: { get: async (n: string) => ({ HOME: '/casa', CLAUDE_CODE_EXECPATH: '/app/claude' })[n] },
    ui: { invalidate: () => {} },
    fs: { exists: async (ruta: string) => (vistas.push(ruta), !sinEfecto) },
    process: {
      run: async (argv: string[]) => {
        ordenes.push(argv.join(' '))
        if (sinClaude) throw new Error('ENOENT')
        return { exitCode: falla !== undefined && argv.join(' ').includes(falla) ? 1 : 0 }
      },
    },
  } as never
  memoria.nueva = { version: '9.0.0' }
  return { $, ordenes, vistas }
}

describe('actualizar', () => {
  test('desde marketplace ejecuta las dos órdenes y comprueba que la versión está en disco', async () => {
    const s = deMarketplace()
    expect(await actualiza(s.$, 'es')).toContain('Se aplica al reiniciar')
    expect(s.ordenes).toEqual(['/app/claude --version', '/app/claude plugin marketplace update mi-tienda', '/app/claude plugin update estira-el-chicle@mi-tienda'])
    expect(s.vistas).toEqual(['/casa/.claude/plugins/cache/mi-tienda/estira-el-chicle/9.0.0/.claude-plugin/plugin.json'])
    expect(memoria.nueva?.hecha).toBe(true)
  })

  test('si algo falla, o no cambia nada, da las órdenes a mano', async () => {
    for (const como of [{ falla: 'marketplace update' }, { falla: 'plugin update' }, { sinEfecto: true }, { sinClaude: true }]) {
      const s = deMarketplace(como)
      expect(await actualiza(s.$, 'es')).toContain('claude plugin update estira-el-chicle@mi-tienda')
      expect(memoria.nueva?.hecha).toBeUndefined()
    }
  })

  test('el botón sin marketplace da instrucciones y no ejecuta nada', async ($, on) => {
    const s = sesion(on)
    await arranca($, s.reloj)
    await $.ui.render(BANDA as never)
    await $.ui.press({ plugin: 'estira-el-chicle', key: 'actualizar' } as never)
    expect(JSON.stringify(await $.ui.render(BANDA as never))).toContain('no es de un marketplace')
    expect(s.ordenes).toEqual([])
  })

  test('ya al día', async ($, on) => {
    const s = sesion(on, { publicada: '2.4.8' })
    expect(await chicle($, 'update')).toContain('última versión')
    expect(s.ordenes).toEqual([])
  })
})
