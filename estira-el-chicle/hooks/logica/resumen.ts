// El encargo que se le manda a Claude al pulsar «Guardar resumen».
import type { Ajustes } from '../ajustes/tipos'
import { huecos } from './presentacion'
import { rellena } from './texto'

/** De dónde viene el resumen. Lo que la sesión no sabe, no se pone. */
export type Origen = { id?: string; titulo?: string; carpeta?: string; fecha?: string; historial?: string }

const CONSULTA = 'Solo si te falta algo, búscalo en el historial completo (por palabras clave; es grande, no lo leas entero).'

function ficha({ id, titulo, carpeta, fecha, historial }: Origen): string {
  const conversacion = [titulo && `«${titulo}»`, id && `(identificador ${id})`].filter(Boolean).join(' ')
  return [
    ['Conversación de origen', conversacion],
    ['Carpeta del proyecto', carpeta],
    ['Fecha del resumen', fecha],
    ['Historial completo', historial],
  ]
    .filter(([, valor]) => valor)
    .map(([campo, valor]) => `- ${campo}: ${valor}`)
    .join('\n')
}

export function encargoResumen(origen: Origen, ajustes: Ajustes): string {
  const valores = { ...huecos(ajustes), origen: ficha(origen), consultaHistorial: origen.historial ? CONSULTA : '' }
  const continuar = rellena(ajustes.textos.promptContinuar, valores).replace(/\n{2,}/g, '\n')
  return rellena(ajustes.textos.pedirResumen, { ...valores, promptContinuar: continuar })
}
