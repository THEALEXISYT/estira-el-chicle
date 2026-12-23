// Qué nivel toca en cada petición y cómo se refleja en el selector de la sesión.
import type { EngineInterface } from 'claude-code'
import type { Eleccion, Nivel } from '../../types'
import type { Ajustes } from '../ajustes/tipos'
import { abarata, cabe, esAlias, esCaro, igual, mismo, paraMarcha } from '../logica/niveles'
import { eleccionActual, memoria, recuerda } from './memoria'

// Herramienta de la app que cambia el modelo y el esfuerzo de esta conversación, y con ellos el selector.
const APP = 'mcp__ccd_session_mgmt__set_session_'

export const ajustado = (n: Nivel, ajustes: Ajustes) => abarata(n, ajustes, memoria.marcha, memoria.completo)

/** El nivel de esta petición. Si la persona lo ha cambiado a mano, manda el suyo hasta que pida otra cosa. */
export async function toca($: EngineInterface, ajustes: Ajustes, el: Eleccion | undefined, ahora: Nivel, primero: boolean): Promise<Nivel> {
  memoria.pendiente = undefined
  if (el?.marcha) memoria.marcha = el.marcha
  const { conversacion, modelosCaros } = paraMarcha(ajustes, memoria.marcha)
  if (el === undefined || el.motivo === 'a mano') {
    memoria.suyos = [ahora]
    memoria.puesto = ahora
    return ahora
  }
  const original = el.original ?? ahora
  memoria.puesto = el.puesto ?? memoria.puesto ?? (el.original === undefined ? ahora : undefined)
  const { puesto } = memoria
  // La app confirma antes de avisar al motor: se da un margen antes de dar por hecho el cambio.
  if (primero && puesto && memoria.confirmado && !memoria.cambiando && (await $.clock.now()) - memoria.confirmado > 3000) memoria.suyos = [puesto]
  if (!memoria.suyos.length) {
    const suModelo = puesto?.modelo ?? conversacion.modelo
    // Sin saber qué puso, vale cualquier modelo de los modos: pudo cambiar el modo desde entonces.
    const modelos = puesto ? [suModelo] : [suModelo, 'haiku', 'sonnet']
    const otros = modelos.flatMap(modelo => (['low', 'medium', 'high', 'xhigh'] as const).map(esfuerzo => ({ modelo, esfuerzo })))
    memoria.suyos = [puesto ?? original, { modelo: puesto?.modelo ?? original.modelo, esfuerzo: original.esfuerzo }, ...otros]
  }
  if (el.original !== undefined && !cabe(ahora, memoria.suyos)) {
    memoria.suyos = [ahora]
    memoria.puesto = ahora
    memoria.deAntes = undefined
    await recuerda($, { modo: 'elegido', motivo: 'a mano', ...(el.marcha && { marcha: el.marcha }) })
    return ahora
  }
  if (el.original === undefined) await recuerda($, { ...el, original })
  memoria.deAntes = original
  if (esAlias(conversacion.modelo) && mismo(conversacion.modelo, ahora.modelo) && esCaro(original.modelo, modelosCaros)) memoria.completo = ahora.modelo
  const meta = el.modo === 'estirado' ? ajustado(original, ajustes) : original
  if (!igual(ahora, meta)) memoria.pendiente = { meta, desde: ahora }
  else if (!memoria.cambiando) memoria.suyos = [ahora]
  return meta
}

/** Cómo se cambia el nivel de la propia sesión: con la app, con comandos o, en la terminal, de ninguna manera. */
export async function via($: EngineInterface): Promise<'app' | 'comandos' | undefined> {
  if ((await $.session.surfaces()).includes('terminal')) return undefined
  const { value: permisos } = await $.state.get({ plugin: 'engine', key: 'mode' })
  // Fuera de estos modos la app sacaría una tarjeta de permiso en cada cambio.
  if (permisos !== 'auto' && permisos !== 'bypassPermissions') return 'comandos'
  return (await $.tool.list()).some(t => t.name === `${APP}model`) ? 'app' : 'comandos'
}

/** Pide a la app el nivel nuevo, si el selector enseña otro. */
export async function sincroniza($: EngineInterface, ajustes: Ajustes, meta: Nivel): Promise<void> {
  if (!ajustes.funciones.cambiarSelector || memoria.cambiando || memoria.negado) return
  // El máximo es cosa de un encargo: no se deja puesto en el selector.
  if (meta.esfuerzo === 'max') return
  // Con un alias aún no se sabe el nombre completo, que es el que pide la app.
  if (esAlias(meta.modelo) || (memoria.puesto && igual(memoria.puesto, meta)) || (await via($)) !== 'app') return
  memoria.cambiando = true
  memoria.suyos = [...memoria.suyos, meta]
  $.clock.after(1, () => pide($, meta))
}

async function pide($: EngineInterface, meta: Nivel): Promise<void> {
  try {
    const cambios = [{ que: 'model', valor: meta.modelo }, { que: 'effort', valor: meta.esfuerzo }]
    for (const { que, valor } of cambios) {
      if (typeof valor !== 'string') continue
      const r = await $.tool.call({ tool: `${APP}${que}`, session_id: 'self', [que]: valor })
      if (r.deny !== undefined || r.isError) {
        memoria.negado = true
        return
      }
    }
    memoria.puesto = meta
    memoria.confirmado = await $.clock.now()
    const el = await eleccionActual($)
    if (el !== undefined && el.motivo !== 'a mano') await recuerda($, { ...el, puesto: meta })
  } catch {
    memoria.negado = true
  } finally {
    memoria.cambiando = false
  }
}
