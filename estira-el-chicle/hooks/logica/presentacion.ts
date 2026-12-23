// Los textos que ven la persona y Claude.
import type { Visto } from '../../types'
import type { Ajustes } from '../ajustes/tipos'
import { rellena } from './texto'

const ESFUERZOS: Record<string, string> = { low: 'bajo', medium: 'medio', high: 'alto', xhigh: 'muy alto', max: 'máximo' }
const AGENTES: Record<string, string> = { 'general-purpose': 'general', fork: 'copia' }

export const nombreEsfuerzo = (esfuerzo: string | number) => ESFUERZOS[String(esfuerzo)] ?? String(esfuerzo)
export const nombreAgente = (tipo: string) => AGENTES[tipo] ?? tipo.split(':').pop() ?? tipo

/** «claude-sonnet-5-6» → «Sonnet 5.6»; el alias «sonnet» → «Sonnet». */
export function nombreModelo(modelo: string): string {
  const [, familia, mayor, menor] = /(opus|sonnet|haiku|fable)(?:-(\d{1,2})(?!\d)(?:-(\d{1,2})(?!\d))?)?/i.exec(modelo) ?? []
  if (familia === undefined) return modelo
  return familia.charAt(0).toUpperCase() + familia.slice(1) + (mayor ? ` ${mayor}${menor ? `.${menor}` : ''}` : '')
}

/** Los huecos que admiten los textos y las reglas. */
export const huecos = ({ conversacion, ordenes, resumenes }: Ajustes): Record<string, string> => ({
  modelo: nombreModelo(conversacion.modelo),
  esfuerzo: nombreEsfuerzo(conversacion.esfuerzo),
  esfuerzoDificil: nombreEsfuerzo(conversacion.esfuerzoDificil),
  forzar: ordenes.forzar,
  ahorrar: ordenes.ahorrar,
  carpeta: resumenes.carpeta,
})

export function linea(v: Visto, { textos }: Ajustes): string {
  const motivo = v.motivo && { forzado: textos.motivoForzado, 'a mano': textos.motivoAMano }[v.motivo]
  const partes = [v.modo === 'estirado' ? textos.activado : `${textos.enPausa}${motivo ? `: ${motivo}` : ''}`]
  if (v.modelo !== undefined) partes.push(nombreModelo(v.modelo))
  if (v.modelo !== undefined && v.esfuerzo !== undefined) partes.push(`esfuerzo ${nombreEsfuerzo(v.esfuerzo)}`)
  if (v.agentes?.length) partes.push(`${v.agentes.length > 1 ? 'agentes' : 'agente'}: ${v.agentes.join(', ')}`)
  return partes.join(' · ')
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
