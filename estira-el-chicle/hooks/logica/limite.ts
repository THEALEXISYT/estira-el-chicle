// Cómo va el límite del plan. Funciones puras.
import type { Contestado, Modo } from '../../types'
import type { Limite } from '../ajustes/tipos'

/** Una ventana tal como la da `$.session.usage()`. */
export type Uso = { kind: string; percentUsed: number; resetsAt?: string }
export type Ventana = { kind: 'five_hour' | 'seven_day'; porciento: number; hasta?: number; queda?: number; justo: boolean; noLlega: boolean; sobrado: boolean }

const DURA = { five_hour: 5 * 3_600_000, seven_day: 7 * 24 * 3_600_000 }

/** Las ventanas conocidas que aún no se han renovado. */
export function ventanas(usos: Uso[], ahora: number, u: Limite): Ventana[] {
  return usos.flatMap(({ kind, percentUsed, resetsAt }) => {
    if (kind !== 'five_hour' && kind !== 'seven_day') return []
    const hasta = resetsAt === undefined ? undefined : Date.parse(resetsAt) || undefined
    if (hasta !== undefined && hasta <= ahora) return []
    // Parte de la ventana ya transcurrida, de 0 a 1.
    const pasado = hasta === undefined ? 0 : Math.max(0, 1 - (hasta - ahora) / DURA[kind])
    const alFinal = pasado >= u.tiempoDesde / 100 ? percentUsed / pasado : undefined
    const noLlega = percentUsed >= u.ritmoDesde && alFinal !== undefined && alFinal > 100
    const justo = percentUsed >= u.justo || noLlega
    const sobrado = !justo && alFinal !== undefined && alFinal < u.sobrado
    return [{ kind, porciento: percentUsed, ...(hasta !== undefined && { hasta, queda: hasta - ahora }), justo, noLlega, sobrado }]
  })
}

/** El modo elegido en un aviso que aún vale; manda el último. */
export function modoTemporal(contestado: Contestado, ahora: number): Modo | undefined {
  return Object.values(contestado)
    .filter(c => c.modo !== undefined && c.hasta > ahora)
    .sort((a, b) => b.cuando - a.cuando)[0]?.modo
}

/** La ventana por la que toca preguntar. */
export const porPreguntar = (lista: Ventana[], contestado: Contestado, ahora: number) =>
  lista.find(v => v.justo && !((contestado[v.kind]?.hasta ?? 0) > ahora))

export const contesta = (contestado: Contestado, v: Ventana, modo: Modo | undefined, ahora: number): Contestado => ({
  ...contestado,
  // «Seguir así» no quita el modo que ya se hubiera elegido.
  [v.kind]: { ...(modo && { modo }), hasta: v.hasta ?? ahora + DURA[v.kind], cuando: ahora },
})

/** Al elegir con /chicle ahorro manda el archivo: se olvidan los modos, no que ya se preguntó. */
export const sinModos = (contestado: Contestado): Contestado => Object.fromEntries(Object.entries(contestado).map(([k, { modo: _, ...resto }]) => [k, resto]))

/** «3 d 4 h», «1 h 20 min», «5 min». */
export function duracion(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000))
  const h = Math.floor(min / 60)
  if (h >= 24) return `${Math.floor(h / 24)} d${h % 24 ? ` ${h % 24} h` : ''}`
  if (h) return `${h} h${min % 60 ? ` ${min % 60} min` : ''}`
  return `${min} min`
}
