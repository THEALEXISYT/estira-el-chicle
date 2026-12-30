// El comando /chicle en la sesión: lo registra, guarda el archivo y aplica el cambio sin abrir otra sesión.
import type { EngineInterface } from 'claude-code'
import type { Ajustes } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import { entiende, escribe, estado } from '../logica/chicle'
import { ajustesActuales, ARCHIVO, cargaAjustes, ruta } from './ajustes'
import { limita, registraAyudantes } from './arranque'
import { olvidaModos, temporal, ventanasActuales } from './limite'
import { leeLinea, ponLinea } from './linea'
import { memoria } from './memoria'
import { comprueba } from './version'

export const COMANDO = 'chicle'

export async function registraComando($: EngineInterface, { lengua }: Ajustes): Promise<void> {
  const { descripcion, pista } = IDIOMAS[lengua].chicle
  try {
    await $.command.register({ name: COMANDO, description: descripcion, argumentHint: pista })
  } catch (error) {
    $.ui.log(`/${COMANDO}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

async function recarga($: EngineInterface): Promise<Ajustes> {
  const ajustes = await cargaAjustes($)
  // Lo aprendido con los ajustes anteriores ya no vale.
  memoria.completo = undefined
  memoria.negado = false
  memoria.intentado.clear()
  if (ajustes.funciones.limiteContexto) await limita($, ajustes.resumenes.resumirAl)
  await registraAyudantes($, ajustes)
  await registraComando($, ajustes)
  $.ui.invalidate('ui.render')
  return ajustes
}

/** Devuelve lo que se muestra como respuesta del comando. */
export async function chicle($: EngineInterface, args: string): Promise<string> {
  const ajustes = await ajustesActuales($)
  const orden = entiende(args, ajustes)
  if (orden.tipo === 'estado') {
    const texto = estado(ajustes, await ventanasActuales($, ajustes), (await temporal($)) !== undefined)
    return (await leeLinea($)) === 'oculta' ? `${texto}\n${IDIOMAS[ajustes.lengua].chicle.lineaOculta}` : texto
  }
  if (orden.tipo === 'linea') {
    await ponLinea($, orden.vista)
    const r = IDIOMAS[ajustes.lengua].chicle
    return orden.vista === 'oculta' ? r.lineaOculta : r.guardado(`linea = ${orden.vista}`)
  }
  if (orden.tipo === 'error') return orden.texto
  if (orden.tipo === 'actualizar') return comprueba($, ajustes.lengua)

  const m = IDIOMAS[ajustes.lengua].chicle
  const donde = await ruta($)
  if (!donde) return m.sinCarpeta
  let antes: string | undefined
  try {
    if (await $.fs.exists(donde)) antes = String(await $.fs.read(donde))
  } catch {
    return m.noLeido(donde)
  }
  const nuevo = escribe(antes, orden.cambios)
  if ('roto' in nuevo) return m.jsonRoto(donde)
  if ('noBloque' in nuevo) return m.noBloque(nuevo.noBloque, donde)
  try {
    await $.fs.write(donde, nuevo.contenido)
  } catch {
    return m.noEscrito(donde)
  }

  // Un modo pedido a mano manda sobre lo contestado al aviso.
  if (orden.cambios.some(([clave]) => clave[0] === 'ahorro')) await olvidaModos($)
  // `reset` (sin resumen) también devuelve la línea.
  if (!orden.resumen) await ponLinea($, 'entera').catch(() => {})
  const despues = await recarga($)
  // La respuesta ya sale en el idioma nuevo.
  const r = IDIOMAS[despues.lengua].chicle
  const quitaTope = ajustes.funciones.limiteContexto && !despues.funciones.limiteContexto
  const partes = [orden.resumen ? r.guardado(`${orden.resumen} (${ARCHIVO})`) : r.repuesto, orden.nota, r.alMomento, quitaTope ? r.sesionNueva : undefined]
  return partes.filter(Boolean).join(' ')
}
