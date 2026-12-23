// Sin la app, el selector se cambia con /model y /effort, para que los resúmenes automáticos usen el mismo modelo y su
// caché. Esos comandos no deben parecer escritos por la persona: sus filas no se pueden quitar, pero la app esconde las que
// solo llevan el aviso interno del motor, y el resultado se muestra en español y en una sola línea.
import type { EngineInterface, ResultOf, SessionAppendInput } from 'claude-code'
import type { Nivel } from '../../types'
import { mismo } from '../logica/niveles'
import { memoria } from './memoria'

/** Qué se muestra como resultado de cada comando propio. */
const avisos = new Map<string, string>()
let enCurso: string | undefined
let interno: string | undefined

export async function aplica($: EngineInterface, meta: Nivel, desde: Nivel, aviso: string): Promise<void> {
  const cambiaModelo = !mismo(meta.modelo, desde.modelo)
  memoria.suyos = [...memoria.suyos, meta]
  avisos.set('model', aviso)
  avisos.set('effort', cambiaModelo ? '' : aviso)
  try {
    if (cambiaModelo) await $.command.run({ command: 'model', args: meta.modelo })
    if (meta.esfuerzo !== desde.esfuerzo && typeof meta.esfuerzo === 'string') await $.command.run({ command: 'effort', args: meta.esfuerzo })
    memoria.suyos = [meta]
  } catch {
    // La sesión no admite el cambio: se sigue ajustando petición a petición.
  }
}

export async function reescribe($: EngineInterface, e: SessionAppendInput, next: (e: SessionAppendInput) => Promise<ResultOf['session.append']>): Promise<ResultOf['session.append']> {
  const texto = e.message.content.map(b => ('text' in b ? b.text : '')).join('')
  const con = (text: string) => next({ ...e, message: { ...e.message, content: [{ type: 'text', text }] } })
  if (/^\s*<local-command-caveat>/.test(texto)) interno = texto
  else if ('name' in e.origin && e.origin.name === $.plugin.name) {
    enCurso = /<command-name>\/(\w+)/.exec(texto)?.[1]
    if (enCurso !== undefined && interno !== undefined) return con(interno)
  } else if (enCurso !== undefined && e.message.type === 'system') {
    const salida = avisos.get(enCurso) ?? ''
    enCurso = undefined
    return con(`<local-command-stdout>${salida}</local-command-stdout>`)
  }
  return next(e)
}
