// Consulta a Haiku la dificultad del encargo. Si no contesta, deciden las palabras de siempre.
import type { EngineInterface } from 'claude-code'
import { INSTRUCCIONES, leeJuicio, pregunta, type Juicio, type Proyecto } from '../logica/valora'

async function proyecto($: EngineInterface): Promise<Proyecto> {
  const raiz = await $.session.root()
  const entradas = await $.fs.list(raiz).catch(() => [])
  const archivos = entradas.filter(f => !f.name.startsWith('.')).map(f => (f.kind === 'dir' ? `${f.name}/` : f.name))
  const readme = archivos.find(a => /^readme(\.\w+)?$/i.test(a))
  const leeme = readme ? await $.fs.read(`${raiz}/${readme}`).then(String).catch(() => '') : ''
  return { nombre: raiz.split(/[\\/]/).pop() ?? '', archivos, leeme }
}

/** Lo último que dijo Claude: sin ello, un «sí» no se puede valorar. */
async function anterior($: EngineInterface): Promise<string> {
  const filas = await $.session.messages({ last: 8 })
  if ('deny' in filas) return ''
  return filas.filter(f => f.role === 'assistant' && f.text.trim()).at(-1)?.text ?? ''
}

export async function valora($: EngineInterface, texto: string, delicado: boolean): Promise<Juicio | undefined> {
  try {
    const prompt = pregunta(texto, await proyecto($), await anterior($).catch(() => ''), delicado)
    const r = await $.model.complete({ model: 'haiku', system: INSTRUCCIONES, prompt, maxTokens: 12, timeoutMs: 6000 })
    return r.isAnswered ? leeJuicio(r.text) : undefined
  } catch {
    return undefined
  }
}
