// Qué hay en un mensaje: una orden y las señales de cuánto pide. Las palabras de serie reconocen siempre los dos idiomas.
import type { Ajustes } from '../ajustes/tipos'
import { escapa, llano } from './texto'

const une = (...partes: string[]) => new RegExp(partes.join('|'))

const DELICADO = une(
  '\\bmigra(r|rlo|rla|cion|ciones|mos|ndo)?\\b',
  '\\bmigrat(e|es|ed|ing|ion|ions)\\b',
  '\\b(servidor|servidores|entorno|sistema|datos) (de|en) produccion\\b',
  '\\bproduction (server|servers|environment|system|data|database)\\b',
  '\\bdatos (personales|de (clientes|empleados|pacientes|usuarios))\\b',
  '\\b(personal|customer|client|employee|patient|user) data\\b',
  '\\b(pagos|cobros|facturacion|contabilidad|nominas?|salarios?|payments|billing|invoicing|accounting|payroll|salar(y|ies))\\b',
  // Borrados que no se deshacen y secretos. «Borra la línea 3» no lo es.
  '\\b(borr|elimin|vaci)(a|ar|ad|en|emos)(me|lo|la)? ((todo|toda|todos|todas) )?((el|la|los|las|mi|mis) )?(bases? de datos|tablas?|datos|servidor|disco|repositorio|repo|copias? de seguridad|backups?)\\b',
  '\\b(delete|drop|wipe|erase|truncate) ((all|the|my|our|of) )*(databases?|tables?|data|server|disk|repository|repo|backups?)\\b',
  '\\brm -rf\\b',
  '\\b(contrasenas?|credenciales|claves? (privadas?|secretas?)|passwords?|credentials|(api|secret|private) keys?)\\b',
)
// «En producción» a secas también es de una fábrica: ahí no cuenta.
const EN_PRODUCCION = /\b(en|a) produccion\b|\b(in|to) production\b/
const FABRICA = /\b(fabrica|fabricacion|piezas|unidades|planta|taller|factory|manufactur\w*|units|parts)\b/

const FALLA = une(
  '\\bno (me |te |nos |se |le |les )?(ha |han |esta |estan )?(funciona(n|do)?|sirve|arranca(do)?|carga(do)?|conecta(do)?)\\b',
  '\\b(sigue|siguen|continua)\\b.{0,25}\\b(sin|igual|mal|fallando|dando|saliendo|apareciendo|pasando)\\b',
  '\\b(vuelve a fallar|otra vez el mismo (error|fallo))\\b',
  "\\b(not|doesn'?t|does not|isn'?t|won'?t) (work(s|ing)?|start(s|ing)?|load(s|ing)?|connect(s|ing)?)\\b",
  '\\bstill\\b.{0,25}\\b(not|broken|wrong|failing|fails|the same|erroring|happening|crashing)\\b',
  '\\b(is|keeps) (failing|crashing)\\b',
)
const A_FONDO = une(
  '\\b(a fondo|en profundidad|exhaustiv[oa]s?|(piensa|analiza|revisa)(lo|la)? (muy )?bien)\\b',
  '\\b(thorough(ly)?|in[- ]depth|think (hard|carefully)|(review|analy[sz]e|check) (it |this )?carefully)\\b',
)
const TECNICA = /\b(arquitectura|architecture|refactor\w*|audit\w*|seguridad|security|vulnerabilidad(es)?|vulnerabilit(y|ies)|optimi[sz]\w*|depura\w*|debug\w*|rendimiento|performance)\b/

// Un encargo grande: actuar sobre un proyecto entero, o muchos frentes a la vez.
const TODO = une(
  '\\b(todo|toda) (el |la |mi |nuestro |nuestra |este |esta )?(proyecto|repo|repositorio|codigo|aplicacion|app|sistema)\\b',
  '\\b(proyecto|repo|repositorio|codigo|aplicacion|app|sistema) (entero|entera|completo|completa)\\b',
  '\\b(whole|entire) (project|repo|repository|codebase|app|application|system)\\b',
  '\\b(todos los|all( the| of the)?) (archivos|ficheros|modulos|files|modules)\\b',
)
const ACTUAR = /\b(audit\w*|migra\w*|refactor\w*|revisa\w*|reescrib\w*|traduc\w*|actualiza\w*|convierte\w*|review|rewrite|translate|update|port|convert)\b/
const PUNTO_DE_LISTA = /^\s*([-*•]|\d+[.)])\s+\S/gm
const MUCHOS_FRENTES = 6

// Lo pegado no lo está pidiendo la persona: bloques de código, pegados de la app, líneas de registro y bloques largos.
const PEGADO = /<pasted_content[\s\S]*?(<\/pasted_content[^>]*>|$)|```[\s\S]*?(```|$)|`[^`\n]*`/g
const REGISTRO = /^\s*(\[?\d{4}-\d\d-\d\d|\d\d:\d\d:\d\d|at .+:\d+|file "|traceback|\[?(error|warn|warning|info|debug|fatal)\b\]?:?|[>$|] |\S*(error|exception):).*$/gm
const LARGO = /(^(?![ \t]*([-*•]|\d+[.)])\s)[ \t]*\S.*\n){12,}/gm

// «No hace falta que lo pienses mucho» no pide pensar.
const NEGADO = /\b(no (hace falta|necesito|necesitas|es necesario|hay que|quiero)( que)?|sin necesidad de|sin|no (lo |la |te )?(?=piens|analic|revis)|don'?t|do not|no need to)\b[^.,;:!?\n]{0,15}?\b(piens\w*|pensar\w*|analiz\w*|analic\w*|analisis|revis\w*|a fondo|think\w*|overthink\w*|analy[sz]\w*|thorough\w*|deep\w*|refactor\w*|optimi\w*|audit\w*)[^.,;:!?\n]*/g

const CORTESIA = new Set('hola buenas buenos dias tardes noches que tal gracias muchas perfecto genial estupendo guay adios hasta luego manana hi hello hey good morning afternoon evening thanks thank you so much very great perfect nice cool awesome bye'.split(' '))
const SEGUIR = new Set('si vale ok okay dale sigue seguimos continua hazlo adelante venga claro eso yes yep yeah go on ahead continue do it sure proceed por favor please ya listo hecho done ready'.split(' '))
// Agradecer algo concreto («gracias por el análisis a fondo») no es pedirlo otra vez.
const AGRADECE = /^((muchas )?gracias por|(thanks|thank you)( (so|very) much)? for)\b[^.,;:!?\n]*[.!\s]*$/
const Y_ADEMAS = /\b(y|pero|ahora|and|but|now)\b/
const PREGUNTA_MINIMA = /^\W*(que (hora|dia) es|what (time|day) is it|cuanto es [\d\s+*/x.-]+|what is [\d\s+*/x.-]+)\W*$/

export type Orden = 'forzar' | 'ahorrar' | 'maximo'

export type Lectura = {
  orden?: 'forzar' | 'ahorrar'
  /** Ha pedido el esfuerzo máximo para este encargo. */
  maximo: boolean
  tipo: 'continua' | 'ligero' | 'tarea'
  delicado: boolean
  falla: boolean
  grande: boolean
  /** Cuántas señales fuertes distintas trae. */
  senales: number
}

/** Una orden cuenta en una línea aparte o seguida de puntuación: «forzar el cierre de sesión» es trabajo normal. */
const orden = (palabra: string) => new RegExp(`(^|\\n)\\s*[«"'(]?${escapa(llano(palabra.trim()))}[»"')]?\\s*([:,.;!]|\\n|$)`)

function propias(palabras: string[]): RegExp | undefined {
  const partes = palabras.map(p => {
    const limpia = llano(p.trim())
    return limpia.endsWith('*') ? `${escapa(limpia.slice(0, -1))}\\w*` : escapa(limpia)
  })
  return partes.length ? new RegExp(`(?<!\\w)(${partes.join('|')})(?!\\w)`) : undefined
}

function tipo(texto: string): Lectura['tipo'] {
  // «ya está» y «ya ta» cuentan enteros: «está» sola no es seguir.
  const palabras = texto.replace(/\ba lot\b/g, ' ').replace(/\bya (esta|ta)\b/g, 'ya').match(/[a-z']+/g) ?? []
  const solo = palabras.length > 0 && palabras.length <= 8 && !/\d/.test(texto) && palabras.every(p => CORTESIA.has(p) || SEGUIR.has(p))
  if (solo) return palabras.some(p => CORTESIA.has(p)) ? 'ligero' : 'continua'
  const agradece = texto.length <= 80 && AGRADECE.test(texto.trim()) && !Y_ADEMAS.test(texto)
  return agradece || PREGUNTA_MINIMA.test(texto) ? 'ligero' : 'tarea'
}

export function leeMensaje(texto: string, { ordenes, palabras }: Pick<Ajustes, 'ordenes' | 'palabras'>): Lectura {
  const propio = llano(texto).replace(/’/g, "'").replace(PEGADO, ' ').replace(REGISTRO, ' ').replace(LARGO, ' ')
  const pide = propio.replace(NEGADO, ' ')
  const serie = (patron: RegExp) => palabras.usarLasDeSerie && patron.test(pide)
  const extra = (lista: string[]) => propias(lista)?.test(pide) ?? false
  const comoEs = tipo(propio)

  const delicado = serie(DELICADO) || (serie(EN_PRODUCCION) && !FABRICA.test(pide)) || extra(palabras.delicado)
  const falla = serie(FALLA)
  const grande = (serie(TODO) && ACTUAR.test(pide)) || (pide.match(PUNTO_DE_LISTA)?.length ?? 0) >= MUCHOS_FRENTES
  // En un agradecimiento las palabras técnicas hablan de lo ya hecho.
  const senales = comoEs === 'ligero' ? 0 : [falla, serie(A_FONDO), serie(TECNICA), grande, delicado, extra(palabras.dificil)].filter(Boolean).length
  const pedida = orden(ordenes.forzar).test(propio) ? 'forzar' : orden(ordenes.ahorrar).test(propio) ? 'ahorrar' : undefined
  return { ...(pedida && { orden: pedida }), maximo: orden(ordenes.maximo).test(propio), tipo: comoEs, delicado, falla, grande, senales }
}
