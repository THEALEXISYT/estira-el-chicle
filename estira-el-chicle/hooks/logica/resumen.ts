// El encargo que se le manda a Claude al pulsar «Guardar resumen».
import type { Ajustes } from '../ajustes/tipos'
import { IDIOMAS, type Mensajes } from '../idiomas'
import { huecos } from './presentacion'
import { rellena } from './texto'

/** De dónde viene el resumen. Lo que la sesión no sabe, no se pone. */
export type Origen = { id?: string; titulo?: string; carpeta?: string; fecha?: string; historial?: string }

function ficha({ id, titulo, carpeta, fecha, historial }: Origen, m: Mensajes['resumen']): string {
  const conversacion = [titulo && `«${titulo}»`, id && m.identificador(id)].filter(Boolean).join(' ')
  return [
    [m.origen, conversacion],
    [m.carpeta, carpeta],
    [m.fecha, fecha],
    [m.historial, historial],
  ]
    .filter(([, valor]) => valor)
    .map(([campo, valor]) => `- ${campo}: ${valor}`)
    .join('\n')
}

export function encargoResumen(origen: Origen, ajustes: Ajustes): string {
  const m = IDIOMAS[ajustes.lengua].resumen
  const valores = { ...huecos(ajustes), origen: ficha(origen, m), consultaHistorial: origen.historial ? m.consulta : '' }
  const continuar = rellena(ajustes.textos.promptContinuar, valores).replace(/\n{2,}/g, '\n')
  return rellena(ajustes.textos.pedirResumen, { ...valores, promptContinuar: continuar })
}
