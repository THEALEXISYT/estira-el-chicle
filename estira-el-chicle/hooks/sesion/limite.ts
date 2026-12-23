// El límite del plan en la sesión y lo contestado a sus avisos, que vale para todas las conversaciones.
import type { EngineInterface } from 'claude-code'
import type { Contestado, Modo } from '../../types'
import type { Ajustes } from '../ajustes/tipos'
import { contesta, modoTemporal, porPreguntar, sinModos, ventanas, type Ventana } from '../logica/limite'

const CLAVE = 'limite'

function ahora($: EngineInterface): Promise<number> {
  return $.clock.now()
}

function contestado($: EngineInterface): Promise<Contestado> {
  return $.store.get(CLAVE).then(v => (v ?? {}) as Contestado, () => ({}))
}

export async function temporal($: EngineInterface): Promise<Modo | undefined> {
  const dado = await contestado($)
  return Object.keys(dado).length ? modoTemporal(dado, await ahora($)) : undefined
}

export async function ventanasActuales($: EngineInterface, { limite }: Ajustes): Promise<Ventana[]> {
  // Sin suscripción o antes de la primera respuesta no hay datos.
  const usos = await $.session.usage().then(u => u.rateLimits, () => [])
  return usos.length ? ventanas(usos, await ahora($), limite) : []
}

/** La ventana de la que avisar, o nada. */
export async function avisoActual($: EngineInterface, ajustes: Ajustes): Promise<Ventana | undefined> {
  if (!ajustes.funciones.avisoLimite || ajustes.ahorro === 'maximo') return undefined
  const lista = await ventanasActuales($, ajustes)
  return lista.length ? porPreguntar(lista, await contestado($), await ahora($)) : undefined
}

export async function responde($: EngineInterface, v: Ventana, modo: Modo | undefined): Promise<void> {
  await $.store.set(CLAVE, contesta(await contestado($), v, modo, await ahora($)))
}

export async function olvidaModos($: EngineInterface): Promise<void> {
  const dado = await contestado($)
  if (Object.keys(dado).length) await $.store.set(CLAVE, sinModos(dado))
}
