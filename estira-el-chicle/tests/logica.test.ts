import { describe, expect, test } from 'claude-code/testing'
import { porDefecto } from '../hooks/ajustes/porDefecto'
import { leeAjustes } from '../hooks/ajustes/validar'
import { detectaLengua } from '../hooks/idiomas'
import { entiende, escribe, estado } from '../hooks/logica/chicle'
import { decideGrado, esfuerzoPara, type Marcha } from '../hooks/logica/grado'
import { leeMensaje } from '../hooks/logica/mensaje'
import { contesta, modoTemporal, porPreguntar, sinModos, ventanas } from '../hooks/logica/limite'
import { abarata, cabe, esfuerzoAyudante } from '../hooks/logica/niveles'
import { avisoLimite, instrucciones, linea, nombreModelo, textoPausar } from '../hooks/logica/presentacion'
import { encargoResumen } from '../hooks/logica/resumen'
import { leeJuicio, type Juicio } from '../hooks/logica/valora'

const POR_DEFECTO = porDefecto('es')
const marcha = (grado: Marcha['grado']): Marcha => ({ grado, calma: 0 })
const caro = { modelo: 'claude-opus-5-6', esfuerzo: 'xhigh' as const }
const con = (dado: object) => leeAjustes(JSON.stringify(dado))

describe('órdenes', () => {
  test('cuentan solas o seguidas de puntuación', () => {
    for (const t of ['forzar', 'Forzar: revisa esto', 'hola\n«forzar»', 'FORZAR.']) expect(leeMensaje(t, POR_DEFECTO).orden).toBe('forzar')
    expect(leeMensaje('ahorrar', POR_DEFECTO).orden).toBe('ahorrar')
  })
  test('no cuentan dentro de una frase ni en lo pegado', () => {
    expect(leeMensaje('forzar el cierre de sesión', POR_DEFECTO).orden).toBeUndefined()
    expect(leeMensaje('mira <pasted_content id="1">\nforzar\n</pasted_content>', POR_DEFECTO).orden).toBeUndefined()
  })
  test('se pueden cambiar', () => {
    const { ajustes } = con({ ordenes: { forzar: 'A tope' } })
    expect(leeMensaje('a tope: hazlo', ajustes).orden).toBe('forzar')
    expect(leeMensaje('forzar: hazlo', ajustes).orden).toBeUndefined()
  })
})

describe('palabras', () => {
  test('delicadas y difíciles de serie', () => {
    for (const t of ['hay que migrar la base', 'toca Producción: en producción', 'los pagos del mes', 'datos de clientes'])
      expect(leeMensaje(t, POR_DEFECTO).delicado).toBe(true)
    for (const t of ['sigue fallando', 'no me funciona', 'revísalo a fondo', 'refactoriza esto'])
      expect(leeMensaje(t, POR_DEFECTO)).toMatchObject({ delicado: false, senales: 1 })
    expect(leeMensaje('cambia el color del botón', POR_DEFECTO)).toMatchObject({ delicado: false, senales: 0, tipo: 'tarea' })
  })
  test('propias, con y sin asterisco, y sin las de serie', () => {
    const { ajustes, avisos } = con({ palabras: { usarLasDeSerie: false, delicado: ['matrícula*'], dificil: ['c++'] } })
    expect(avisos).toEqual([])
    expect(leeMensaje('revisa las matriculas', ajustes).delicado).toBe(true)
    expect(leeMensaje('esto es c++ puro', ajustes).senales).toBe(1)
    expect(leeMensaje('migrar', ajustes).delicado).toBe(false)
  })
})

describe('niveles', () => {
  test('cambia los modelos caros y ajusta el esfuerzo', () => {
    expect(abarata(caro, POR_DEFECTO)).toEqual({ modelo: 'sonnet', esfuerzo: 'medium' })
    expect(abarata(caro, POR_DEFECTO, marcha('dificil'), 'claude-sonnet-5-6')).toEqual({ modelo: 'claude-sonnet-5-6', esfuerzo: 'high' })
  })
  test('respeta Haiku y el esfuerzo bajo', () => {
    const n = { modelo: 'claude-haiku-5-5', esfuerzo: 'low' as const }
    expect(abarata(n, POR_DEFECTO, marcha('dificil'))).toEqual(n)
  })
  test('cada función se apaga por separado', () => {
    expect(abarata(caro, con({ funciones: { cambiarModelo: false } }).ajustes)).toEqual({ modelo: caro.modelo, esfuerzo: 'medium' })
    expect(abarata(caro, con({ funciones: { ajustarEsfuerzo: false } }).ajustes)).toEqual({ modelo: 'sonnet', esfuerzo: 'xhigh' })
  })
  test('el modelo y los caros se eligen', () => {
    const { ajustes } = con({ conversacion: { modelo: 'opus' }, modelosCaros: ['fable', 'opus'] })
    expect(abarata(caro, ajustes).modelo).toBe(caro.modelo)
    expect(abarata({ modelo: 'claude-fable-5' }, ajustes).modelo).toBe('opus')
  })
  test('un cambio a medias cabe', () => {
    expect(cabe({ modelo: 'claude-sonnet-5-6', esfuerzo: 'high' }, [{ modelo: 'sonnet', esfuerzo: 'medium' }, { modelo: 'x', esfuerzo: 'high' }])).toBe(true)
  })
})

describe('textos e instrucciones', () => {
  test('nombres, línea y botón', () => {
    expect(nombreModelo('claude-sonnet-5-6')).toBe('Sonnet 5.6')
    expect(linea({ modo: 'estirado', modelo: 'sonnet', esfuerzo: 'medium', agentes: ['scout con Haiku'] }, POR_DEFECTO)).toBe(
      'Ahorro activado · Sonnet · esfuerzo medio · agente: scout con Haiku',
    )
    expect(linea({ modo: 'elegido', motivo: 'a mano' }, POR_DEFECTO)).toBe('Ahorro en pausa: modelo elegido a mano')
    expect(textoPausar('claude-opus-5-6', 'sonnet', POR_DEFECTO)).toBe('Volver a Opus 5.6')
  })
  test('las reglas salen de los ajustes y «cuidado» va al final', () => {
    const { ajustes } = con({ ayudantes: { scout: { modelo: 'sonnet' }, arquitecto: false }, reglas: { mia: 'Usa {modelo}.', gasto: false } })
    const texto = instrucciones(ajustes, 'estira-el-chicle')
    expect(texto).toContain('`estira-el-chicle:scout` (Sonnet)')
    expect(texto).not.toContain('arquitecto')
    expect(texto).not.toContain('Menos gasto en cada paso')
    expect(texto.indexOf('Usa Sonnet.') < texto.indexOf('Donde no se ahorra')).toBe(true)
    expect(texto).not.toContain('{')
  })
  test('sin ayudantes no hay sección de reparto', () => {
    expect(instrucciones(con({ funciones: { ayudantes: false } }).ajustes, 'p')).not.toContain('Reparto del trabajo')
  })
})

describe('ajustes inválidos', () => {
  test('sin archivo, los de serie y sin avisos', () => {
    expect(leeAjustes(undefined)).toEqual({ ajustes: POR_DEFECTO, avisos: [] })
  })
  test('JSON roto', () => {
    const r = leeAjustes('{ "conversacion": ')
    expect(r.ajustes).toEqual(POR_DEFECTO)
    expect(r.avisos[0]).toContain('JSON')
  })
  test('cada error avisa y lo demás vale', () => {
    const { ajustes, avisos } = con({
      conversacion: { modelo: 'haiku', esfuerzo: 'muchisimo' },
      funciones: { boton: 'no' },
      ordenes: { forzar: 'ahorrar' },
      modelosCaros: 'opus',
      ayudantes: { nuevo: { modelo: 'haiku' }, scout: 3, 'mal nombre': {} },
      resumenes: { resumirAl: 5 },
      inventado: 1,
      reglas: [],
      textos: null,
    })
    expect(ajustes.conversacion).toEqual({ modelo: 'haiku' })
    expect(ajustes.esfuerzo).toEqual(POR_DEFECTO.esfuerzo)
    expect(ajustes.funciones.boton).toBe(true)
    expect(ajustes.ordenes).toEqual(POR_DEFECTO.ordenes)
    expect(ajustes.ayudantes).toEqual(POR_DEFECTO.ayudantes)
    expect(ajustes.resumenes).toEqual(POR_DEFECTO.resumenes)
    expect(avisos.length).toBe(11)
  })
  test('algo que no es un bloque', () => {
    for (const t of ['[]', '3', 'null']) expect(leeAjustes(t).ajustes).toEqual(POR_DEFECTO)
  })
})

describe('resumen', () => {
  const origen = { id: 'abc-123', titulo: 'Tienda de ejemplo', carpeta: '/proyectos/tienda', fecha: '2026-12-23', historial: '/h/abc-123.jsonl' }
  test('dice de dónde viene y trae el bloque para copiar', () => {
    const t = encargoResumen(origen, POR_DEFECTO)
    for (const dato of ['«Tienda de ejemplo» (identificador abc-123)', '/proyectos/tienda', '2026-12-23', '/h/abc-123.jsonl', '~/resumenes-claude/<tema>.md'])
      expect(t).toContain(dato)
    expect(t).toContain('```\nLee el resumen en <ruta completa del resumen>')
    expect(t).toContain('no lo leas entero')
    expect(t.endsWith('```')).toBe(true)
  })
  test('omite lo que no se sabe', () => {
    const t = encargoResumen({ id: 'abc' }, POR_DEFECTO)
    expect(t).not.toContain('Historial completo')
    expect(t).not.toContain('Carpeta del proyecto')
    expect(t).not.toContain('{')
  })
  test('las dos plantillas se pueden cambiar', () => {
    const { ajustes } = con({ textos: { pedirResumen: 'Resume.\n{promptContinuar}', promptContinuar: 'Sigue:\n{origen}' } })
    expect(encargoResumen({ id: 'abc' }, ajustes)).toBe('Resume.\nSigue:\n- Conversación de origen: (identificador abc)')
  })
})

// Grado esperado en el primer mensaje de una conversación.
const TABLA: [string, Marcha['grado']][] = [
  ['hola', 'ligero'],
  ['buenos días', 'ligero'],
  ['¡muchas gracias!', 'ligero'],
  ['perfecto, gracias', 'ligero'],
  ['gracias por el análisis a fondo', 'ligero'],
  ['¿qué hora es?', 'ligero'],
  ['cuánto es 12 * 7', 'ligero'],
  ['hello', 'ligero'],
  ['thanks a lot, great', 'ligero'],
  ['thanks for the thorough review', 'ligero'],
  ['what time is it?', 'ligero'],
  ['sí', 'normal'],
  ['cambia el color del botón a azul', 'normal'],
  ['añade un campo de teléfono al formulario', 'normal'],
  ['no hace falta que lo pienses mucho, cambia el título', 'normal'],
  ['no lo analices a fondo, solo dime dónde está', 'normal'],
  ['apunta las piezas que hay en producción en la fábrica', 'normal'],
  ['mira este log:\n2026-12-23 10:00:00 ERROR no funciona la conexión\n2026-12-23 10:00:01 WARN sigue fallando\n¿qué hora marca la primera línea?', 'normal'],
  ['resume esto\n```\narquitectura refactor auditoría pagos\n```', 'normal'],
  ['gracias, ahora cambia el pie de página', 'normal'],
  ['add a phone field to the form', 'normal'],
  ["don't overthink it, rename the file", 'normal'],
  ['record the units in production at the factory', 'normal'],
  ['why does the log say this?\n> error: not working\n> still failing', 'normal'],
  ['el inicio de sesión no funciona', 'dificil'],
  ['sigue fallando igual', 'dificil'],
  ['revísalo a fondo', 'dificil'],
  ['refactoriza esta función', 'dificil'],
  ['hay que migrar la base de datos', 'dificil'],
  ['cambia algo en el servidor de producción', 'dificil'],
  ['exporta los datos de clientes', 'dificil'],
  ['hola, mira los pagos', 'dificil'],
  ['gracias, ¿puedes borrar los datos personales?', 'dificil'],
  ['the login is not working', 'dificil'],
  ['it still fails', 'dificil'],
  ['think carefully about this', 'dificil'],
  ['deploy this to the production server', 'dificil'],
  ['update the billing page', 'dificil'],
  ['audita todo el proyecto', 'muyDificil'],
  ['migra los pagos en producción y revísalo a fondo', 'muyDificil'],
  ['la migración de datos de clientes no funciona', 'muyDificil'],
  ['audit the whole codebase', 'muyDificil'],
  ['the payment migration still fails, debug it', 'muyDificil'],
]

/** La marcha tras cada mensaje de una conversación. */
function conversa(mensajes: string[], ajustes = POR_DEFECTO) {
  let previo: Marcha | undefined
  return mensajes.map(m => (previo = decideGrado(m, previo, ajustes).marcha).grado)
}

describe('grado de cada mensaje', () => {
  test(`tabla de ${TABLA.length} mensajes`, () => {
    expect(TABLA.length).toBeGreaterThanOrEqual(40)
    const fallos = TABLA.map(([t, g]) => [t, g, decideGrado(t, undefined, POR_DEFECTO).marcha.grado]).filter(([, g, sale]) => g !== sale)
    expect(fallos).toEqual([])
  })
  test('sube en el acto y baja un escalón tras dos mensajes tranquilos', () => {
    expect(conversa(['cambia el título', 'no funciona', 'vale', 'cambia el pie', 'sí', 'pon un borde', 'gracias', 'adiós'])).toEqual([
      'normal', 'dificil', 'dificil', 'dificil', 'dificil', 'normal', 'normal', 'ligero',
    ])
  })
  test('alternar mensajes no hace ir saltando', () => {
    expect(conversa(['no funciona', 'gracias', 'sigue fallando', 'gracias', 'revísalo a fondo', 'ok'])).toEqual(['dificil', 'dificil', 'muyDificil', 'muyDificil', 'dificil', 'dificil'])
    expect(conversa(['cambia a', 'hola', 'cambia b', 'hola', 'cambia c'])).toEqual(['normal', 'normal', 'normal', 'normal', 'normal'])
  })
  test('lo delicado deja un suelo mientras se trabaja en ello', () => {
    expect(conversa(['los pagos', 'gracias', 'sigue', 'gracias'])).toEqual(['dificil', 'dificil', 'dificil', 'dificil'])
  })
  test('y se suelta tras tres encargos sin mencionarlo', () => {
    expect(conversa(['los pagos', 'cambia el título', 'cambia el color', 'cambia el pie', 'cambia el logo'])).toEqual(['dificil', 'dificil', 'dificil', 'dificil', 'normal'])
    expect(conversa(['los pagos', 'cambia el título', 'cambia el color', 'revisa los pagos', 'cambia el pie', 'cambia el logo'])).toEqual(Array(6).fill('dificil'))
  })
  test('las continuaciones mantienen el grado en los dos idiomas', () => {
    expect(conversa(['audit the whole codebase', 'yes', 'go on', 'dale', 'sigue', 'hazlo', 'ok do it'])).toEqual(Array(7).fill('muyDificil'))
  })
  test('la escala entera: medio, alto, extra y máximo según lo que pida', () => {
    const ajustes = con({ max: true }).ajustes
    let marcha: ReturnType<typeof decideGrado>['marcha'] | undefined
    const pasos = ['cambia el título', 'no funciona', 'sigue sin funcionar', 'todavía no funciona'].map(t => {
      marcha = decideGrado(t, marcha, ajustes).marcha
      return esfuerzoPara(marcha, 'sonnet', ajustes)
    })
    expect(pasos).toEqual(['medium', 'high', 'xhigh', 'max'])
  })

  test('«max» solo si la persona lo quiere', () => {
    const esfuerzo = (t: string, a = POR_DEFECTO) => esfuerzoPara(decideGrado(t, undefined, a).marcha, 'opus', a)
    expect(TABLA.map(([t]) => esfuerzo(t))).not.toContain('max')
    expect(esfuerzo('audita todo el proyecto', con({ max: true }).ajustes)).toBe('max')
    expect(esfuerzo('cambia el título', con({ max: true }).ajustes)).toBe('medium')
    expect(esfuerzo('esfuerzo máximo: revisa esto')).toBe('max')
    expect(esfuerzo('max effort\nreview this', con({ idioma: 'en' }).ajustes)).toBe('max')
    expect(esfuerzo('Max, cambia el título')).toBe('medium')
    const pedido = decideGrado('esfuerzo máximo: revisa', undefined, POR_DEFECTO).marcha
    expect(esfuerzoPara(decideGrado('sigue', pedido, POR_DEFECTO).marcha, 'opus', POR_DEFECTO)).toBe('max')
    expect(esfuerzoPara(decideGrado('cambia el título', pedido, POR_DEFECTO).marcha, 'opus', POR_DEFECTO)).not.toBe('max')
  })
  test('ultracode se avisa una vez por encargo y se puede apagar', () => {
    const uno = decideGrado('audita todo el proyecto', undefined, POR_DEFECTO)
    expect(uno.avisaUltracode).toBe(true)
    expect(decideGrado('sigue', uno.marcha, POR_DEFECTO).avisaUltracode).toBe(false)
    expect(decideGrado('y migra también todo el repositorio', uno.marcha, POR_DEFECTO).avisaUltracode).toBe(false)
    for (const t of ['migrate the entire codebase', 'haz:\n- a\n- b\n- c\n- d\n- e\n- f']) expect(decideGrado(t, undefined, POR_DEFECTO).avisaUltracode).toBe(true)
    for (const t of ['cambia todo el texto del botón', 'qué es todo el proyecto', 'ultracode: audita todo el proyecto']) expect(decideGrado(t, undefined, POR_DEFECTO).avisaUltracode).toBe(false)
    expect(decideGrado('audita todo el proyecto', undefined, con({ funciones: { avisoUltracode: false } }).ajustes).avisaUltracode).toBe(false)
  })
})

describe('esfuerzo por modelo', () => {
  test('cada modelo usa su fila', () => {
    const { ajustes, avisos } = con({ esfuerzo: { sonnet: { normal: 'low', dificil: 'medium' }, haiku: { normal: 'high' } } })
    expect(avisos).toEqual([])
    expect(esfuerzoPara(marcha('normal'), 'claude-sonnet-5-6', ajustes)).toBe('low')
    expect(esfuerzoPara(marcha('dificil'), 'claude-sonnet-5-6', ajustes)).toBe('medium')
    expect(esfuerzoPara(marcha('normal'), 'claude-haiku-5-5', ajustes)).toBe('high')
    expect(abarata(caro, ajustes).esfuerzo).toBe('low')
    expect(abarata({ modelo: 'claude-haiku-5-5', esfuerzo: 'medium' }, ajustes).esfuerzo).toBe('high')
  })
  test('las claves de la 2.0 siguen valiendo para todos', () => {
    const { ajustes, avisos } = con({ conversacion: { esfuerzo: 'low', esfuerzoDificil: 'xhigh' } })
    expect(avisos).toEqual([])
    expect(ajustes.esfuerzo.haiku).toEqual({ ligero: 'low', normal: 'low', dificil: 'xhigh', muyDificil: 'xhigh' })
    expect(ajustes.max).toBe(false)
    expect(con({ conversacion: { esfuerzoDificil: 'max' } }).ajustes.max).toBe(true)
  })
})

describe('/chicle', () => {
  const tras = (args: string, contenido?: string, ajustes = POR_DEFECTO) => {
    const orden = entiende(args, ajustes)
    if (orden.tipo !== 'cambia') throw new Error(orden.tipo === 'error' ? orden.texto : 'estado')
    const r = escribe(contenido, orden.cambios)
    if (!('contenido' in r)) throw new Error(JSON.stringify(r))
    return JSON.parse(r.contenido)
  }
  test('cambia solo lo pedido y conserva lo ajeno', () => {
    const antes = JSON.stringify({ ajeno: 1, textos: { activado: 'x' }, conversacion: { modelo: 'opus' } })
    expect(tras('modelo haiku', antes)).toEqual({ ajeno: 1, textos: { activado: 'x' }, conversacion: { modelo: 'haiku' } })
    expect(tras('effort opus medium high', antes).esfuerzo).toEqual({ opus: { normal: 'medium', dificil: 'high' } })
    for (const [args, clave] of [['ligero low', 'ligero'], ['muy-difícil high', 'muyDificil'], ['very-hard high', 'muyDificil'], ['light low', 'ligero']] as const)
      expect(Object.keys(tras(`esfuerzo sonnet ${args}`).esfuerzo.sonnet)).toEqual([clave])
    expect(tras('feature Boton off')).toEqual({ funciones: { boton: false } })
    expect(tras('language en')).toEqual({ idioma: 'en' })
    expect(tras('max on')).toEqual({ max: true })
  })
  test('ayudantes: quitar, poner y cambiar', () => {
    const quitado = tras('ayudante scout off')
    expect(quitado).toEqual({ ayudantes: { scout: { activo: false } } })
    expect(con(quitado).ajustes.ayudantes.scout).toBeUndefined()
    expect(tras('agent scout sonnet low', JSON.stringify(quitado))).toEqual({ ayudantes: { scout: { modelo: 'sonnet', esfuerzo: 'low' } } })
    expect(tras('ayudante scout haiku', '{"ayudantes":{"scout":false}}')).toEqual({ ayudantes: { scout: { modelo: 'haiku' } } })
  })
  test('reset conserva lo que no toca el comando', () => {
    const antes = JSON.stringify({ idioma: 'en', max: true, ajeno: 1, textos: { activado: 'x' }, ayudantes: { scout: { activo: false }, mio: { modelo: 'haiku' } } })
    expect(tras('reset', antes)).toEqual({ ajeno: 1, textos: { activado: 'x' }, ayudantes: { mio: { modelo: 'haiku' } } })
  })
  test('valores que no valen', () => {
    for (const args of ['modelo gpt', 'esfuerzo gemini low', 'esfuerzo opus mucho', 'esfuerzo opus max', 'max quizá', 'ayudante nadie off', 'funcion nada on', 'idioma fr', 'bailar', 'toString', '__proto__'])
      expect(entiende(args, POR_DEFECTO).tipo).toBe('error')
    expect(entiende('esfuerzo opus max', con({ max: true }).ajustes).tipo).toBe('cambia')
  })
  test('un archivo roto no se toca', () => {
    expect(escribe('{', [[['max'], true]])).toEqual({ roto: true })
    expect(escribe('{"funciones":3}', [[['funciones', 'boton'], false]])).toEqual({ noBloque: 'funciones' })
  })
  test('sin argumentos enseña el estado y la ayuda', () => {
    expect(entiende('', POR_DEFECTO)).toEqual({ tipo: 'estado' })
    expect(estado(POR_DEFECTO)).toContain('sonnet auto low/medium/high/xhigh')
    expect(estado(porDefecto('en'))).toContain('Effort (light / normal / hard / very hard)')
  })
})

describe('idioma', () => {
  test('se detecta o se elige', () => {
    expect(detectaLengua('spanish', 'en_US.UTF-8')).toBe('es')
    expect(detectaLengua(undefined, undefined, 'en_GB.UTF-8')).toBe('en')
    expect(detectaLengua('japanese', 'C')).toBe('es')
    expect(leeAjustes(undefined, 'en').ajustes.textos.activado).toBe('Savings on')
    expect(leeAjustes('{"idioma":"es"}', 'en').ajustes.textos.activado).toBe('Ahorro activado')
  })
  test('en inglés todo va en inglés y lo personalizado manda', () => {
    const { ajustes } = con({ idioma: 'en', textos: { activado: 'Stretched' } })
    expect(linea({ modo: 'estirado', modelo: 'sonnet', esfuerzo: 'xhigh' }, ajustes)).toBe('Stretched · Sonnet · extra high effort')
    expect(leeMensaje('force: do it', ajustes).orden).toBe('forzar')
    expect(leeMensaje('save', ajustes).orden).toBe('ahorrar')
    expect(instrucciones(ajustes, 'p')).toContain('Splitting the work')
    expect(ajustes.ayudantes.scout!.descripcion).toContain('Searches')
    expect(encargoResumen({ id: 'abc' }, ajustes)).toContain('Source conversation')
    for (const t of [instrucciones(ajustes, 'p'), instrucciones(POR_DEFECTO, 'p')]) expect(t).not.toContain('{')
  })
  test('los dos idiomas tienen las mismas reglas y textos', () => {
    const [es, en] = [porDefecto('es'), porDefecto('en')]
    expect(Object.keys(en.reglas)).toEqual(Object.keys(es.reglas))
    expect(Object.keys(en.textos).sort()).toEqual(Object.keys(es.textos).sort())
  })
})

describe('borrados y secretos', () => {
  test('un borrado serio o un secreto es delicado; borrar una línea, no', () => {
    for (const m of ['borra la base de datos', 'elimina todos los datos', 'drop the table', 'wipe the server', 'cambia la contraseña del admin', 'arregla la nómina', 'update the payroll'])
      expect(leeMensaje(m, POR_DEFECTO).delicado).toBe(true)
    for (const m of ['borra la línea 3', 'elimina el botón', 'delete this comment', 'borra el texto'])
      expect(leeMensaje(m, POR_DEFECTO).delicado).toBe(false)
  })
})

describe('modos de ahorro', () => {
  const de = (ahorro: string, mas: object = {}) => con({ ahorro, ...mas }).ajustes
  const sonnet = { modelo: 'claude-sonnet-5-6', esfuerzo: 'high' as const }
  const delicada: Marcha = { grado: 'dificil', calma: 0, delicado: true }

  test('normal es lo de siempre', () => {
    expect(de('normal')).toEqual(POR_DEFECTO)
  })
  test('máximo: Haiku también desde Sonnet, poco esfuerzo y ayudantes baratos', () => {
    const a = de('maximo')
    expect(abarata(sonnet, a)).toEqual({ modelo: 'haiku', esfuerzo: 'low' })
    expect(abarata(caro, a, marcha('muyDificil'))).toEqual({ modelo: 'haiku', esfuerzo: 'high' })
    expect([a.max, a.funciones.avisoUltracode]).toEqual([false, false])
    expect([a.ayudantes.scout!.modelo, a.ayudantes.builder!.modelo, a.ayudantes.arquitecto!.modelo, a.ayudantes.arquitecto!.minimo]).toEqual(['haiku', 'sonnet', 'sonnet', 'high'])
    expect(a.esfuerzo.haiku.normal).toBe('low')
  })
  test('máximo: lo delicado se queda como en normal, aunque se supiera el nombre de Haiku', () => {
    const a = de('maximo')
    expect(abarata(caro, a, delicada, 'claude-haiku-5-5')).toEqual({ modelo: 'sonnet', esfuerzo: 'high' })
    expect(abarata(sonnet, a, delicada)).toEqual(sonnet)
    expect(abarata(caro, a, marcha('normal'), 'claude-sonnet-5-6').modelo).toBe('haiku')
  })
  test('mínimo: sigue Sonnet con más esfuerzo', () => {
    const a = de('minimo')
    expect(abarata(caro, a)).toEqual({ modelo: 'sonnet', esfuerzo: 'high' })
    expect(abarata(caro, a, marcha('dificil')).esfuerzo).toBe('xhigh')
    expect(abarata(sonnet, a, marcha('ligero'))).toEqual({ modelo: sonnet.modelo, esfuerzo: 'medium' })
  })
  test('lo puesto a mano manda sobre el modo', () => {
    const a = de('maximo', { conversacion: { modelo: 'sonnet' }, esfuerzo: { sonnet: { normal: 'high' } }, ayudantes: { arquitecto: { modelo: 'opus' } } })
    expect(abarata(caro, a)).toEqual({ modelo: 'sonnet', esfuerzo: 'high' })
    expect(a.ayudantes.arquitecto!.modelo).toBe('opus')
  })
  test('/chicle ahorro y save', () => {
    for (const [args, modo] of [['ahorro máximo', 'maximo'], ['save min', 'minimo'], ['save normal', 'normal']])
      expect(entiende(args!, POR_DEFECTO)).toMatchObject({ tipo: 'cambia', cambios: [[['ahorro'], modo]] })
    expect(entiende('ahorro nada', POR_DEFECTO).tipo).toBe('error')
  })
})

describe('aviso del límite', () => {
  const H = 3_600_000
  const umbrales = POR_DEFECTO.limite
  const uso = (percentUsed: number, quedan: number, kind = 'five_hour') => ventanas([{ kind, percentUsed, resetsAt: new Date(quedan).toISOString() }], 0, umbrales)[0]

  test('justo por uso o por ritmo', () => {
    expect(uso(80, H)).toMatchObject({ justo: true, noLlega: false })
    expect(uso(50, 3 * H)).toMatchObject({ justo: true, noLlega: true })
    expect(uso(50, H)).toMatchObject({ justo: false })
    expect(uso(30, 4 * H)).toMatchObject({ justo: false })
    expect(uso(45, 4.7 * H)).toMatchObject({ justo: false })
    expect(uso(60, 5 * 24 * H, 'seven_day')).toMatchObject({ justo: true, noLlega: true })
    expect(uso(10, H)).toMatchObject({ sobrado: true })
    expect(uso(90, -1)).toBeUndefined()
    expect(ventanas([{ kind: 'spend_limit', percentUsed: 99 }], 0, umbrales)).toEqual([])
  })
  test('lo contestado caduca al renovarse y «seguir así» no cambia el modo', () => {
    const v = uso(85, H)!
    const elegido = contesta({}, v, 'maximo', 0)
    expect(porPreguntar([v], elegido, 1)).toBeUndefined()
    expect(modoTemporal(elegido, 1)).toBe('maximo')
    expect(modoTemporal(elegido, H + 1)).toBeUndefined()
    expect(porPreguntar([v], elegido, H + 1)).toBe(v)
    expect(modoTemporal(contesta({}, v, undefined, 0), 1)).toBeUndefined()
    expect(modoTemporal(sinModos(elegido), 1)).toBeUndefined()
    expect(porPreguntar([v], sinModos(elegido), 1)).toBeUndefined()
  })
  test('texto, consejo y estado', () => {
    expect(avisoLimite(uso(85, H + 20 * 60_000)!, POR_DEFECTO)).toBe('Te queda poco: límite de 5 h al 85 % (se renueva en 1 h 20 min). A este ritmo no llegas. ¿Cómo sigues?')
    expect(estado(POR_DEFECTO, [uso(10, H)!])).toContain('vas sobrado')
    expect(estado(POR_DEFECTO, [uso(85, H)!])).toContain('vas justo')
    expect(estado(POR_DEFECTO)).toContain('sin datos')
    expect(linea({ modo: 'estirado' }, con({ ahorro: 'minimo' }).ajustes)).toBe('Ahorro activado · Más rendimiento')
  })
})

describe('fijo y automático', () => {
  const fijos = con({ fijo: { sonnet: 'medium', haiku: 'low' } }).ajustes
  test('cada modelo con su fijo; el que no lo tiene, automático', () => {
    for (const g of ['ligero', 'normal', 'muyDificil'] as const) expect(esfuerzoPara(marcha(g), 'sonnet', fijos)).toBe('medium')
    expect(esfuerzoPara(marcha('muyDificil'), 'claude-haiku-5-5', fijos)).toBe('low')
    expect(esfuerzoPara(marcha('dificil'), 'opus', fijos)).toBe('high')
  })
  test('el fijo vale aunque el selector estuviera en bajo', () => {
    expect(abarata({ modelo: 'claude-opus-5-6', esfuerzo: 'low' }, fijos)).toEqual({ modelo: 'sonnet', esfuerzo: 'medium' })
  })
  test('en lo delicado un fijo bajo no rebaja, y pedir el máximo manda', () => {
    expect(esfuerzoPara({ grado: 'dificil', calma: 0, delicado: true }, 'sonnet', fijos)).toBe('high')
    expect(esfuerzoPara({ grado: 'normal', calma: 0, maximo: true }, 'sonnet', fijos)).toBe('max')
  })
  test('un max fijo sin permiso se queda en xhigh', () => {
    expect(esfuerzoPara(marcha('normal'), 'opus', con({ fijo: { opus: 'max' } }).ajustes)).toBe('xhigh')
  })
  test('sin ajustes nada queda fijo', () => {
    expect(POR_DEFECTO.fijo).toEqual({})
    expect(con({ fijo: { sonnet: 'mucho' } }).ajustes.fijo).toEqual({})
  })
  test('/chicle fijo y auto', () => {
    const orden = (t: string, a = POR_DEFECTO) => entiende(t, a)
    expect(orden('fijo sonnet medio haiku bajo')).toMatchObject({ tipo: 'cambia', cambios: [[['fijo', 'sonnet'], 'medium'], [['fijo', 'haiku'], 'low']] })
    expect(orden('lock opus xhigh')).toMatchObject({ tipo: 'cambia', cambios: [[['fijo', 'opus'], 'xhigh']] })
    expect(orden('auto')).toMatchObject({ tipo: 'cambia', cambios: [[['fijo'], undefined]] })
    expect(orden('auto sonnet')).toMatchObject({ cambios: [[['fijo', 'sonnet'], undefined]] })
    for (const t of ['fijo', 'fijo sonnet', 'fijo nada low', 'fijo sonnet max', 'fijo sonnet ultra']) expect(orden(t).tipo).toBe('error')
    const escrito = escribe(undefined, [[['fijo', 'sonnet'], 'medium']])
    expect('contenido' in escrito && con(JSON.parse(escrito.contenido)).ajustes.fijo).toEqual({ sonnet: 'medium' })
  })
  test('el estado lo enseña', () => {
    expect(estado(fijos)).toContain('sonnet fijo medium')
    expect(estado(fijos)).toContain('opus auto ')
  })
})

describe('ayudantes según la tarea', () => {
  const con = (dado: object) => leeAjustes(JSON.stringify(dado)).ajustes
  const GRADOS = ['ligero', 'normal', 'dificil', 'muyDificil'] as const
  const niveles = (nombre: string, a = con({})) => GRADOS.map(grado => esfuerzoAyudante(a, a.ayudantes[nombre]!, { grado, calma: 0 }))

  test('cada uno va por su escalón', () => {
    expect(niveles('scout')).toEqual(['low', 'low', 'medium', 'high'])
    expect(niveles('builder')).toEqual(['medium', 'medium', 'medium', 'medium'])
    expect(niveles('arquitecto')).toEqual(['high', 'high', 'high', 'xhigh'])
  })
  test('el fijo y el esfuerzo propio mandan sobre la tarea', () => {
    expect(niveles('scout', con({ fijo: { haiku: 'medium' } }))).toEqual(['medium', 'medium', 'medium', 'medium'])
    expect(niveles('builder', con({ ayudantes: { builder: { esfuerzo: 'low' } } }))).toEqual(['low', 'low', 'low', 'low'])
  })
  test('en lo delicado, un fijo bajo no rebaja', () => {
    const a = con({ fijo: { haiku: 'low' } })
    expect(esfuerzoAyudante(a, a.ayudantes.scout!, { grado: 'muyDificil', calma: 0, delicado: true })).toBe('high')
  })
  test('subir el escalón no llega a max', () => {
    const a = con({ max: true, ayudantes: { scout: { escalon: 3 } } })
    expect(niveles('scout', a)).toEqual(['xhigh', 'xhigh', 'xhigh', 'xhigh'])
  })
})

describe('con el juicio de Haiku', () => {
  const ajustes = porDefecto('es')
  /** Encadena mensajes con lo que Haiku dice de cada uno. */
  const sigue = (...pasos: [string, string][]) => {
    let marcha: Marcha | undefined
    return pasos.map(([texto, dicho]) => (marcha = decideGrado(texto, marcha, ajustes, leeJuicio(dicho) as Juicio).marcha))
  }
  const grados = (...pasos: [string, string][]) => sigue(...pasos).map(m => m.grado)

  test('se entiende la respuesta, y lo que no lo es se descarta', () => {
    expect(leeJuicio('muyDificil new')).toEqual({ grado: 'muyDificil', nuevo: true })
    expect(leeJuicio(' Normal same.\n')).toEqual({ grado: 'normal', nuevo: false })
    expect(leeJuicio('no lo sé')).toBeUndefined()
  })

  test('una comprobación básica nunca hereda el extra de lo anterior', () => {
    expect(grados(['audita todo el proyecto', 'muyDificil new'], ['compruébalo en producción', 'normal same'], ['gracias', 'ligero same'])).toEqual(['muyDificil', 'normal', 'ligero'])
  })

  test('mencionar las nóminas o los pagos no sube el esfuerzo por sí solo', () => {
    expect(grados(['pon «nóminas» en el menú', 'normal same'])).toEqual(['normal'])
    expect(grados(['vale, lo de los pagos ya está', 'ligero same'])).toEqual(['normal'])
  })

  test('si algo falla una y otra vez, sube; si se arregla, baja', () => {
    const falla: [string, string] = ['sigue sin funcionar', 'normal same']
    expect(grados(falla, falla, falla, ['cambia el título', 'normal same'])).toEqual(['normal', 'dificil', 'muyDificil', 'normal'])
    expect(grados(falla, ['otra cosa', 'normal new'], falla)).toEqual(['normal', 'normal', 'normal'])
  })

  test('el máximo solo sale si lo muy difícil ha seguido fallando, y con permiso', () => {
    const marchas = sigue(['audita todo el proyecto a fondo, módulo a módulo', 'muyDificil new'], ['sigue sin funcionar', 'muyDificil same'])
    const esfuerzos = (max: boolean) => marchas.map(m => esfuerzoPara(m, 'claude-sonnet-5-6', { ...ajustes, max }))
    expect(esfuerzos(true)).toEqual(['xhigh', 'max'])
    expect(esfuerzos(false)).toEqual(['xhigh', 'xhigh'])
  })

  test('Opus se consulta una vez por encargo, y otra si sigue fallando', () => {
    const [primera] = sigue(['migra la base de datos', 'muyDificil new'])
    expect(primera!.consulta).toBe('pendiente')
    const hecha: Marcha = { ...primera!, consulta: 'hecha' }
    const tras = (texto: string, dicho: string, previo: Marcha) => decideGrado(texto, previo, ajustes, leeJuicio(dicho)).marcha
    expect(tras('sigue', 'muyDificil same', hecha).consulta).toBe('hecha')
    expect(tras('migra también la otra', 'muyDificil new', hecha).consulta).toBe('pendiente')
    expect(tras('sigue sin funcionar', 'dificil same', { ...hecha, fallos: 2 }).consulta).toBe('pendiente')
  })
})
