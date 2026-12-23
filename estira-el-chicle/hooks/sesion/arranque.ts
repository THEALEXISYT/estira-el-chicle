// Lo que se prepara al empezar la sesión.
import type { EngineInterface } from 'claude-code'
import type { Ajustes, Ayudante } from '../ajustes/tipos'

/** Tope del resumen automático, solo en este proceso: no toca los ajustes del equipo ni sube un tope más bajo. */
export async function limita($: EngineInterface, tope: number): Promise<void> {
  const s = await $.settings.read()
  const porModelo = (s.modelSettings as Record<string, { autoCompactWindow?: number }> | undefined)?.[await $.session.model()]?.autoCompactWindow
  const actual = Number((await $.env.get('CLAUDE_CODE_AUTO_COMPACT_WINDOW')) ?? porModelo ?? s.autoCompactWindow)
  if (!(actual > 0 && actual <= tope)) await $.env.set('CLAUDE_CODE_AUTO_COMPACT_WINDOW', String(tope))
}

const definicion = (name: string, a: Ayudante) => ({
  name,
  description: a.descripcion,
  prompt: a.instrucciones,
  tools: a.herramientas,
  model: a.modelo,
  effort: a.esfuerzo,
  maxTurns: a.maxTurnos,
  autoCompactWindow: a.ventana,
  ...(a.sinClaudeMd && { omitClaudeMd: true as const }),
})

export async function registraAyudantes($: EngineInterface, { funciones, ayudantes }: Ajustes): Promise<void> {
  if (!funciones.ayudantes) return
  for (const [nombre, ayudante] of Object.entries(ayudantes)) {
    try {
      await $.agent.register(definicion(nombre, ayudante))
    } catch (error) {
      $.ui.log(`No se ha podido crear el ayudante «${nombre}»: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
}
