// Cuánto esfuerzo toca. Funciones puras: se sube en el acto y se baja despacio, para no ir saltando ni gastar caché.
import { ESFUERZOS, GRADOS } from '../ajustes/esquema'
import type { Ajustes, Grado, NivelEsfuerzo } from '../ajustes/tipos'
import { leeMensaje, type Lectura } from './mensaje'
import { esfuerzoDe, fijoDe } from './niveles'

/** Lo que se arrastra de un mensaje al siguiente. */
export type Marcha = {
  grado: Grado
  /** Mensajes tranquilos seguidos. */
  calma: number
  delicado?: true
  /** Encargos seguidos sin volver a mencionar lo delicado. */
  sinMencion?: number
  maximo?: true
  /** Lo más difícil: con «max» permitido, este encargo va al máximo. */
  tope?: true
  grande?: true
}

export const INICIAL: Marcha = { grado: 'normal', calma: 0 }
/** Mensajes tranquilos seguidos para bajar un escalón. */
const CALMA_PARA_BAJAR = 2
/** Encargos seguidos sin mencionar lo delicado para soltarlo. */
const DELICADO_DURA = 3

const posicion = (g: Grado) => GRADOS.indexOf(g)

/** El grado que pide el mensaje, sin mirar la histéresis. */
function pedido(l: Lectura, previo: Marcha | undefined, delicado: boolean): Grado {
  if (l.tipo === 'ligero' && !delicado) return 'ligero'
  const seguiaFallando = l.falla && previo !== undefined && posicion(previo.grado) >= posicion('dificil')
  if (l.senales >= 2 || seguiaFallando) return 'muyDificil'
  return l.senales === 1 ? 'dificil' : 'normal'
}

/** Muchas señales a la vez, un encargo grande y además difícil, o sigue fallando cuando ya iba en lo muy difícil. */
const alTope = (l: Lectura, previo: Marcha | undefined) => l.senales >= 3 || (l.grande && l.senales >= 2) || (l.falla && previo?.grado === 'muyDificil')

/**
 * La marcha tras un mensaje. `previo` es `undefined` en el primero.
 * Con `juicio` (la dificultad valorada por un modelo) se aplica en el acto, sin contar mensajes.
 */
export function avanza(l: Lectura, previo: Marcha | undefined, juicio?: Grado): Marcha {
  // Lo delicado pone un suelo mientras se trabaja en ello: se suelta tras varios encargos sin mencionarlo.
  const sinMencion = l.delicado || !previo?.delicado ? 0 : (previo.sinMencion ?? 0) + 1
  const delicado = l.delicado || (!!previo?.delicado && sinMencion < DELICADO_DURA)
  const suelo = (g: Grado): Grado => (delicado && posicion(g) < posicion('dificil') ? 'dificil' : g)
  const marcas = { ...(delicado && { delicado: true as const }), ...(delicado && sinMencion && { sinMencion }), ...(l.maximo && { maximo: true as const }), ...(alTope(l, previo) && { tope: true as const }), ...(l.grande && { grande: true as const }) }

  // «Sí», «sigue», «hazlo»: el mismo encargo.
  if (l.tipo === 'continua' && !l.maximo) return previo ? { ...previo } : { ...INICIAL, ...marcas }

  if (juicio) {
    const minimo: Grado = l.delicado ? 'dificil' : 'ligero'
    const grado = l.falla && previo && posicion(previo.grado) >= posicion('dificil') ? 'muyDificil' : posicion(juicio) < posicion(minimo) ? minimo : juicio
    return { grado, calma: 0, ...marcas }
  }

  const meta = suelo(pedido(l, previo, delicado))
  if (!previo) return { grado: meta, calma: 0, ...marcas }
  const actual = suelo(previo.grado)
  if (posicion(meta) >= posicion(actual)) return { grado: meta, calma: 0, ...marcas }
  const calma = previo.calma + 1
  if (calma < CALMA_PARA_BAJAR) return { grado: actual, calma, ...marcas }
  return { grado: suelo(GRADOS[posicion(actual) - 1]!), calma: 0, ...marcas }
}

/**
 * El esfuerzo de un modelo con esta marcha. Manda, por este orden: pedir el máximo en el mensaje,
 * el fijo de la persona y lo automático. En lo delicado, un fijo bajo no rebaja lo automático.
 * «max» solo sale si la persona lo quiere.
 */
export function esfuerzoPara(marcha: Marcha, modelo: string, ajustes: Ajustes): NivelEsfuerzo {
  if (marcha.maximo) return 'max'
  const fijo = fijoDe(ajustes, modelo)
  const auto = ajustes.max && marcha.tope ? 'max' : esfuerzoDe(ajustes, modelo)[marcha.grado]
  const rebaja = fijo !== undefined && marcha.delicado && ESFUERZOS.indexOf(fijo) < ESFUERZOS.indexOf(auto)
  const elegido = fijo === undefined || rebaja ? auto : fijo
  return elegido === 'max' && !ajustes.max ? 'xhigh' : elegido
}

/** Lee un mensaje y devuelve la marcha nueva; `avisaUltracode` solo la primera vez de cada encargo grande.
 * `pideArquitecto`, al empezar un encargo muy difícil o grande, y otra vez si llega al tope. */
export function decideGrado(texto: string, previo: Marcha | undefined, ajustes: Ajustes, juicio?: Grado) {
  const lectura = leeMensaje(texto, ajustes)
  const marcha = avanza(lectura, previo, juicio)
  const avisaUltracode = ajustes.funciones.avisoUltracode && !!marcha.grande && !previo?.grande && !/\bultracode\b/i.test(texto)
  // El tamaño solo cuenta cuando no hay quien valore la complejidad.
  const duro = (m: Marcha) => m.grado === 'muyDificil' || (!juicio && !!m.grande)
  const pideArquitecto = lectura.tipo === 'tarea' && duro(marcha) && (!previo || !duro(previo) || (!!marcha.tope && !previo.tope))
  return { lectura, marcha, avisaUltracode, pideArquitecto }
}
