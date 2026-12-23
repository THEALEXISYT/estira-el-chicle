// Lo que se prepara al empezar la sesión.
import type { EngineInterface } from 'claude-code'
import type { Ajustes, Ayudante } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import { esfuerzoDe } from '../logica/niveles'
import { memoria } from './memoria'

/** Tope del resumen automático, solo en este proceso: no toca los ajustes del equipo ni sube un tope más bajo. */
export async function limita($: EngineInterface, tope: number): Promise<void> {
  const s = await $.settings.read()
  const porModelo = (s.modelSettings as Record<string, { autoCompactWindow?: number }> | undefined)?.[await $.session.model()]?.autoCompactWindow
  const actual = Number((await $.env.get('CLAUDE_CODE_AUTO_COMPACT_WINDOW')) ?? porModelo ?? s.autoCompactWindow)
  if (!(actual > 0 && actual <= tope)) await $.env.set('CLAUDE_CODE_AUTO_COMPACT_WINDOW', String(tope))
}

const definicion = (name: string, a: Ayudante, ajustes: Ajustes) => ({
  name,
  description: a.descripcion,
  prompt: a.instrucciones,
  tools: a.herramientas,
  model: a.modelo,
  effort: a.esfuerzo ?? esfuerzoDe(ajustes, a.modelo).normal,
  maxTurns: a.maxTurnos,
  autoCompactWindow: a.ventana,
  ...(a.sinClaudeMd && { omitClaudeMd: true as const }),
})

/** Crea o actualiza los ayudantes y retira los que ya no tocan. */
export async function registraAyudantes($: EngineInterface, ajustes: Ajustes): Promise<void> {
  memoria.ayudantesDe = ajustes.ahorro
  const activos = ajustes.funciones.ayudantes ? ajustes.ayudantes : {}
  for (const [nombre, quita] of memoria.ayudantes) {
    if (Object.hasOwn(activos, nombre)) continue
    await quita()
    memoria.ayudantes.delete(nombre)
  }
  for (const [nombre, ayudante] of Object.entries(activos)) {
    try {
      const { dispose } = await $.agent.register(definicion(nombre, ayudante, ajustes))
      memoria.ayudantes.set(nombre, dispose)
    } catch (error) {
      $.ui.log(IDIOMAS[ajustes.lengua].avisos.noAyudante(nombre, error instanceof Error ? error.message : String(error)))
    }
  }
}

/** Los ayudantes siguen al modo cuando este cambia sin /chicle. */
export async function alDia($: EngineInterface, ajustes: Ajustes): Promise<void> {
  if (memoria.ayudantesDe !== undefined && memoria.ayudantesDe !== ajustes.ahorro) await registraAyudantes($, ajustes)
}
