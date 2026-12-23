// Si la conversación va ajustada o con lo elegido por la persona.
import type { EngineInterface } from 'claude-code'
import type { Decision, Eleccion, Nivel } from '../../types'
import { leeMensaje } from '../logica/mensaje'
import { ajustesActuales } from './ajustes'
import { eleccionActual, memoria, recuerda } from './memoria'

/** Lo decidido o, antes del primer mensaje, lo que se decidirá. Solo se respeta lo que ha pedido la persona. */
export async function decision($: EngineInterface): Promise<Decision> {
  const el = await eleccionActual($)
  if (el?.motivo !== undefined) return { modo: 'elegido', motivo: el.motivo }
  const script = ((await $.env.get('CLAUDE_CODE_ENTRYPOINT')) ?? '').startsWith('sdk')
  return { modo: script ? 'elegido' : 'estirado' }
}

export async function guarda($: EngineInterface, antes: Eleccion | undefined, d: Decision, delicado: boolean | undefined): Promise<Nivel | undefined> {
  if (antes?.modo !== d.modo) memoria.intentado.clear()
  // Tras elegir a mano no hay original guardado: es lo que tiene ahora el selector.
  const original = antes?.original ?? memoria.deAntes ?? (antes?.motivo === 'a mano' ? memoria.puesto : undefined)
  const puesto = antes?.puesto ?? (memoria.confirmado ? memoria.puesto : undefined)
  await recuerda($, { ...d, ...(delicado && { delicado: true }), ...(original && { original }), ...(puesto && { puesto }), ...(antes?.avisado && { avisado: true }) })
  return original
}

/** Decide con cada mensaje. Sin texto (avisos de agentes o de otras sesiones), todo sigue como estaba. */
export async function decide($: EngineInterface, texto: string | undefined): Promise<void> {
  const antes = await eleccionActual($)
  const lectura = leeMensaje(texto ?? '', await ajustesActuales($))
  // Lo delicado vale para el resto de la conversación; lo difícil, solo para este mensaje.
  const delicado = antes?.delicado || lectura.delicado
  if (texto !== undefined) memoria.intenso = delicado || lectura.dificil
  const d: Decision = lectura.orden === 'forzar' ? { modo: 'elegido', motivo: 'forzado' } : lectura.orden === 'ahorrar' ? { modo: 'estirado' } : await decision($)
  if (antes?.modo === d.modo && antes.motivo === d.motivo && !!antes.delicado === delicado) return
  await guarda($, antes, d, delicado)
}
