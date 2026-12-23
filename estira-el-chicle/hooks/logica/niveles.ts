// Nivel = modelo + esfuerzo. Funciones puras.
import type { Nivel } from '../../types'
import type { Ajustes, NivelEsfuerzo } from '../ajustes/tipos'
import { escapa } from './texto'

const ALIAS = /^(opus|sonnet|haiku|fable)$/i
// Un esfuerzo bajo elegido por la persona se respeta.
const AJUSTABLES: unknown[] = ['medium', 'high', 'xhigh', 'max'] satisfies NivelEsfuerzo[]

export const esAlias = (modelo: string) => ALIAS.test(modelo)
export const igual = (a: Nivel, b: Nivel) => a.modelo === b.modelo && a.esfuerzo === b.esfuerzo
/** `a` puede ser un alias («sonnet») de `b` («claude-sonnet-5-6»). */
export const mismo = (a: string, b: string) => a === b || (esAlias(a) && b.toLowerCase().includes(a.toLowerCase()))
/** Modelo y esfuerzo cambian por separado, así que un nivel a medio cambiar también cabe. */
export const cabe = (n: Nivel, lista: Nivel[]) => lista.some(l => mismo(l.modelo, n.modelo)) && lista.some(l => l.esfuerzo === n.esfuerzo)

export const esCaro = (modelo: string, caros: string[]) => caros.length > 0 && new RegExp(caros.map(escapa).join('|'), 'i').test(modelo)

/** El nivel con el que va la conversación cuando el plugin está activado. `completo` es el nombre largo del modelo, si ya se sabe. */
export function abarata(n: Nivel, { conversacion, modelosCaros, funciones }: Ajustes, intenso: boolean, completo?: string): Nivel {
  const cambia = funciones.cambiarModelo && esCaro(n.modelo, modelosCaros) && !mismo(conversacion.modelo, n.modelo)
  const ajusta = funciones.ajustarEsfuerzo && AJUSTABLES.includes(n.esfuerzo)
  return {
    modelo: cambia ? (completo ?? conversacion.modelo) : n.modelo,
    esfuerzo: ajusta ? (intenso ? conversacion.esfuerzoDificil : conversacion.esfuerzo) : n.esfuerzo,
  }
}
