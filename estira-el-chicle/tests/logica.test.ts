import { describe, expect, test } from 'claude-code/testing'
import { POR_DEFECTO } from '../hooks/ajustes/porDefecto'
import { leeAjustes } from '../hooks/ajustes/validar'
import { leeMensaje } from '../hooks/logica/mensaje'
import { abarata, cabe } from '../hooks/logica/niveles'
import { instrucciones, linea, nombreModelo, textoPausar } from '../hooks/logica/presentacion'
import { encargoResumen } from '../hooks/logica/resumen'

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
      expect(leeMensaje(t, POR_DEFECTO)).toEqual({ delicado: false, dificil: true })
    expect(leeMensaje('cambia el color del botón', POR_DEFECTO)).toEqual({ delicado: false, dificil: false })
  })
  test('propias, con y sin asterisco, y sin las de serie', () => {
    const { ajustes, avisos } = con({ palabras: { usarLasDeSerie: false, delicado: ['matrícula*'], dificil: ['c++'] } })
    expect(avisos).toEqual([])
    expect(leeMensaje('revisa las matriculas', ajustes).delicado).toBe(true)
    expect(leeMensaje('esto es c++ puro', ajustes).dificil).toBe(true)
    expect(leeMensaje('migrar', ajustes).delicado).toBe(false)
  })
})

describe('niveles', () => {
  test('cambia los modelos caros y ajusta el esfuerzo', () => {
    expect(abarata(caro, POR_DEFECTO, false)).toEqual({ modelo: 'sonnet', esfuerzo: 'medium' })
    expect(abarata(caro, POR_DEFECTO, true, 'claude-sonnet-5-6')).toEqual({ modelo: 'claude-sonnet-5-6', esfuerzo: 'high' })
  })
  test('respeta Haiku y el esfuerzo bajo', () => {
    const n = { modelo: 'claude-haiku-5-5', esfuerzo: 'low' as const }
    expect(abarata(n, POR_DEFECTO, true)).toEqual(n)
  })
  test('cada función se apaga por separado', () => {
    expect(abarata(caro, con({ funciones: { cambiarModelo: false } }).ajustes, false)).toEqual({ modelo: caro.modelo, esfuerzo: 'medium' })
    expect(abarata(caro, con({ funciones: { ajustarEsfuerzo: false } }).ajustes, false)).toEqual({ modelo: 'sonnet', esfuerzo: 'xhigh' })
  })
  test('el modelo y los caros se eligen', () => {
    const { ajustes } = con({ conversacion: { modelo: 'opus' }, modelosCaros: ['fable', 'opus'] })
    expect(abarata(caro, ajustes, false).modelo).toBe(caro.modelo)
    expect(abarata({ modelo: 'claude-fable-5' }, ajustes, false).modelo).toBe('opus')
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
    expect(ajustes.conversacion).toEqual({ modelo: 'haiku', esfuerzo: 'medium', esfuerzoDificil: 'high' })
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
