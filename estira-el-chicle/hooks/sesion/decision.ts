// Si la conversación va ajustada o con lo elegido por la persona.
import type { EngineInterface } from 'claude-code'
import type { Decision, Eleccion, Nivel } from '../../types'
import { IDIOMAS } from '../idiomas'
import { decideGrado, INICIAL } from '../logica/grado'
import { leeMensaje } from '../logica/mensaje'
import { paraMarcha } from '../logica/niveles'
import { ajustesActuales } from './ajustes'
import { eleccionActual, memoria, recuerda } from './memoria'
import { valora } from './valora'

/** Lo decidido o, antes del primer mensaje, lo que se decidirá. Solo se respeta lo que ha pedido la persona. */
export async function decision($: EngineInterface): Promise<Decision> {
  const el = await eleccionActual($)
  if (el?.motivo !== undefined) return { modo: 'elegido', motivo: el.motivo }
  const script = ((await $.env.get('CLAUDE_CODE_ENTRYPOINT')) ?? '').startsWith('sdk')
  return { modo: script ? 'elegido' : 'estirado' }
}

export async function guarda($: EngineInterface, antes: Eleccion | undefined, d: Decision, marcha = antes?.marcha): Promise<Nivel | undefined> {
  if (antes?.modo !== d.modo) memoria.intentado.clear()
  // Tras elegir a mano no hay original guardado: es lo que tiene ahora el selector.
  const original = antes?.original ?? memoria.deAntes ?? (antes?.motivo === 'a mano' ? memoria.puesto : undefined)
  const puesto = antes?.puesto ?? (memoria.confirmado ? memoria.puesto : undefined)
  await recuerda($, { ...d, ...(marcha && { marcha }), ...(original && { original }), ...(puesto && { puesto }), ...(antes?.avisado && { avisado: true }) })
  return original
}

/**
 * Decide con cada mensaje. Sin texto (avisos de agentes o de otras sesiones), todo sigue como estaba.
 * Devuelve si hay que avisar de que el encargo pediría ultracode y, si toca que Opus lo delimite, la nota para el modelo.
 */
export async function decide($: EngineInterface, texto: string | undefined): Promise<{ ultracode: boolean; nota?: string }> {
  const antes = await eleccionActual($)
  const ajustes = await ajustesActuales($)
  // Saludos y «sigue» no se consultan: no hay nada que valorar.
  const consulta = texto !== undefined && ajustes.funciones.valorarConModelo && leeMensaje(texto, ajustes).tipo === 'tarea' && (await decision($)).modo === 'estirado'
  const juicio = consulta ? await valora($, texto, antes?.marcha?.grado) : undefined
  const leido = texto === undefined ? undefined : decideGrado(texto, antes?.marcha, ajustes, juicio)
  const marcha = leido?.marcha ?? antes?.marcha
  if (marcha) memoria.marcha = marcha
  const orden = leido?.lectura.orden
  const d: Decision = orden === 'forzar' ? { modo: 'elegido', motivo: 'forzado' } : orden === 'ahorrar' ? { modo: 'estirado' } : await decision($)
  if (!antes || antes.modo !== d.modo || antes.motivo !== d.motivo || JSON.stringify(antes.marcha) !== JSON.stringify(marcha)) await guarda($, antes, d, marcha)
  const { funciones, ayudantes, lengua } = paraMarcha(await ajustesActuales($), marcha ?? INICIAL)
  const opus = ayudantes.arquitecto
  const conOpus = d.modo === 'estirado' && funciones.ayudantes && opus?.modelo === 'opus'
  const nota = leido?.pideArquitecto && conOpus ? IDIOMAS[lengua].notaArquitecto.replace('{agente}', `${$.plugin.name}:arquitecto`) : undefined
  return { ultracode: !!leido?.avisaUltracode, ...(nota && { nota }) }
}
