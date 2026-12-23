// Qué pide un mensaje: una orden («forzar», «ahorrar») o más esfuerzo.
import type { Ajustes } from '../ajustes/tipos'
import { escapa, llano } from './texto'

const DELICADO = /\bmigra(r|rlo|rla|cion|ciones|mos|ndo)?\b|\b(servidor|servidores|entorno|sistema|datos) (de|en) produccion\b|\ben produccion\b|\bdatos (personales|de (clientes|empleados|pacientes|usuarios))\b|\b(pagos|cobros|facturacion|contabilidad)\b/
const DIFICIL = new RegExp(
  [
    '\\bno (me |te |nos |se |le |les )?(ha |han |esta |estan )?(funcion(a|an|ado|ando)|sirve|arranc(a|ado)|carg(a|ado)|conect(a|ado))\\b',
    '\\b(sigue|siguen|continua)\\b.{0,25}\\b(sin|igual|mal|fallando|dando|saliendo|apareciendo|pasando)\\b',
    '\\b(a fondo|en profundidad|exhaustiv[oa]s?|(piensa|analiza|revisa)(lo)? bien)\\b',
    '\\b(arquitectura|refactori[sz]\\w*|audita\\w*|auditoria|vulnerabilidad(es)?|optimi[sz]\\w*|depura\\w*|rendimiento)\\b',
  ].join('|'),
)
const PEGADO = /<pasted_content[\s\S]*?(<\/pasted_content[^>]*>|$)/g

export type Lectura = { orden?: 'forzar' | 'ahorrar'; delicado: boolean; dificil: boolean }

/** Una orden cuenta en una línea aparte o seguida de puntuación: «forzar el cierre de sesión» es trabajo normal. */
const orden = (palabra: string) => new RegExp(`(^|\\n)\\s*[«"'(]?${escapa(llano(palabra.trim()))}[»"')]?\\s*([:,.;!]|\\n|$)`)

function propias(palabras: string[]): RegExp | undefined {
  const partes = palabras.map(p => {
    const limpia = llano(p.trim())
    return limpia.endsWith('*') ? `${escapa(limpia.slice(0, -1))}\\w*` : escapa(limpia)
  })
  return partes.length ? new RegExp(`(?<!\\w)(${partes.join('|')})(?!\\w)`) : undefined
}

export function leeMensaje(texto: string, { ordenes, palabras }: Pick<Ajustes, 'ordenes' | 'palabras'>): Lectura {
  // Lo pegado desde otro sitio no lo está pidiendo la persona.
  const propio = llano(texto).replace(PEGADO, ' ')
  const coincide = (serie: RegExp, extra: string[]) => (palabras.usarLasDeSerie && serie.test(propio)) || (propias(extra)?.test(propio) ?? false)
  const delicado = coincide(DELICADO, palabras.delicado)
  const pedida = orden(ordenes.forzar).test(propio) ? 'forzar' : orden(ordenes.ahorrar).test(propio) ? 'ahorrar' : undefined
  return { ...(pedida && { orden: pedida }), delicado, dificil: delicado || coincide(DIFICIL, palabras.dificil) }
}
