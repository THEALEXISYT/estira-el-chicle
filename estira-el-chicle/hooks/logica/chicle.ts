// El comando /chicle: entiende lo escrito y calcula el archivo de ajustes nuevo. Funciones puras.
import { AYUDANTES } from '../ajustes/ayudantes'
import { ESFUERZO, ESFUERZOS, esObjeto, FAMILIAS, GRADOS, IDIOMA, MODOS, parsea, PREFERENCIAS } from '../ajustes/esquema'
import type { Ajustes, Funciones, Grado, Modo } from '../ajustes/tipos'
import { IDIOMAS, type Mensajes } from '../idiomas'
import { duracion, type Ventana } from './limite'
import { esfuerzoAyudante, familia } from './niveles'
import { llano } from './texto'

/** Ruta de claves y su valor nuevo; `undefined` borra la clave. */
type Cambio = [ruta: string[], valor: unknown]

export type Orden = { tipo: 'estado' } | { tipo: 'error'; texto: string } | { tipo: 'linea'; vista: 'entera' | 'mini' | 'oculta' } | { tipo: 'actualizar' } | { tipo: 'cambia'; cambios: Cambio[]; resumen?: string; nota?: string }

type Contexto = { m: Mensajes['chicle']; ajustes: Ajustes }
type Manejador = (args: string[], ctx: Contexto) => Orden

const error = (texto: string): Orden => ({ tipo: 'error', texto })
const busca = <T extends string>(opciones: T[], dado: string) => opciones.find(o => llano(o) === llano(dado))
const cambia = (resumen: string, ...cambios: Cambio[]): Orden => ({ tipo: 'cambia', cambios, resumen })

const leeModelo = (dado: string) => (familia(dado) && /^[\w.:[\]-]+$/.test(dado) ? dado.toLowerCase() : undefined)

const GRADO_ESCRITO: Record<string, Grado> = { ...Object.fromEntries(GRADOS.map(g => [g.toLowerCase(), g])), light: 'ligero', hard: 'dificil', veryhard: 'muyDificil' }
const leeGrado = (dado: string): Grado | undefined => {
  const clave = llano(dado).replace(/[-_]/g, '')
  return Object.hasOwn(GRADO_ESCRITO, clave) ? GRADO_ESCRITO[clave] : undefined
}

// Los niveles también se pueden escribir como se dicen.
const NIVEL_ESCRITO: Record<string, string> = { bajo: 'low', medio: 'medium', alto: 'high', extra: 'xhigh', maximo: 'max' }
const leeNivel = (dado: string) => {
  const clave = llano(dado)
  return ESFUERZO.lee(Object.hasOwn(NIVEL_ESCRITO, clave) ? NIVEL_ESCRITO[clave] : clave)
}
const esUltra = (dado: string) => /^ultra(code)?$/.test(llano(dado))

const siNo = (dado: string) => ({ on: true, off: false })[llano(dado) as 'on' | 'off'] as boolean | undefined

const modelo: Manejador = ([dado, sobra], { m }) => {
  if (dado === undefined || sobra !== undefined) return error(m.uso(`modelo <${FAMILIAS.join('|')}>`))
  const leido = leeModelo(dado)
  if (!leido) return error(m.noValido(dado, FAMILIAS.join(', ')))
  return cambia(`conversacion.modelo = ${leido}`, [['conversacion', 'modelo'], leido])
}

/** `<modelo> <normal> [dificil]` o `<modelo> <grado> <valor>`. */
const esfuerzo: Manejador = ([de, primero, segundo, sobra], { m, ajustes }) => {
  const uso = m.uso(`esfuerzo <${FAMILIAS.join('|')}> <normal> [dificil] | <ligero|normal|dificil|muy-dificil> <valor>`)
  if (de === undefined || primero === undefined || sobra !== undefined) return error(uso)
  const cual = familia(de)
  if (!cual) return error(m.noValido(de, FAMILIAS.join(', ')))
  const grado = leeGrado(primero)
  if (grado && segundo === undefined) return error(uso)
  const pedidos: [Grado, string][] = grado ? [[grado, segundo!]] : [['normal', primero]]
  if (!grado && segundo !== undefined) pedidos.push(['dificil', segundo])
  const cambios: Cambio[] = []
  for (const [g, dado] of pedidos) {
    const nivel = leeNivel(dado)
    if (esUltra(dado)) return error(m.ultra)
    if (!nivel) return error(m.noValido(dado, ESFUERZOS.join(', ')))
    if (nivel === 'max' && !ajustes.max) return error(m.pideMax)
    cambios.push([['esfuerzo', cual, g], nivel])
  }
  return cambia(cambios.map(([ruta, valor]) => `${ruta.join('.')} = ${valor}`).join(', '), ...cambios)
}

/** `fijo <modelo> <valor|auto>`, uno o varios pares. */
const fijo: Manejador = (args, { m, ajustes }) => {
  if (!args.length || args.length % 2) return error(m.uso(`fijo <${FAMILIAS.join('|')}> <${ESFUERZOS.join('|')}|auto> [...]`))
  const cambios: Cambio[] = []
  const resumen: string[] = []
  for (let i = 0; i < args.length; i += 2) {
    const [de, dado] = [args[i]!, args[i + 1]!]
    const cual = familia(de)
    if (!cual) return error(m.noValido(de, FAMILIAS.join(', ')))
    if (esUltra(dado)) return error(m.ultra)
    const nivel = llano(dado) === 'auto' ? undefined : leeNivel(dado)
    if (llano(dado) !== 'auto' && !nivel) return error(m.noValido(dado, [...ESFUERZOS, 'auto'].join(', ')))
    if (nivel === 'max' && !ajustes.max) return error(m.pideMax)
    cambios.push([['fijo', cual], nivel])
    resumen.push(`${cual} = ${nivel ?? 'auto'}`)
  }
  return cambia(resumen.join(', '), ...cambios)
}

/** `auto` suelta todos los fijos; `auto <modelo>`, solo ese. */
const auto: Manejador = ([de, sobra], { m }) => {
  if (sobra !== undefined) return error(m.uso('auto [modelo]'))
  if (de === undefined) return cambia('auto', [['fijo'], undefined])
  const cual = familia(de)
  return cual ? cambia(`${cual} = auto`, [['fijo', cual], undefined]) : error(m.noValido(de, FAMILIAS.join(', ')))
}

const max: Manejador = ([dado, sobra], { m }) => {
  if (dado === undefined || sobra !== undefined) return error(m.uso('max on|off'))
  const pedido = siNo(dado)
  if (pedido === undefined) return error(m.noValido(dado, 'on, off'))
  return { tipo: 'cambia', resumen: `max = ${dado.toLowerCase()}`, cambios: [[['max'], pedido]], ...(pedido && { nota: m.gastaMucho }) }
}

const ayudante: Manejador = ([quien, que, nivel, sobra], { m, ajustes }) => {
  const nombres = [...new Set([...Object.keys(AYUDANTES), ...Object.keys(ajustes.ayudantes)])]
  if (quien === undefined || que === undefined || sobra !== undefined) return error(m.uso(`ayudante <${nombres.join('|')}> <modelo> [esfuerzo] | off`))
  // Los propios desactivados no están en `ajustes`, pero se pueden volver a activar por su nombre.
  const nombre = busca(nombres, quien) ?? quien
  const ruta = ['ayudantes', nombre]
  if (llano(que) === 'off') {
    if (!busca(nombres, quien)) return error(m.noValido(quien, nombres.join(', ')))
    return cambia(`${nombre} = off`, [[...ruta, 'activo'], false])
  }
  const leido = leeModelo(que)
  if (!leido) return error(m.noValido(que, [...FAMILIAS, 'off'].join(', ')))
  const conEsfuerzo = nivel === undefined ? undefined : leeNivel(nivel)
  if (nivel !== undefined && !conEsfuerzo) return error(m.noValido(nivel, ESFUERZOS.join(', ')))
  if (conEsfuerzo === 'max' && !ajustes.max) return error(m.pideMax)
  const cambios: Cambio[] = [[[...ruta, 'activo'], undefined], [[...ruta, 'modelo'], leido]]
  if (conEsfuerzo) cambios.push([[...ruta, 'esfuerzo'], conEsfuerzo])
  return cambia(`${nombre} = ${[leido, conEsfuerzo].filter(Boolean).join(' ')}`, ...cambios)
}

const funcion: Manejador = ([cual, valor, sobra], { m, ajustes }) => {
  const nombres = Object.keys(ajustes.funciones) as (keyof Funciones)[]
  if (cual === undefined || valor === undefined || sobra !== undefined) return error(m.uso(`funcion <${nombres.join('|')}> on|off`))
  const nombre = busca(nombres, cual)
  if (!nombre) return error(m.noValido(cual, nombres.join(', ')))
  const pedido = siNo(valor)
  if (pedido === undefined) return error(m.noValido(valor, 'on, off'))
  return cambia(`funciones.${nombre} = ${valor.toLowerCase()}`, [['funciones', nombre], pedido])
}

const idioma: Manejador = ([dado, sobra], { m }) => {
  if (dado === undefined || sobra !== undefined) return error(m.uso(`idioma ${PREFERENCIAS.join('|')}`))
  const leido = IDIOMA.lee(dado.toLowerCase())
  return leido ? cambia(`idioma = ${leido}`, [['idioma'], leido]) : error(m.noValido(dado, PREFERENCIAS.join(', ')))
}

const MODO_ESCRITO: Record<string, Modo> = { ...Object.fromEntries(MODOS.map(x => [x, x])), max: 'maximo', min: 'minimo' }

const ahorro: Manejador = ([dado, sobra], { m }) => {
  const uso = 'maximo|normal|minimo'
  if (dado === undefined || sobra !== undefined) return error(m.uso(`ahorro ${uso}`))
  const clave = llano(dado)
  if (!Object.hasOwn(MODO_ESCRITO, clave)) return error(m.noValido(dado, uso))
  const modo = MODO_ESCRITO[clave]!
  return cambia(`ahorro = ${modo}`, [['ahorro'], modo])
}

const VISTAS = { entera: 'entera', full: 'entera', mini: 'mini', min: 'mini', oculta: 'oculta', off: 'oculta', hide: 'oculta' } as const

const linea: Manejador = ([dado, sobra], { m }) => {
  const uso = 'entera|mini|oculta'
  if (dado === undefined || sobra !== undefined) return error(m.uso(`linea ${uso}`))
  const clave = llano(dado)
  if (!Object.hasOwn(VISTAS, clave)) return error(m.noValido(dado, uso))
  return { tipo: 'linea', vista: VISTAS[clave as keyof typeof VISTAS] }
}

const actualizar: Manejador = ([sobra], { m }) => (sobra === undefined ? { tipo: 'actualizar' } : error(m.uso('actualizar')))

/** Quita solo lo que se puede cambiar con /chicle. */
const reset: Manejador = () => ({
  tipo: 'cambia',
  cambios: [
    ...[['ahorro'], ['idioma'], ['esfuerzo'], ['fijo'], ['max'], ['funciones'], ['conversacion', 'modelo'], ['conversacion', 'esfuerzo'], ['conversacion', 'esfuerzoDificil']].map((ruta): Cambio => [ruta, undefined]),
    ...Object.keys(AYUDANTES).flatMap(nombre => ['activo', 'modelo', 'esfuerzo'].map((clave): Cambio => [['ayudantes', nombre, clave], undefined])),
  ],
})

const RUTAS: Record<string, Manejador> = { modelo, esfuerzo, fijo, auto, max, ayudante, funcion, idioma, ahorro, linea, actualizar, reset }
const INGLES: Record<string, string> = { update: 'actualizar', line: 'linea', model: 'modelo', effort: 'esfuerzo', agent: 'ayudante', feature: 'funcion', language: 'idioma', save: 'ahorro', lock: 'fijo', fix: 'fijo' }

export function entiende(args: string, ajustes: Ajustes): Orden {
  const m = IDIOMAS[ajustes.lengua].chicle
  const [primera, ...resto] = args.trim().split(/\s+/).filter(Boolean)
  if (primera === undefined) return { tipo: 'estado' }
  const clave = llano(primera)
  const nombre = Object.hasOwn(INGLES, clave) ? INGLES[clave]! : clave
  if (!Object.hasOwn(RUTAS, nombre)) return error(`${m.noValido(primera, Object.keys(RUTAS).join(', '))}\n${m.ayuda}`)
  return RUTAS[nombre]!(resto, { m, ajustes })
}

export type Escrito = { contenido: string } | { roto: true } | { noBloque: string }

/** Aplica los cambios sobre el archivo tal como está, sin tocar lo demás. */
export function escribe(contenido: string | undefined, cambios: Cambio[]): Escrito {
  const leido = contenido === undefined || contenido.trim() === '' ? { dado: {} } : parsea(contenido)
  if (!leido || !esObjeto(leido.dado)) return { roto: true }
  const archivo = leido.dado
  for (const [ruta, valor] of cambios) {
    const padres: Record<string, unknown>[] = [archivo]
    for (const [i, clave] of ruta.slice(0, -1).entries()) {
      const padre = padres[i]!
      let hijo = padre[clave]
      if (valor === undefined && (hijo === undefined || hijo === false)) break
      // Un ayudante quitado con `false` se puede volver a poner.
      if (hijo === undefined || (hijo === false && ruta[0] === 'ayudantes')) hijo = padre[clave] = {}
      if (!esObjeto(hijo)) return { noBloque: ruta.slice(0, i + 1).join('.') }
      padres.push(hijo)
    }
    const ultimo = ruta.at(-1)!
    if (padres.length < ruta.length) {
      // Reponer un ayudante quitado con `false`.
      if (ruta[0] === 'ayudantes' && esObjeto(padres[1]) && padres[1][ruta[1]!] === false) delete padres[1][ruta[1]!]
    } else if (valor !== undefined) padres.at(-1)![ultimo] = valor
    else delete padres.at(-1)![ultimo]
    // Los bloques que este cambio deja vacíos sobran.
    for (let i = padres.length - 1; valor === undefined && i > 0 && Object.keys(padres[i]!).length === 0; i--) delete padres[i - 1]![ruta[i - 1]!]
  }
  return { contenido: `${JSON.stringify(archivo, null, 2)}\n` }
}

/** Lo que enseña `/chicle` sin argumentos. */
export function estado(ajustes: Ajustes, ventanas: Ventana[] = [], temporal = false): string {
  const { idioma, lengua, conversacion, funciones, ayudantes, max } = ajustes
  const m = IDIOMAS[lengua].chicle
  const t = m.estado
  const { modos, limite } = IDIOMAS[lengua]
  const usos = ventanas.map(v => `${limite.ventanas[v.kind]} ${Math.round(v.porciento)} %${v.queda === undefined ? '' : ` (${limite.renueva(duracion(v.queda))})`}`)
  const consejo = ventanas.some(v => v.justo)
    ? ajustes.ahorro === 'maximo' ? limite.yaMaximo : limite.vasJusto
    : ventanas.length && ventanas.every(v => v.sobrado) && ajustes.ahorro !== 'minimo' ? limite.sobrado : limite.bien
  const helpers = [...new Set([...Object.keys(AYUDANTES), ...Object.keys(ayudantes)])].map(nombre => {
    const a = ayudantes[nombre]
    if (!a) return `${nombre}: ${t.apagado}`
    const quieto = a.esfuerzo ?? ajustes.fijo[familia(a.modelo) ?? 'sonnet']
    const sigue = funciones.ajustarEsfuerzo && quieto === undefined
    return `${nombre}: ${a.modelo} ${sigue ? `auto ${GRADOS.map(grado => esfuerzoAyudante(ajustes, a, { grado, calma: 0 })).join('/')}` : esfuerzoAyudante(ajustes, a)}`
  })
  return [
    t.titulo,
    `${t.ahorro}: ${modos[ajustes.ahorro]}${temporal ? ` (${limite.temporal})` : ''}`,
    `${t.limite}: ${usos.length ? usos.join(' · ') : limite.sinDatos}`,
    ...(usos.length ? [consejo] : []),
    `${t.idioma}: ${idioma}${idioma === 'auto' ? ` (${lengua})` : ''}`,
    `${t.modelo}: ${conversacion.modelo}`,
    `${t.esfuerzo}: ${FAMILIAS.map(f => `${f} ${ajustes.fijo[f] ? `${t.fijo} ${ajustes.fijo[f]}` : `auto ${GRADOS.map(g => ajustes.esfuerzo[f][g]).join('/')}`}`).join(' · ')}`,
    `${t.max}: ${max ? 'on' : 'off'}`,
    `${t.ayudantes}: ${helpers.join(' · ')}`,
    `${t.funciones}: ${Object.entries(funciones).map(([nombre, si]) => `${nombre} ${si ? 'on' : 'off'}`).join(' · ')}`,
    '',
    m.ayuda,
  ].join('\n')
}
