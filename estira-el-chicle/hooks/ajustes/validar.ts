// Mezcla los ajustes de la persona con los de serie. Lo que esté mal se ignora con un aviso: nunca rompe el plugin.
import { IDIOMAS, type Lengua, type Mensajes } from '../idiomas'
import { AYUDANTE, CONVERSACION, ESFUERZOS, esObjeto, FAMILIAS, FIJO, IDIOMA, LIMITE, LISTA, MODO, NOMBRE, PALABRAS, parsea, POR_GRADO, RESUMENES, SI_NO, TEXTO, todos, type Lectores } from './esquema'
import { porDefecto } from './porDefecto'
import type { Ajustes, Ayudante, Esfuerzos, Modo, NivelEsfuerzo } from './tipos'

export type Resultado = { ajustes: Ajustes; avisos: string[] }

type Contexto = { m: Mensajes; avisos: string[] }
type Antiguas = { modelo: string; esfuerzo?: NivelEsfuerzo; esfuerzoDificil?: NivelEsfuerzo }

/** Copia `base` cambiando las claves válidas de `dado`. */
function mezcla<T extends object>(ruta: string, base: T, dado: unknown, lectores: Lectores<T>, { m, avisos }: Contexto): T {
  const salida = { ...base }
  if (dado === undefined) return salida
  if (!esObjeto(dado)) {
    avisos.push(m.avisos.bloque(ruta))
    return salida
  }
  for (const [clave, valor] of Object.entries(dado)) {
    if (!Object.hasOwn(lectores, clave)) {
      avisos.push(m.avisos.noExiste(`${ruta}.${clave}`))
      continue
    }
    const { lee, esperado } = lectores[clave as keyof T]
    const leido = lee(valor)
    if (leido === undefined) avisos.push(m.avisos.campo(`${ruta}.${clave}`, esperado(m.esperado)))
    else salida[clave as keyof T] = leido as T[keyof T]
  }
  return salida
}

/** Ayudantes y reglas van por nombre: `false` quita; otra cosa cambia o añade. */
function porNombre<T>(ruta: string, base: Record<string, T>, dado: unknown, lee: (nombre: string, valor: unknown, previo: T | undefined) => T | undefined, { m, avisos }: Contexto): Record<string, T> {
  const salida = { ...base }
  if (dado === undefined) return salida
  if (!esObjeto(dado)) {
    avisos.push(m.avisos.bloque(ruta))
    return salida
  }
  for (const [nombre, valor] of Object.entries(dado)) {
    if (!NOMBRE.test(nombre)) avisos.push(m.avisos.nombre(`${ruta}.${nombre}`))
    else if (valor === false || (esObjeto(valor) && valor.activo === false)) delete salida[nombre]
    else {
      const leido = lee(nombre, valor, base[nombre])
      if (leido !== undefined) salida[nombre] = leido
    }
  }
  return salida
}

/** La tabla de cada modelo. Las claves de la 2.0 sirven de base para todos y la tabla manda sobre ellas. */
function tabla(base: Ajustes['esfuerzo'], dado: unknown, antiguas: Antiguas, ctx: Contexto): Ajustes['esfuerzo'] {
  const { m, avisos } = ctx
  if (dado !== undefined && !esObjeto(dado)) avisos.push(m.avisos.bloque('esfuerzo'))
  const porModelo = esObjeto(dado) ? dado : {}
  for (const clave of Object.keys(porModelo)) if (!(FAMILIAS as string[]).includes(clave)) avisos.push(m.avisos.noExiste(`esfuerzo.${clave}`))
  const mayor = (a: NivelEsfuerzo, b: NivelEsfuerzo) => (ESFUERZOS.indexOf(a) > ESFUERZOS.indexOf(b) ? a : b)
  const menor = (a: NivelEsfuerzo, b: NivelEsfuerzo) => (mayor(a, b) === a ? b : a)
  const salida = { ...base }
  for (const familia of FAMILIAS) {
    const serie = base[familia]
    const normal = antiguas.esfuerzo ?? serie.normal
    const dificil = antiguas.esfuerzoDificil ?? serie.dificil
    const heredado: Esfuerzos = { ligero: menor(serie.ligero, normal), normal, dificil, muyDificil: mayor(serie.muyDificil, dificil) }
    salida[familia] = mezcla(`esfuerzo.${familia}`, heredado, porModelo[familia], POR_GRADO, ctx)
  }
  return salida
}

/** `sistema` es el idioma que se usa con `"idioma": "auto"`; `temporal`, el modo elegido en el aviso del límite. */
export function validar(dado: unknown, sistema: Lengua = 'es', temporal?: Modo): Resultado {
  const idioma = (esObjeto(dado) ? IDIOMA.lee(dado.idioma) : undefined) ?? 'auto'
  const lengua = idioma === 'auto' ? sistema : idioma
  const ahorro = temporal ?? (esObjeto(dado) ? MODO.lee(dado.ahorro) : undefined) ?? 'normal'
  // Lo que la persona haya puesto en su archivo manda sobre los valores del modo.
  const d = porDefecto(lengua, ahorro)
  const ctx: Contexto = { m: IDIOMAS[lengua], avisos: [] }
  const { m, avisos } = ctx
  if (!esObjeto(dado)) return { ajustes: d, avisos: [m.avisos.noEsBloque] }
  for (const clave of Object.keys(dado)) if (clave === 'lengua' || !Object.hasOwn(d, clave)) avisos.push(m.avisos.noExiste(clave))
  if (dado.idioma !== undefined && IDIOMA.lee(dado.idioma) === undefined) avisos.push(m.avisos.campo('idioma', IDIOMA.esperado(m.esperado)))
  if (dado.ahorro !== undefined && MODO.lee(dado.ahorro) === undefined) avisos.push(m.avisos.campo('ahorro', MODO.esperado(m.esperado)))
  if (dado.max !== undefined && SI_NO.lee(dado.max) === undefined) avisos.push(m.avisos.campo('max', SI_NO.esperado(m.esperado)))

  let ordenes = mezcla('ordenes', d.ordenes, dado.ordenes, todos(d.ordenes, TEXTO), ctx)
  const distintas = new Set(Object.values(ordenes).map(o => o.trim().toLowerCase()))
  if (distintas.size < Object.keys(ordenes).length) {
    avisos.push(m.avisos.ordenesIguales)
    ordenes = d.ordenes
  }

  let modelosCaros = d.modelosCaros
  if (dado.modelosCaros !== undefined) {
    const leidos = LISTA.lee(dado.modelosCaros)
    if (leidos === undefined) avisos.push(m.avisos.campo('modelosCaros', LISTA.esperado(m.esperado)))
    else modelosCaros = leidos
  }

  const antiguas = mezcla<Antiguas>('conversacion', d.conversacion, dado.conversacion, CONVERSACION, ctx)

  const nuevo: Ayudante = { modelo: d.conversacion.modelo, descripcion: '', cuando: '', instrucciones: '', herramientas: ['Read', 'Grep', 'Glob'], maxTurnos: 30, ventana: 200_000, sinClaudeMd: false }
  const ayudantes = porNombre(
    'ayudantes',
    d.ayudantes,
    dado.ayudantes,
    (nombre, valor, previo) => {
      const { activo: _, ...leido } = mezcla<Ayudante & { activo?: boolean }>(`ayudantes.${nombre}`, previo ?? nuevo, valor, AYUDANTE, ctx)
      if (leido.descripcion && leido.instrucciones) return { ...leido, cuando: leido.cuando || leido.descripcion }
      avisos.push(m.avisos.ayudanteIncompleto(nombre))
      return undefined
    },
    ctx,
  )

  const reglas = porNombre(
    'reglas',
    d.reglas,
    dado.reglas,
    (nombre, valor) => {
      const leido = TEXTO.lee(valor)
      if (leido === undefined) avisos.push(m.avisos.regla(`reglas.${nombre}`))
      return leido
    },
    ctx,
  )

  return {
    avisos,
    ajustes: {
      idioma,
      lengua,
      ahorro,
      ...(ahorro === 'maximo' && { delicado: validar(dado, sistema, 'normal').ajustes }),
      limite: mezcla('limite', d.limite, dado.limite, LIMITE, ctx),
      conversacion: { modelo: antiguas.modelo },
      esfuerzo: tabla(d.esfuerzo, dado.esfuerzo, antiguas, ctx),
      fijo: mezcla('fijo', d.fijo, dado.fijo, FIJO, ctx),
      // Quien ya había escrito «max» en las claves de la 2.0 lo sigue teniendo.
      max: SI_NO.lee(dado.max) ?? antiguas.esfuerzoDificil === 'max',
      modelosCaros,
      funciones: mezcla('funciones', d.funciones, dado.funciones, todos(d.funciones, SI_NO), ctx),
      ordenes,
      palabras: mezcla('palabras', d.palabras, dado.palabras, PALABRAS, ctx),
      textos: mezcla('textos', d.textos, dado.textos, todos(d.textos, TEXTO), ctx),
      resumenes: mezcla('resumenes', d.resumenes, dado.resumenes, RESUMENES, ctx),
      ayudantes,
      reglas,
    },
  }
}

/** A partir del contenido del archivo; `undefined` si no hay archivo. */
export function leeAjustes(contenido: string | undefined, sistema: Lengua = 'es', temporal?: Modo): Resultado {
  if (contenido === undefined) return { ajustes: porDefecto(sistema, temporal), avisos: [] }
  const leido = parsea(contenido)
  if (!leido) return { ajustes: porDefecto(sistema, temporal), avisos: [IDIOMAS[sistema].avisos.jsonRoto] }
  return validar(leido.dado, sistema, temporal)
}
