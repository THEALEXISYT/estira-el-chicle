import { en } from './en'
import { es, type Mensajes } from './es'

export type Lengua = 'es' | 'en'
export type { Mensajes }

export const IDIOMAS: Record<Lengua, Mensajes> = { es, en }

/** La primera pista que se entienda («spanish», «en_US.UTF-8»); si ninguna, español. */
export function detectaLengua(...pistas: unknown[]): Lengua {
  for (const pista of pistas) {
    const t = typeof pista === 'string' ? pista.trim().toLowerCase() : ''
    if (/^(es([-_.]|$)|spanish|español|castellano)/.test(t)) return 'es'
    if (/^(en([-_.]|$)|english|inglés)/.test(t)) return 'en'
  }
  return 'es'
}
