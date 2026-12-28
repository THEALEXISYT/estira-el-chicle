// Si la conversación va ajustada o con lo elegido por la persona.
import type { EngineInterface } from 'claude-code'
import type { Decision, Eleccion, Nivel } from '../../types'
import type { Ajustes } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import { deArranque, decideGrado, INICIAL } from '../logica/grado'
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
 * Decide con cada mensaje. Sin texto (un aviso automático), todo sigue como estaba. A media tarea solo cuentan las órdenes,
 * y el automático que arranca la sesión se valora con techo y sin órdenes.
 * Devuelve si hay que avisar de que el encargo pediría ultracode y, si toca que Opus lo delimite, la nota para el modelo.
 */
export async function decide($: EngineInterface, texto: string | undefined, como?: 'aMedias' | 'arranque'): Promise<{ ultracode: boolean; nota?: string }> {
  const antes = await eleccionActual($)
  const ajustes = await ajustesActuales($)
  const valorado = como === 'aMedias' ? undefined : texto
  const consulta = valorado !== undefined && ajustes.funciones.valorarConModelo && (await decision($)).modo === 'estirado'
  const juicio = consulta ? await juzga($, valorado, ajustes) : undefined
  const leido = valorado === undefined ? undefined : decideGrado(valorado, antes?.marcha, ajustes, juicio)
  const lectura = como === 'aMedias' && texto !== undefined ? leeMensaje(texto, ajustes) : leido?.lectura
  let marcha = leido?.marcha ?? antes?.marcha
  if (como === 'aMedias' && lectura?.maximo) marcha = { ...(marcha ?? INICIAL), maximo: true }
  if (como === 'arranque' && marcha) marcha = deArranque(marcha)
  if (marcha) memoria.marcha = marcha
  const orden = como === 'arranque' ? undefined : lectura?.orden
  const d: Decision = orden === 'forzar' ? { modo: 'elegido', motivo: 'forzado' } : orden === 'ahorrar' ? { modo: 'estirado' } : await decision($)
  if (!antes || antes.modo !== d.modo || antes.motivo !== d.motivo || JSON.stringify(antes.marcha) !== JSON.stringify(marcha)) await guarda($, antes, d, marcha)
  const agente = valorado === undefined || como === 'arranque' ? undefined : await porConsultar($)
  const nota = agente && IDIOMAS[ajustes.lengua].notaArquitecto.replace('{agente}', agente)
  return { ultracode: !!leido?.avisaUltracode, ...(nota && { nota }) }
}
