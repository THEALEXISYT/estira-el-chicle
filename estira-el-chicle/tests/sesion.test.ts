// El plugin entero sobre una sesión simulada.
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

type Opciones = { archivo?: string; entorno?: Record<string, string> }

const BANDA = {
  plugin: 'estira-el-chicle', surface: 'terminal',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

function sesion(on: On, { archivo, entorno = {} }: Opciones = {}) {
  const visto = { ayudantes: [] as { name: string; model?: string }[], avisos: [] as string[], pasos: [] as { model: string; effort?: unknown }[], enviados: [] as string[], lanzados: [] as (string | undefined)[] }
  const reloj = mock.clock(on)
  const variables: Record<string, string> = { HOME: '/casa', ...entorno }
  on('env.get', (_, e) => ({ value: variables[e.name] }))
  on('env.set', () => ({ value: {} }))
  on('fs.exists', (_, e) => ({ value: archivo !== undefined && e.path === '/casa/.claude/estira-el-chicle.json' }))
  on('fs.read', () => ({ value: archivo ?? '' }))
  on('settings.read', () => ({ value: {} }))
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('session.surfaces', () => ({ value: ['terminal'] as const }))
  on('session.id', () => ({ value: 'abc-123' }))
  on('session.root', () => ({ value: '/proyectos/tienda' }))
  on('session.info', () => ({ value: { transcriptPath: '/h/abc-123.jsonl' } as never }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.register', (_, e) => {
    visto.ayudantes.push(e)
    return { value: { agent: `estira-el-chicle:${e.name}` } }
  })
  on('agent.spawn', (_, e) => {
    visto.lanzados.push(e.model)
    return { model: e.model ?? e.parentModel }
  })
  on('ui.toast', (_, e) => {
    visto.avisos.push(e.text ?? '')
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  on('prompt.submit', (_, e) => {
    visto.enviados.push(e.text)
    return { text: e.text }
  })
  on('turn.step', async function* (_, e) {
    visto.pasos.push({ model: e.model, effort: e.effort })
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage: { model: 'claude-sonnet-5-6', input_tokens: 130_000, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } as never
  })
  return { ...visto, reloj }
}

async function escribe($: Engine, text: string) {
  await $.prompt.submit({ text, origin: { kind: 'composer' } } as never)
}

async function paso($: Engine) {
  for await (const _ of $.turn.step({ turnId: 't', index: 0, model: 'claude-opus-5-6', effort: 'xhigh', messageCount: 1 } as never)) void _
}

const arranca = ($: Engine) => $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })

test('arranca creando los ayudantes, sin avisos', async ($, on) => {
  const s = sesion(on)
  await arranca($)
  expect(s.ayudantes.map(a => `${a.name}:${a.model}`)).toEqual(['scout:haiku', 'builder:sonnet', 'arquitecto:opus'])
  expect(s.avisos).toEqual([])
})

test('los ajustes de la persona cambian ayudantes y modelo', async ($, on) => {
  const s = sesion(on, { archivo: JSON.stringify({ conversacion: { modelo: 'haiku' }, ayudantes: { arquitecto: false, scout: { modelo: 'sonnet' } } }) })
  await arranca($)
  await escribe($, 'hola')
  await paso($)
  expect(s.ayudantes.map(a => `${a.name}:${a.model}`)).toEqual(['scout:sonnet', 'builder:sonnet'])
  expect(s.pasos).toEqual([{ model: 'haiku', effort: 'medium' }])
})

test('un archivo roto avisa y sigue', async ($, on) => {
  const s = sesion(on, { archivo: '{' })
  await arranca($)
  expect(s.avisos[0]).toContain('estira-el-chicle.json')
  expect(s.ayudantes.length).toBe(3)
})

test('estira, sube en lo delicado y «forzar» devuelve lo elegido', async ($, on) => {
  const s = sesion(on)
  await arranca($)
  await escribe($, 'hola')
  await paso($)
  await escribe($, 'ahora los pagos')
  await paso($)
  await escribe($, 'forzar')
  await paso($)
  expect(s.pasos).toEqual([
    { model: 'sonnet', effort: 'medium' },
    { model: 'claude-sonnet-5-6', effort: 'high' }, // ya sabe el nombre completo
    { model: 'claude-opus-5-6', effort: 'xhigh' },
  ])
})

test('un script usa lo elegido', async ($, on) => {
  const s = sesion(on, { entorno: { CLAUDE_CODE_ENTRYPOINT: 'sdk-cli' } })
  await escribe($, 'hola')
  await paso($)
  expect(s.pasos).toEqual([{ model: 'claude-opus-5-6', effort: 'xhigh' }])
})

test('los agentes de serie heredan el modelo de la conversación', async ($, on) => {
  const s = sesion(on)
  await escribe($, 'hola')
  const lanza = (subagentType: string) => $.agent.spawn({ subagentType, parentModel: 'claude-opus-5-6', prompt: 'x', description: 'x' } as never)
  await lanza('Explore')
  await lanza('otro:agente')
  expect(s.lanzados).toEqual(['sonnet', undefined])
})

test('las reglas se añaden al sistema', async ($, on) => {
  sesion(on)
  on('prompt.compose', () => ({ sections: [] }))
  const r = await $.prompt.compose({ model: 'm', promptModel: 'm', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] })
  expect(r.sections.map(x => x.id)).toEqual(['estira-el-chicle:reglas'])
})

test('la línea, los botones y el resumen', async ($, on) => {
  const s = sesion(on)
  await arranca($)
  await escribe($, 'hola')
  await paso($)
  const ui = await $.ui.mount(BANDA)
  expect((await ui.find({ type: 'Text', text: /Ahorro activado · Sonnet 5\.6/ }))?.text).toContain('esfuerzo medio')
  expect((await ui.find({ key: 'pausar' }))?.text).toBe('Volver a Opus 5.6')
  await ui.press({ key: 'resumen' })
  expect(s.enviados.at(-1)).toContain('(identificador abc-123)')
  expect(s.enviados.at(-1)).toContain('/h/abc-123.jsonl')
  await ui.press({ key: 'pausar' })
  expect((await ui.find({ type: 'Text', text: /pausa/ }))?.text).toContain('lo has forzado')
  await ui.press({ key: 'activar' })
  expect(await ui.find({ key: 'activar' })).toBeUndefined()
  await ui.unmount()
})

test('textos y botones se cambian o se apagan', async ($, on) => {
  sesion(on, { archivo: JSON.stringify({ textos: { activado: 'Chicle estirado' }, funciones: { boton: false } }) })
  await arranca($)
  const ui = await $.ui.mount(BANDA)
  expect(await ui.find({ type: 'Text', text: /Chicle estirado/ })).not.toBeUndefined()
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  await ui.unmount()
})
