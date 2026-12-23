// Cómo quiere ver la persona la línea. Va en `$.store`: vale para todas las conversaciones.
import type { EngineInterface } from 'claude-code'

export type VistaLinea = 'entera' | 'mini' | 'oculta'

const CLAVE = 'linea'

export async function leeLinea($: EngineInterface): Promise<VistaLinea> {
  return $.store.get(CLAVE).then(v => (v === 'mini' || v === 'oculta' ? v : 'entera'), () => 'entera' as const)
}

export async function ponLinea($: EngineInterface, vista: VistaLinea): Promise<void> {
  await $.store.set(CLAVE, vista)
  $.ui.invalidate('ui.render')
}
