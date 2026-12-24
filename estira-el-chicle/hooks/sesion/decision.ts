// Si la conversación va ajustada o con lo elegido por la persona.
import type { EngineInterface } from 'claude-code'
import type { Decision, Eleccion, Nivel } from '../../types'
import type { Ajustes } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import { decideGrado } from '../logica/grado'
import { leeMensaje } from '../logica/mensaje'
import { paraMarcha } from '../logica/niveles'
import type { Juicio } from '../logica/valora'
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

/** Un saludo o un «gracias» no hay que consultarlos; un «sí», también, porque depende de a qué se contesta. */
async function juzga($: EngineInterface, texto: string, ajustes: Ajustes): Promise<Juicio | undefined> {
  const { tipo, delicado } = leeMensaje(texto, ajustes)
  return tipo === 'ligero' ? { grado: 'ligero', nuevo: false } : valora($, texto, delicado)
}

/** Opus ya ha delimitado el encargo, o se ha avisado de que hacía falta: no se vuelve a pedir. */
export async function daPorConsultado($: EngineInterface): Promise<void> {
  const antes = await eleccionActual($)
  if (antes?.marcha?.consulta !== 'pendiente') return
  const marcha = { ...antes.marcha, consulta: 'hecha' as const }
  memoria.marcha = marcha
  await recuerda($, { ...antes, marcha })
}

/** El agente al que hay que consultar antes de cambiar nada, si está pendiente. */
export async function porConsultar($: EngineInterface): Promise<string | undefined> {
  const el = await eleccionActual($)
  if (el?.marcha?.consulta !== 'pendiente' || (await decision($)).modo !== 'estirado') return undefined
  const { funciones, ayudantes } = paraMarcha(await ajustesActuales($), el.marcha)
  return funciones.ayudantes && ayudantes.arquitecto?.modelo === 'opus' ? `${$.plugin.name}:arquitecto` : undefined
}

/**
 * Decide con cada mensaje. Sin texto (avisos de agentes o de otras sesiones), todo sigue como estaba.
 * Devuelve si hay que avisar de que el encargo pediría ultracode y, si toca que Opus lo delimite, la nota para el modelo.
 */
export async function decide($: EngineInterface, texto: string | undefined): Promise<{ ultracode: boolean; nota?: string }> {
  const antes = await eleccionActual($)
  const ajustes = await ajustesActuales($)
  const consulta = texto !== undefined && ajustes.funciones.valorarConModelo && (await decision($)).modo === 'estirado'
  const juicio = consulta ? await juzga($, texto, ajustes) : undefined
  const leido = texto === undefined ? undefined : decideGrado(texto, antes?.marcha, ajustes, juicio)
  const marcha = leido?.marcha ?? antes?.marcha
  if (marcha) memoria.marcha = marcha
  const orden = leido?.lectura.orden
  const d: Decision = orden === 'forzar' ? { modo: 'elegido', motivo: 'forzado' } : orden === 'ahorrar' ? { modo: 'estirado' } : await decision($)
  if (!antes || antes.modo !== d.modo || antes.motivo !== d.motivo || JSON.stringify(antes.marcha) !== JSON.stringify(marcha)) await guarda($, antes, d, marcha)
  const agente = texto === undefined ? undefined : await porConsultar($)
  const nota = agente && IDIOMAS[ajustes.lengua].notaArquitecto.replace('{agente}', agente)
  return { ultracode: !!leido?.avisaUltracode, ...(nota && { nota }) }
}
