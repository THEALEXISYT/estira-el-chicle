// El plugin entero sobre una sesión simulada.
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

type Opciones = { archivo?: string; entorno?: Record<string, string>; superficie?: 'desktop' }

const BANDA = {
  plugin: 'estira-el-chicle', surface: 'terminal',
  component: 'AbovePrompt',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 100, scroll: { offset: 0, bodyRows: 10 }, view: {} },
} as const

function sesion(on: On, { archivo, entorno = {}, superficie }: Opciones = {}) {
  const visto = { ayudantes: [] as { name: string; model?: string }[], avisos: [] as string[], pasos: [] as { model: string; effort?: unknown }[], contextos: [] as string[], enviados: [] as string[], escrito: [] as string[], comandos: [] as string[], lanzados: [] as (string | undefined)[] }
  const reloj = mock.clock(on)
  const variables: Record<string, string> = { HOME: '/casa', ...entorno }
  on('env.get', (_, e) => ({ value: variables[e.name] }))
  on('env.set', () => ({ value: {} }))
  let guardado = archivo
  on('fs.exists', (_, e) => ({ value: guardado !== undefined && e.path === '/casa/.claude/estira-el-chicle.json' }))
  on('fs.read', () => ({ value: guardado ?? '' }))
  on('fs.write', (_, e) => {
    visto.escrito.push((guardado = e.text))
    return { value: undefined } as never
  })
  on('command.register', (_, e) => {
    visto.comandos.push(e.name)
    return { value: { command: e.name } }
  })
  on('settings.read', () => ({ value: {} }))
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('session.surfaces', () => ({ value: [superficie ?? 'terminal'] as never }))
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
    visto.contextos.push(...(e.context ?? []))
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

const chicle = async ($: Engine, args: string) => (await $.command.run({ command: 'chicle', args } as never)).text

async function paso($: Engine) {
  for await (const _ of $.turn.step({ turnId: 't', index: 0, model: 'claude-opus-5-6', effort: 'xhigh', messageCount: 1 } as never)) void _
}

const arranca = ($: Engine) => $.session.start({ cwd: '/p', surface: 'terminal', isInteractive: true })

test('en lo muy difícil se pide a Opus que delimite, una vez por encargo', async ($, on) => {
  const s = sesion(on)
  await arranca($)
  await escribe($, 'change the title')
  expect(s.contextos).toEqual([])
  await escribe($, 'audit the whole project')
  await escribe($, 'go on')
  await escribe($, 'refactor the login too')
  expect(s.contextos).toHaveLength(1)
  expect(s.contextos[0]).toContain('estira-el-chicle:arquitecto')
  expect(s.enviados.join(' ')).not.toContain('arquitecto')
})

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
  expect(s.pasos).toEqual([{ model: 'haiku', effort: 'low' }])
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
  await escribe($, 'cambia el título')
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
  expect((await ui.find({ type: 'Text', text: /Ahorro activado · Sonnet 5\.6/ }))?.text).toContain('esfuerzo bajo')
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

test('/chicle guarda, aplica al momento y habla el idioma nuevo', async ($, on) => {
  const s = sesion(on, { archivo: JSON.stringify({ ajeno: true }) })
  await arranca($)
  expect(s.comandos).toEqual(['chicle'])
  expect(await chicle($, '')).toContain('Modelo de la conversación: sonnet')
  expect(await chicle($, 'modelo haiku')).toContain('Guardado')
  expect(await chicle($, 'language en')).toContain('Saved')
  expect(JSON.parse(s.escrito.at(-1)!)).toEqual({ ajeno: true, conversacion: { modelo: 'haiku' }, idioma: 'en' })
  await escribe($, 'change the title')
  await paso($)
  expect(s.pasos).toEqual([{ model: 'haiku', effort: 'medium' }])
})

test('/chicle no toca un archivo roto', async ($, on) => {
  const s = sesion(on, { archivo: '{' })
  await arranca($)
  expect(await chicle($, 'max on')).toContain('No he cambiado nada')
  expect(s.escrito).toEqual([])
})

test('con el sistema en inglés se habla en inglés', async ($, on) => {
  const s = sesion(on, { entorno: { LANG: 'en_US.UTF-8' } })
  await arranca($)
  await escribe($, 'audit the whole project')
  await paso($)
  expect(s.pasos).toEqual([{ model: 'sonnet', effort: 'xhigh' }])
  const ui = await $.ui.mount(BANDA)
  expect(await ui.find({ type: 'Text', text: /Savings on/ })).not.toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /ultracode/ }))?.text).toContain('/effort ultracode')
  await escribe($, 'go on')
  await paso($)
  expect(s.pasos.at(-1)!.effort).toBe('xhigh')
  expect(await ui.find({ type: 'Text', text: /ultracode/ })).toBeUndefined()
  await ui.unmount()
})

test('un «bajo» puesto por el plugin no impide volver a subir', async ($, on) => {
  const s = sesion(on)
  await arranca($)
  for (const t of ['hola', 'el inicio no funciona']) {
    await escribe($, t)
    await paso($)
  }
  expect(s.pasos.map(p => p.effort)).toEqual(['low', 'high'])
})

const HORA = 3_600_000

/** Límite de 5 h al porcentaje dado, que se renueva en una hora. */
function limite(on: On, percentUsed: number) {
  mock.store(on)
  on('session.usage', () => ({ value: { startedAt: 0, context: { tokens: 0, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed, resetsAt: new Date(HORA).toISOString() }] } as never }))
}

test('los tres modos a mitad de conversación, sin parecer cambios a mano', async ($, on) => {
  const s = sesion(on)
  mock.store(on)
  await arranca($)
  const turno = async (modo?: string) => {
    if (modo) await chicle($, `ahorro ${modo}`)
    await escribe($, 'cambia el título')
    await paso($)
    return s.pasos.at(-1)!
  }
  expect((await turno()).model).toBe('sonnet')
  expect(await turno('maximo')).toEqual({ model: 'haiku', effort: 'low' })
  expect(await turno('minimo')).toEqual({ model: 'sonnet', effort: 'high' })
  expect((await turno('normal')).effort).toBe('medium')
  await chicle($, 'save max')
  await escribe($, 'ahora los pagos')
  await paso($)
  // Tras /chicle aún no se sabe el nombre completo de Sonnet.
  expect(s.pasos.at(-1)).toEqual({ model: 'sonnet', effort: 'high' })
})

test('con el selector cambiando de verdad (opus, sonnet, haiku y vuelta) no se toma por cambio a mano', async ($, on) => {
  const s = sesion(on, { superficie: 'desktop' })
  mock.store(on)
  const selector = { model: 'claude-opus-5-6', effort: 'xhigh' }
  on('command.run', (_, e) => {
    if (e.command === 'model') selector.model = `claude-${e.args}-5-6`
    if (e.command === 'effort') selector.effort = e.args!
    return { text: '' }
  })
  on('turn.complete', () => ({ text: '' }) as never)
  await arranca($)
  const vistos: string[] = []
  for (const modo of ['normal', 'maximo', 'minimo', 'normal']) {
    await chicle($, `ahorro ${modo}`)
    await escribe($, 'cambia el título')
    for await (const _ of $.turn.step({ turnId: 't', index: 0, ...selector, messageCount: 1 } as never)) void _
    await $.turn.complete({ turnId: 't', reason: 'answer', answer: 'ok' } as never)
    await s.reloj.advance(10)
    vistos.push(selector.model)
  }
  expect(vistos).toEqual(['claude-sonnet-5-6', 'claude-haiku-5-6', 'claude-sonnet-5-6', 'claude-sonnet-5-6'])
  const ui = await $.ui.mount(BANDA)
  expect(await ui.find({ type: 'Text', text: /a mano/ })).toBeUndefined()
  await ui.unmount()
})

test('el aviso pregunta, aplica lo elegido y caduca al renovarse', async ($, on) => {
  const s = sesion(on)
  limite(on, 85)
  await arranca($)
  await escribe($, 'cambia el título')
  await paso($)
  const ui = await $.ui.mount(BANDA)
  expect((await ui.find({ type: 'Text', text: /Te queda poco/ }))?.text).toContain('al 85 %')
  await ui.press({ key: 'ahorro-maximo' })
  expect(await ui.find({ key: 'ahorro-maximo' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /Máximo ahorro · Haiku/ })).not.toBeUndefined()
  expect(s.ayudantes.at(-1)!.model).toBe('sonnet')
  await escribe($, 'cambia el título')
  await paso($)
  expect(s.pasos.at(-1)).toEqual({ model: 'haiku', effort: 'low' })
  expect(await chicle($, '')).toContain('hasta que se renueve')
  await s.reloj.advance(HORA + 1)
  await escribe($, 'cambia el título')
  await paso($)
  expect(s.pasos.at(-1)!.effort).toBe('medium')
  expect(s.ayudantes.at(-1)!.model).toBe('opus')
  await ui.unmount()
})

test('«seguir así» no vuelve a preguntar ni cambia; «más rendimiento» sube', async ($, on) => {
  const s = sesion(on)
  limite(on, 90)
  await arranca($)
  await escribe($, 'cambia el título')
  await paso($)
  const ui = await $.ui.mount(BANDA)
  await ui.press({ key: 'ahorro-seguir' })
  expect(await ui.find({ key: 'ahorro-seguir' })).toBeUndefined()
  await escribe($, 'cambia el título')
  await paso($)
  expect(s.pasos.at(-1)!.effort).toBe('medium')
  await ui.unmount()
})

test('«más rendimiento» sube el esfuerzo', async ($, on) => {
  const s = sesion(on)
  limite(on, 90)
  await arranca($)
  await escribe($, 'cambia el título')
  await paso($)
  const ui = await $.ui.mount(BANDA)
  await ui.press({ key: 'ahorro-minimo' })
  await escribe($, 'cambia el título')
  await paso($)
  expect(s.pasos.at(-1)!.effort).toBe('high')
  await ui.unmount()
})

test('el aviso se puede apagar', async ($, on) => {
  sesion(on, { archivo: JSON.stringify({ funciones: { avisoLimite: false } }) })
  limite(on, 95)
  await arranca($)
  const ui = await $.ui.mount(BANDA)
  expect(await ui.find({ key: 'ahorro-maximo' })).toBeUndefined()
  await ui.unmount()
})

test('«/chicle fijo» se aplica a mitad de conversación y «auto» lo suelta', async ($, on) => {
  const s = sesion(on)
  mock.store(on)
  await arranca($)
  const turno = async (t: string, orden?: string) => {
    if (orden) await chicle($, orden)
    await escribe($, t)
    await paso($)
  }
  await turno('cambia el color del botón')
  await turno('el inicio no funciona', 'fijo sonnet bajo')
  await turno('gracias, cambia el título', 'auto')
  expect(s.pasos.map(p => p.effort)).toEqual(['medium', 'low', 'high'])
  expect(s.pasos.map(p => p.model)).toEqual(['sonnet', 'sonnet', 'sonnet'])
})

test('un ayudante propio sube de esfuerzo con la tarea, salvo que se pida otro al lanzarlo', async ($, on) => {
  const s = sesion(on)
  on('agent.list', () => ({ value: [{ id: 'a1', type: 'estira-el-chicle:builder' }, { id: 'a2', type: 'estira-el-chicle:builder' }] as never }))
  await escribe($, 'haz la migración en producción')
  for (const [agentId, effort] of [['a1', 'medium'], ['a2', 'low']]) {
    for await (const _ of $.turn.step({ turnId: 't', index: 0, model: 'claude-sonnet-5-6', effort, agentId, messageCount: 1 } as never)) void _
  }
  expect(s.pasos.map(p => p.effort)).toEqual(['high', 'low'])
})

test('la línea se minimiza, se quita y vuelve', async ($, on) => {
  sesion(on)
  mock.store(on)
  await arranca($)
  const pinta = async () => JSON.stringify(await $.ui.render(BANDA as never))
  expect(await pinta()).toContain('Minimizar')
  await chicle($, 'linea mini')
  expect(await pinta()).toContain('Abrir')
  expect(await pinta()).not.toContain('Minimizar')
  expect(await chicle($, 'linea oculta')).toContain('/chicle linea entera')
  expect(await pinta()).not.toContain('Quitar')
  await chicle($, 'line full')
  expect(await pinta()).toContain('Minimizar')
})

test('la complejidad la juzga Haiku mirando el proyecto, sin contar mensajes', async ($, on) => {
  const s = sesion(on)
  const preguntas: string[] = []
  const respuestas = ['muyDificil', 'normal']
  on('fs.list', () => ({ value: [{ name: 'servidores', kind: 'dir' }] as never }))
  on('model.complete', (_, e) => {
    preguntas.push(`${e.model} ${e.prompt}`)
    return { value: { isAnswered: true, text: respuestas.shift() ?? '', usage: {} } } as never
  })
  await arranca($)
  await escribe($, 'mírate esto')
  await paso($)
  await escribe($, 'cambia el color del título')
  await paso($)
  await escribe($, 'gracias')
  expect(preguntas.length).toBe(2)
  expect(preguntas[0]).toContain('haiku')
  expect(preguntas[0]).toContain('servidores/')
  expect(s.pasos.map(p => p.effort)).toEqual(['xhigh', 'medium'])
  expect(s.contextos.length).toBe(1)
})
