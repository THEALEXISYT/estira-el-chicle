// Avisa a Claude cuando un mensaje lleva muchos pasos: cada uno relee toda la conversación, y un ayudante arranca casi vacío.
import type { EngineInterface } from 'claude-code'
import { IDIOMAS } from '../idiomas'
import { paraMarcha } from '../logica/niveles'
import { rellena } from '../logica/texto'
import { ajustesActuales } from './ajustes'
import { decision } from './decision'
import { memoria } from './memoria'

/** Cada cuántos pasos se recuerda. */
const CADA = 12
/** Por debajo de estos tokens, releer cuesta menos que arrancar un ayudante. */
const DESDE = 60_000

export async function avisoPasos($: EngineInterface): Promise<string | undefined> {
  const { paso, contexto, marcha } = memoria
  if (paso === 0 || paso % CADA !== 0 || contexto < DESDE) return undefined
  const { funciones, ayudantes, lengua } = paraMarcha(await ajustesActuales($), marcha)
  // El de Opus decide; no es para pasarle trabajo largo.
  const baratos = Object.entries(ayudantes).filter(([, a]) => a && a.modelo !== 'opus').map(([nombre]) => `${$.plugin.name}:${nombre}`)
  if (!funciones.avisoPasos || !funciones.ayudantes || !baratos.length || (await decision($)).modo !== 'estirado') return undefined
  return rellena(IDIOMAS[lengua].avisoPasos, { pasos: String(paso), ayudantes: baratos.join(', ') })
}
