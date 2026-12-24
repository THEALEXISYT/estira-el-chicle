// Consulta a Haiku la dificultad del encargo. Si no contesta, deciden las palabras de siempre.
import type { EngineInterface } from 'claude-code'
import type { Grado } from '../ajustes/tipos'
import { INSTRUCCIONES, leeJuicio, pregunta, type Proyecto } from '../logica/valora'

async function proyecto($: EngineInterface): Promise<Proyecto> {
  const raiz = await $.session.root()
  const entradas = await $.fs.list(raiz).catch(() => [])
  const archivos = entradas.filter(f => !f.name.startsWith('.')).map(f => (f.kind === 'dir' ? `${f.name}/` : f.name))
  const readme = archivos.find(a => /^readme(\.\w+)?$/i.test(a))
  const leeme = readme ? await $.fs.read(`${raiz}/${readme}`).then(String).catch(() => '') : ''
  return { nombre: raiz.split(/[\\/]/).pop() ?? '', archivos, leeme }
}

export async function valora($: EngineInterface, texto: string, previo: Grado | undefined): Promise<Grado | undefined> {
  try {
    const r = await $.model.complete({ model: 'haiku', system: INSTRUCCIONES, prompt: pregunta(texto, await proyecto($), previo), maxTokens: 10, timeoutMs: 6000 })
    return r.isAnswered ? leeJuicio(r.text) : undefined
  } catch {
    return undefined
  }
}
