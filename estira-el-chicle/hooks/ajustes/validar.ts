// Mezcla los ajustes de la persona con los de serie. Lo que esté mal se ignora con un aviso: nunca rompe el plugin.
import { POR_DEFECTO } from './porDefecto'
import type { Ajustes, Ayudante, NivelEsfuerzo } from './tipos'

export type Resultado = { ajustes: Ajustes; avisos: string[] }

/** Devuelve el valor si es válido o `undefined`. */
type Lector<T> = (valor: unknown) => T | undefined
type Campo<T> = [Lector<T>, string]
type Lectores<T> = { [C in keyof T]: Campo<T[C]> }

const ESFUERZOS: NivelEsfuerzo[] = ['low', 'medium', 'high', 'xhigh', 'max']
const NOMBRE = /^[A-Za-z0-9_-]{1,64}$/

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const texto: Lector<string> = v => (typeof v === 'string' && v.trim() !== '' ? v : undefined)
const esLista: Lector<string[]> = v => (Array.isArray(v) && v.every(x => texto(x) !== undefined) ? (v as string[]) : undefined)

const TEXTO: Campo<string> = [texto, 'un texto entre comillas']
const MODELO: Campo<string> = [v => (typeof v === 'string' && /^[\w.:[\]-]+$/.test(v) ? v : undefined), 'un modelo, como "sonnet", "opus" o "haiku"']
const SI_NO: Campo<boolean> = [v => (typeof v === 'boolean' ? v : undefined), 'true o false']
const LISTA: Campo<string[]> = [esLista, 'una lista de textos, como ["a", "b"]']
const ESFUERZO: Campo<NivelEsfuerzo> = [v => ESFUERZOS.find(e => e === v), `uno de ${ESFUERZOS.join(', ')}`]
const numero = (minimo: number): Campo<number> => [
  v => (typeof v === 'number' && Number.isInteger(v) && v >= minimo ? v : undefined),
  `un número entero desde ${minimo}`,
]

const AYUDANTE: Lectores<Ayudante> = {
  modelo: MODELO,
  esfuerzo: ESFUERZO,
  descripcion: TEXTO,
  cuando: TEXTO,
  instrucciones: TEXTO,
  herramientas: LISTA,
  maxTurnos: numero(1),
  ventana: numero(100_000),
  sinClaudeMd: SI_NO,
}

const AYUDANTE_NUEVO: Ayudante = {
  modelo: POR_DEFECTO.conversacion.modelo,
  esfuerzo: POR_DEFECTO.conversacion.esfuerzo,
  descripcion: '',
  cuando: '',
  instrucciones: '',
  herramientas: ['Read', 'Grep', 'Glob'],
  maxTurnos: 30,
  ventana: 200_000,
  sinClaudeMd: false,
}

/** Copia `base` cambiando las claves válidas de `dado`. */
function mezcla<T extends object>(ruta: string, base: T, dado: unknown, lectores: Lectores<T>, avisos: string[]): T {
  const salida = { ...base }
  if (dado === undefined) return salida
  if (!esObjeto(dado)) {
    avisos.push(`«${ruta}» debe ser un bloque entre llaves; se usan los valores de serie.`)
    return salida
  }
  for (const [clave, valor] of Object.entries(dado)) {
    if (!Object.hasOwn(lectores, clave)) {
      avisos.push(`«${ruta}.${clave}» no existe y se ignora.`)
      continue
    }
    const [lee, esperado] = lectores[clave as keyof T]
    const leido = lee(valor)
    if (leido === undefined) avisos.push(`«${ruta}.${clave}» debe ser ${esperado}; se usa el valor de serie.`)
    else salida[clave as keyof T] = leido
  }
  return salida
}

const todos = <T extends object>(base: T, campo: Campo<unknown>) => Object.fromEntries(Object.keys(base).map(clave => [clave, campo])) as unknown as Lectores<T>

/** Ayudantes y reglas van por nombre: `false` quita; otra cosa cambia o añade. */
function porNombre<T>(ruta: string, base: Record<string, T>, dado: unknown, lee: (nombre: string, valor: unknown, previo: T | undefined) => T | undefined, avisos: string[]): Record<string, T> {
  const salida = { ...base }
  if (dado === undefined) return salida
  if (!esObjeto(dado)) {
    avisos.push(`«${ruta}» debe ser un bloque entre llaves; se usan los de serie.`)
    return salida
  }
  for (const [nombre, valor] of Object.entries(dado)) {
    if (!NOMBRE.test(nombre)) avisos.push(`«${ruta}.${nombre}»: el nombre solo admite letras sin tilde, números, «-» y «_».`)
    else if (valor === false) delete salida[nombre]
    else {
      const leido = lee(nombre, valor, base[nombre])
      if (leido !== undefined) salida[nombre] = leido
    }
  }
  return salida
}

export function validar(dado: unknown): Resultado {
  const avisos: string[] = []
  const d = POR_DEFECTO
  if (!esObjeto(dado)) return { ajustes: d, avisos: ['El archivo de ajustes debe empezar por «{»; se usan los valores de serie.'] }
  for (const clave of Object.keys(dado)) if (!Object.hasOwn(d, clave)) avisos.push(`«${clave}» no existe y se ignora.`)

  let ordenes = mezcla('ordenes', d.ordenes, dado.ordenes, todos(d.ordenes, TEXTO), avisos)
  if (ordenes.forzar.trim().toLowerCase() === ordenes.ahorrar.trim().toLowerCase()) {
    avisos.push('Las dos órdenes no pueden ser iguales; se usan las de serie.')
    ordenes = d.ordenes
  }

  let modelosCaros = d.modelosCaros
  if (dado.modelosCaros !== undefined) {
    const leidos = esLista(dado.modelosCaros)
    if (leidos === undefined) avisos.push(`«modelosCaros» debe ser ${LISTA[1]}; se usa el valor de serie.`)
    else modelosCaros = leidos
  }

  const ayudantes = porNombre(
    'ayudantes',
    d.ayudantes,
    dado.ayudantes,
    (nombre, valor, previo) => {
      const leido = mezcla(`ayudantes.${nombre}`, previo ?? AYUDANTE_NUEVO, valor, AYUDANTE, avisos)
      if (leido.descripcion && leido.instrucciones) return { ...leido, cuando: leido.cuando || leido.descripcion }
      avisos.push(`El ayudante «${nombre}» es nuevo y necesita «descripcion» e «instrucciones»; se ignora.`)
      return undefined
    },
    avisos,
  )

  const reglas = porNombre(
    'reglas',
    d.reglas,
    dado.reglas,
    (nombre, valor) => {
      const leido = texto(valor)
      if (leido === undefined) avisos.push(`«reglas.${nombre}» debe ser un texto o false; se ignora.`)
      return leido
    },
    avisos,
  )

  return {
    avisos,
    ajustes: {
      conversacion: mezcla('conversacion', d.conversacion, dado.conversacion, { modelo: MODELO, esfuerzo: ESFUERZO, esfuerzoDificil: ESFUERZO }, avisos),
      modelosCaros,
      funciones: mezcla('funciones', d.funciones, dado.funciones, todos(d.funciones, SI_NO), avisos),
      ordenes,
      palabras: mezcla('palabras', d.palabras, dado.palabras, { usarLasDeSerie: SI_NO, delicado: LISTA, dificil: LISTA }, avisos),
      textos: mezcla('textos', d.textos, dado.textos, todos(d.textos, TEXTO), avisos),
      resumenes: mezcla('resumenes', d.resumenes, dado.resumenes, { avisarDesde: numero(1), resumirAl: numero(100_000), carpeta: TEXTO }, avisos),
      ayudantes,
      reglas,
    },
  }
}

/** A partir del contenido del archivo; `undefined` si no hay archivo. */
export function leeAjustes(contenido: string | undefined): Resultado {
  if (contenido === undefined) return { ajustes: POR_DEFECTO, avisos: [] }
  let dado: unknown
  try {
    // Algunos editores de Windows guardan una marca invisible al principio.
    dado = JSON.parse(contenido.replace(/^\uFEFF/, ''))
  } catch {
    return { ajustes: POR_DEFECTO, avisos: ['El archivo de ajustes no es un JSON válido (revisa comas y comillas); se usan los valores de serie.'] }
  }
  return validar(dado)
}
