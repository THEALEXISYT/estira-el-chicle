// Nivel = modelo + esfuerzo. Funciones puras.
import type { Nivel } from '../../types'
import { ESFUERZOS, FAMILIAS } from '../ajustes/esquema'
import type { Ajustes, Ayudante, Esfuerzos, Familia, NivelEsfuerzo } from '../ajustes/tipos'
import { esfuerzoPara, INICIAL, type Marcha } from './grado'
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

export const familia = (modelo: string): Familia | undefined => FAMILIAS.find(f => modelo.toLowerCase().includes(f))

/** La tabla de un modelo; si no se reconoce, la del modelo de la conversación. */
export const esfuerzoDe = ({ esfuerzo, conversacion }: Ajustes, modelo: string): Esfuerzos =>
  esfuerzo[familia(modelo) ?? familia(conversacion.modelo) ?? 'sonnet']

export const fijoDe = ({ fijo }: Ajustes, modelo: string): NivelEsfuerzo | undefined => fijo[familia(modelo) ?? 'sonnet']

/** En máximo ahorro, una conversación delicada se queda como en el modo normal. */
export const paraMarcha = (ajustes: Ajustes, marcha: Marcha) => (marcha.delicado && ajustes.delicado) || ajustes

/** El nivel que pide la tarea, movido según el ayudante. Mover el escalón nunca llega a «max». */
function desplaza(base: NivelEsfuerzo, { escalon = 0, minimo }: Pick<Ayudante, 'escalon' | 'minimo'>): NivelEsfuerzo {
  const desde = ESFUERZOS.indexOf(base)
  const tope = Math.max(desde, ESFUERZOS.indexOf('xhigh'))
  const movido = Math.min(Math.max(desde + escalon, 0), tope)
  return ESFUERZOS[Math.max(movido, minimo ? ESFUERZOS.indexOf(minimo) : 0)]!
}

/**
 * El esfuerzo de un ayudante con esta marcha. Manda el fijo de su modelo, después su esfuerzo propio y,
 * si no tiene ninguno, la tarea. En lo delicado, un fijo bajo no rebaja.
 */
export function esfuerzoAyudante(ajustes: Ajustes, a: Pick<Ayudante, 'modelo' | 'esfuerzo' | 'escalon' | 'minimo'>, marcha: Marcha = INICIAL): NivelEsfuerzo {
  const suyos = paraMarcha(ajustes, marcha)
  const auto = a.esfuerzo ?? desplaza(esfuerzoDe(suyos, a.modelo)[marcha.grado], a)
  const fijo = fijoDe(suyos, a.modelo)
  const rebaja = fijo !== undefined && marcha.delicado && ESFUERZOS.indexOf(fijo) < ESFUERZOS.indexOf(auto)
  const elegido = fijo === undefined || rebaja ? auto : fijo
  return elegido === 'max' && !suyos.max ? 'xhigh' : elegido
}

/** El nivel con el que va la conversación cuando el plugin está activado. `completo` es el nombre largo del modelo, si ya se sabe. */
export function abarata(n: Nivel, ajustes: Ajustes, marcha: Marcha = INICIAL, completo?: string): Nivel {
  const suyos = paraMarcha(ajustes, marcha)
  const { conversacion, modelosCaros, funciones } = suyos
  const cambia = funciones.cambiarModelo && esCaro(n.modelo, modelosCaros) && !mismo(conversacion.modelo, n.modelo)
  // Pedir el máximo en el mensaje manda sobre un esfuerzo bajo elegido antes.
  // El nombre completo aprendido puede ser de otro modo.
  const largo = completo && mismo(conversacion.modelo, completo) ? completo : conversacion.modelo
  const modelo = cambia ? largo : n.modelo
  // Un fijo de la persona vale también sobre un esfuerzo bajo.
  const ajusta = funciones.ajustarEsfuerzo && (marcha.maximo || fijoDe(suyos, modelo) !== undefined || AJUSTABLES.includes(n.esfuerzo))
  return { modelo, esfuerzo: ajusta ? esfuerzoPara(marcha, modelo, suyos) : n.esfuerzo }
}
