// Qué claves admite cada bloque de los ajustes y qué valores. Lo usan la validación y /chicle.
import type { Mensajes } from '../idiomas'
import type { Ajustes, Ayudante, Esfuerzos, Familia, Grado, Limite, Modo, NivelEsfuerzo } from './tipos'

export const ESFUERZOS: NivelEsfuerzo[] = ['low', 'medium', 'high', 'xhigh', 'max']
export const GRADOS: Grado[] = ['ligero', 'normal', 'dificil', 'muyDificil']
export const FAMILIAS: Familia[] = ['haiku', 'sonnet', 'opus', 'fable']
export const PREFERENCIAS: Ajustes['idioma'][] = ['es', 'en', 'auto']
export const MODOS: Modo[] = ['maximo', 'normal', 'minimo']
export const NOMBRE = /^[A-Za-z0-9_-]{1,64}$/

/** `lee` devuelve el valor si es válido o `undefined`; `esperado` dice qué se admite. */
export type Campo<T> = { lee: (valor: unknown) => T | undefined; esperado: (m: Mensajes['esperado']) => string }
export type Lectores<T> = { [C in keyof T]-?: Campo<NonNullable<T[C]>> }

const campo = <T>(lee: Campo<T>['lee'], esperado: Campo<T>['esperado']): Campo<T> => ({ lee, esperado })
const unoDe = <T extends string>(opciones: T[]) => campo(v => opciones.find(o => o === v), m => m.unoDe(opciones.join(', ')))
const entero = (minimo: number) =>
  campo(v => (typeof v === 'number' && Number.isInteger(v) && v >= minimo ? v : undefined), m => m.entero(minimo))

export const TEXTO = campo(v => (typeof v === 'string' && v.trim() !== '' ? v : undefined), m => m.texto)
export const MODELO = campo(v => (typeof v === 'string' && /^[\w.:[\]-]+$/.test(v) ? v : undefined), m => m.modelo)
export const SI_NO = campo(v => (typeof v === 'boolean' ? v : undefined), m => m.siNo)
export const LISTA = campo(v => (Array.isArray(v) && v.every(x => TEXTO.lee(x) !== undefined) ? (v as string[]) : undefined), m => m.lista)
export const ESFUERZO = unoDe(ESFUERZOS)
export const IDIOMA = unoDe(PREFERENCIAS)
export const MODO = unoDe(MODOS)

/** `esfuerzo` y `esfuerzoDificil` son las claves de la 2.0: valen para todos los modelos. */
export const CONVERSACION: Lectores<{ modelo: string; esfuerzo: NivelEsfuerzo; esfuerzoDificil: NivelEsfuerzo }> = {
  modelo: MODELO,
  esfuerzo: ESFUERZO,
  esfuerzoDificil: ESFUERZO,
}
export const FIJO: Lectores<Partial<Record<Familia, NivelEsfuerzo>>> = { haiku: ESFUERZO, sonnet: ESFUERZO, opus: ESFUERZO, fable: ESFUERZO }
export const POR_GRADO: Lectores<Esfuerzos> = { ligero: ESFUERZO, normal: ESFUERZO, dificil: ESFUERZO, muyDificil: ESFUERZO }
export const PALABRAS: Lectores<Ajustes['palabras']> = { usarLasDeSerie: SI_NO, delicado: LISTA, dificil: LISTA }
export const RESUMENES: Lectores<Ajustes['resumenes']> = { avisarDesde: entero(1), resumirAl: entero(100_000), carpeta: TEXTO }
export const AYUDANTE: Lectores<Ayudante & { activo: boolean }> = {
  activo: SI_NO,
  modelo: MODELO,
  esfuerzo: ESFUERZO,
  escalon: entero(-4),
  minimo: ESFUERZO,
  descripcion: TEXTO,
  cuando: TEXTO,
  instrucciones: TEXTO,
  herramientas: LISTA,
  maxTurnos: entero(1),
  ventana: entero(100_000),
  sinClaudeMd: SI_NO,
}

export const LIMITE: Lectores<Limite> = { justo: entero(1), ritmoDesde: entero(0), tiempoDesde: entero(1), sobrado: entero(0) }

/** Bloques en los que todas las claves son del mismo tipo. */
export const todos = <T extends object>(base: T, uno: Campo<unknown>) => Object.fromEntries(Object.keys(base).map(clave => [clave, uno])) as unknown as Lectores<T>

export const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** El archivo de ajustes como objeto; `undefined` si no es un JSON. */
export function parsea(contenido: string): { dado: unknown } | undefined {
  try {
    // Algunos editores de Windows guardan una marca invisible al principio.
    return { dado: JSON.parse(contenido.replace(/^\uFEFF/, '')) }
  } catch {
    return undefined
  }
}
