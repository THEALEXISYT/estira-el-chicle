// Cuánto esfuerzo toca. Funciones puras. Con juicio, cada mensaje vale lo que pide; sin él, por palabras, se sube en el acto y se baja despacio.
import { ESFUERZOS, GRADOS } from '../ajustes/esquema'
import type { Ajustes, Grado, NivelEsfuerzo } from '../ajustes/tipos'
import { leeMensaje, type Lectura } from './mensaje'
import { esfuerzoDe, fijoDe } from './niveles'
import type { Juicio } from './valora'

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
  /** Veces que ha dicho que algo sigue fallando en este encargo. */
  fallos?: number
  /** Opus tiene que delimitar este encargo, o ya se ha hecho. */
  consulta?: 'pendiente' | 'hecha'
  /** Lo arrancó un mensaje automático: lo automático no pasa de «high». */
  techo?: true
}

export const INICIAL: Marcha = { grado: 'normal', calma: 0 }
/** Mensajes tranquilos seguidos para bajar un escalón. */
const CALMA_PARA_BAJAR = 2
/** Encargos seguidos sin mencionar lo delicado para soltarlo. */
const DELICADO_DURA = 3
/** Con dos fallos hace falta analizar; con tres, que lo mire Opus. */
const FALLOS_DIFICIL = 2
const FALLOS_MUY_DIFICIL = 3

const posicion = (g: Grado) => GRADOS.indexOf(g)
const mayor = (a: Grado, b: Grado) => (posicion(a) >= posicion(b) ? a : b)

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
 * La marcha cuando un modelo ha valorado el mensaje: manda lo que pide este, no lo que costó el anterior.
 * Solo lo sube que algo falle una y otra vez; lo delicado, como poco, va en lo normal.
 */
function juzgada(l: Lectura, previo: Marcha | undefined, juicio: Juicio): Marcha {
  const mismo = juicio.nuevo ? undefined : previo
  const continua = l.tipo === 'continua'
  const fallos = (mismo?.fallos ?? 0) + (l.falla ? 1 : 0)
  const porFallos: Grado = !l.falla || fallos < FALLOS_DIFICIL ? 'ligero' : fallos < FALLOS_MUY_DIFICIL ? 'dificil' : 'muyDificil'
  const grado = mayor(mayor(juicio.grado, porFallos), l.delicado ? 'normal' : 'ligero')
  const duro = grado === 'muyDificil'
  // Opus delimita una vez por encargo, y otra si aun así sigue fallando.
  const consulta = duro && (mismo?.consulta !== 'hecha' || (l.falla && fallos === FALLOS_MUY_DIFICIL)) ? 'pendiente' : mismo?.consulta === 'hecha' ? 'hecha' : undefined
  return {
    grado,
    calma: 0,
    ...((l.delicado || (continua && mismo?.delicado)) && { delicado: true as const }),
    ...((l.maximo || (continua && mismo?.maximo)) && { maximo: true as const }),
    // El máximo, solo si con lo más alto de lo automático ha seguido fallando.
    ...(duro && ((l.falla && mismo?.grado === 'muyDificil') || (continua && mismo?.tope)) && { tope: true as const }),
    ...((l.grande || (continua && mismo?.grande)) && { grande: true as const }),
    ...(fallos && { fallos }),
    ...(consulta && { consulta }),
  }
}

/** La marcha tras un mensaje. `previo` es `undefined` en el primero. Sin `juicio` deciden las palabras. */
export function avanza(l: Lectura, previo: Marcha | undefined, juicio?: Juicio): Marcha {
  if (juicio) return juzgada(l, previo, juicio)
  // Lo delicado pone un suelo mientras se trabaja en ello: se suelta tras varios encargos sin mencionarlo.
  const sinMencion = l.delicado || !previo?.delicado ? 0 : (previo.sinMencion ?? 0) + 1
  const delicado = l.delicado || (!!previo?.delicado && sinMencion < DELICADO_DURA)
  const suelo = (g: Grado): Grado => (delicado && posicion(g) < posicion('dificil') ? 'dificil' : g)
  const marcas = { ...(delicado && { delicado: true as const }), ...(delicado && sinMencion && { sinMencion }), ...(l.maximo && { maximo: true as const }), ...(alTope(l, previo) && { tope: true as const }), ...(l.grande && { grande: true as const }) }

  // «Sí», «sigue», «hazlo»: el mismo encargo.
  if (l.tipo === 'continua' && !l.maximo) {
    if (!previo) return { ...INICIAL, ...marcas }
    const { techo: _, ...sigue } = previo
    return { ...sigue, grado: mayor(previo.grado, 'normal') }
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
  const calculado = ajustes.max && marcha.tope ? 'max' : esfuerzoDe(ajustes, modelo)[marcha.grado]
  const auto = marcha.techo && ESFUERZOS.indexOf(calculado) > ESFUERZOS.indexOf('high') ? 'high' : calculado
  const rebaja = fijo !== undefined && marcha.delicado && ESFUERZOS.indexOf(fijo) < ESFUERZOS.indexOf(auto)
  const elegido = fijo === undefined || rebaja ? auto : fijo
  return elegido === 'max' && !ajustes.max ? 'xhigh' : elegido
}

/** El mensaje automático que arranca una sesión se valora como otro, pero sin pedir el máximo ni consultar a Opus. */
export function deArranque({ maximo: _, tope: __, consulta: ___, ...marcha }: Marcha): Marcha {
  return { ...marcha, techo: true }
}

/** Lee un mensaje y devuelve la marcha nueva; `avisaUltracode` solo la primera vez de cada encargo grande. */
export function decideGrado(texto: string, previo: Marcha | undefined, ajustes: Ajustes, juicio?: Juicio) {
  const lectura = leeMensaje(texto, ajustes)
  const marcha = avanza(lectura, previo, juicio)
  const avisaUltracode = ajustes.funciones.avisoUltracode && !!marcha.grande && !previo?.grande && !/\bultracode\b/i.test(texto)
  return { lectura, marcha: juicio ? marcha : { ...marcha, ...consultaPorPalabras(lectura, marcha, previo) }, avisaUltracode }
}

/** Sin quien valore la complejidad: se consulta al empezar algo muy difícil o grande, y otra vez si llega al tope. */
function consultaPorPalabras(l: Lectura, marcha: Marcha, previo: Marcha | undefined): Pick<Marcha, 'consulta'> {
  const duro = (m: Marcha | undefined) => m?.grado === 'muyDificil' || !!m?.grande
  if (!duro(marcha)) return {}
  const empieza = l.tipo === 'tarea' && (!duro(previo) || (!!marcha.tope && !previo?.tope))
  const consulta = empieza ? 'pendiente' : previo?.consulta
  return consulta ? { consulta } : {}
}
