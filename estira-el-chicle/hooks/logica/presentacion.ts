// Los textos que ven la persona y Claude.
import type { Visto } from '../../types'
import type { Ajustes, Grado } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import { duracion, type Ventana } from './limite'
import { esfuerzoDe, fijoDe } from './niveles'
import { rellena } from './texto'

export const nombreEsfuerzo = (esfuerzo: string | number, { lengua }: Ajustes) => IDIOMAS[lengua].esfuerzos[String(esfuerzo)] ?? String(esfuerzo)
export const nombreAgente = (tipo: string, { lengua }: Ajustes) => IDIOMAS[lengua].agentes[tipo] ?? tipo.split(':').pop() ?? tipo

/** «claude-sonnet-5-6» → «Sonnet 5.6»; el alias «sonnet» → «Sonnet». */
export function nombreModelo(modelo: string): string {
  const [, familia, mayor, menor] = /(opus|sonnet|haiku|fable)(?:-(\d{1,2})(?!\d)(?:-(\d{1,2})(?!\d))?)?/i.exec(modelo) ?? []
  if (familia === undefined) return modelo
  return familia.charAt(0).toUpperCase() + familia.slice(1) + (mayor ? ` ${mayor}${menor ? `.${menor}` : ''}` : '')
}

/** Los huecos que admiten los textos y las reglas. */
export function huecos(ajustes: Ajustes): Record<string, string> {
  const { conversacion, ordenes, resumenes } = ajustes
  const tabla = esfuerzoDe(ajustes, conversacion.modelo)
  const nombre = (grado: Grado) => nombreEsfuerzo(fijoDe(ajustes, conversacion.modelo) ?? tabla[grado], ajustes)
  return {
    modelo: nombreModelo(conversacion.modelo),
    esfuerzoLigero: nombre('ligero'),
    esfuerzo: nombre('normal'),
    esfuerzoDificil: nombre('dificil'),
    esfuerzoMuyDificil: nombre('muyDificil'),
    forzar: ordenes.forzar,
    ahorrar: ordenes.ahorrar,
    carpeta: resumenes.carpeta,
  }
}

export function linea(v: Visto, ajustes: Ajustes): string {
  const { textos, lengua } = ajustes
  const m = IDIOMAS[lengua].linea
  const motivo = v.motivo && { forzado: textos.motivoForzado, 'a mano': textos.motivoAMano }[v.motivo]
  const partes = [v.modo === 'estirado' ? textos.activado : `${textos.enPausa}${motivo ? `: ${motivo}` : ''}`]
  if (ajustes.ahorro !== 'normal') partes.push(IDIOMAS[lengua].modos[ajustes.ahorro])
  if (v.modelo !== undefined) partes.push(nombreModelo(v.modelo))
  if (v.modelo !== undefined && v.esfuerzo !== undefined) partes.push(m.esfuerzo(nombreEsfuerzo(v.esfuerzo, ajustes)))
  if (v.agentes?.length) partes.push(m.agentes(v.agentes))
  return partes.join(' · ')
}

/** La pregunta cuando el límite va justo. */
export function avisoLimite({ kind, porciento, queda, noLlega }: Ventana, { lengua }: Ajustes): string {
  const m = IDIOMAS[lengua].limite
  return m.poco(m.ventanas[kind], Math.round(porciento), queda === undefined ? undefined : duracion(queda), noLlega)
}

export const textoPausar = (original: string | undefined, modelo: string | undefined, { textos }: Ajustes) =>
  original && original !== modelo ? rellena(textos.botonVolver, { modelo: nombreModelo(original) }) : textos.botonPausar

/** Las instrucciones permanentes, o `''` si no queda ninguna. */
export function instrucciones(ajustes: Ajustes, plugin: string): string {
  const { funciones, ayudantes, reglas } = ajustes
  const lista = Object.entries(funciones.ayudantes ? ayudantes : {})
    .map(([nombre, a]) => `- \`${plugin}:${nombre}\` (${nombreModelo(a.modelo)}): ${a.cuando}`)
    .join('\n')
  const valores = { ...huecos(ajustes), ayudantes: lista }
  const { cuidado, ...resto } = reglas
  return [...Object.values(resto), ...(cuidado ? [cuidado] : [])]
    .filter(seccion => lista !== '' || !seccion.includes('{ayudantes}'))
    .map(seccion => rellena(seccion, valores))
    .join('\n\n')
}
