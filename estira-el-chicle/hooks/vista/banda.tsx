// La línea de encima del cuadro de texto y sus botones.
import type { Elements, EngineInterface, RenderSurface } from 'claude-code'
import type { Decision, Visto } from '../../types'
import type { Ajustes, Modo } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import type { Ventana } from '../logica/limite'
import { avisoLimite, linea, textoPausar } from '../logica/presentacion'
import { ajustesActuales } from '../sesion/ajustes'
import { alDia } from '../sesion/arranque'
import { decision, guarda } from '../sesion/decision'
import { responde } from '../sesion/limite'
import { eleccionActual, ensena, memoria } from '../sesion/memoria'
import { pideResumen } from '../sesion/resumen'
import { ajustado, sincroniza } from '../sesion/selector'

/** Lo mismo que escribir «ahorrar» o «forzar», pero el selector cambia en el acto. */
async function pulsa($: EngineInterface, ajustes: Ajustes, d: Decision): Promise<void> {
  const antes = await eleccionActual($)
  const original = await guarda($, antes, d)
  const meta = original && (d.modo === 'estirado' ? ajustado(original, ajustes) : original)
  await ensena($, {
    ...d,
    ...(meta && { modelo: meta.modelo, esfuerzo: meta.esfuerzo }),
    ...(d.modo === 'estirado' && original && { original: original.modelo }),
    ...(memoria.enPantalla.largo && { largo: true }),
  })
  memoria.negado = false
  if (meta) await sincroniza($, ajustes, meta)
}

/** Contesta al aviso del límite y, si va ahorrando, aplica el modo en el acto. */
async function elige($: EngineInterface, v: Ventana, modo: Modo | undefined) {
  await responde($, v, modo)
  if (modo !== undefined) {
    const ajustes = await ajustesActuales($)
    await alDia($, ajustes)
    const d = await decision($)
    if (d.modo === 'estirado') await pulsa($, ajustes, d)
  }
  $.ui.invalidate('ui.render')
}

/** `undefined` si con estos ajustes no queda nada que pintar. */
export function banda($: EngineInterface, { Box, Text, Button }: Elements[RenderSurface], ajustes: Ajustes, v: Visto, justa?: Ventana) {
  const { funciones, textos } = ajustes
  const pausar = funciones.boton && v.modo === 'estirado'
  const activar = funciones.boton && v.motivo !== undefined
  const resumen = funciones.botonResumen && v.largo
  const ultracode = funciones.avisoUltracode && v.ultracode
  if (!funciones.lineaEstado && !pausar && !activar && !resumen && !ultracode && !justa) return undefined
  const fila = (
    <Box gap={1}>
      {funciones.lineaEstado && <Text color={v.modo === 'estirado' ? 'success' : 'warning'}>●</Text>}
      {funciones.lineaEstado && <Text dimColor>{linea(v, ajustes)}</Text>}
      {pausar && <Button key="pausar" label={textoPausar(v.original, v.modelo, ajustes)} onPress={() => pulsa($, ajustes, { modo: 'elegido', motivo: 'forzado' })} />}
      {activar && <Button key="activar" label={textos.botonActivar} onPress={() => pulsa($, ajustes, { modo: 'estirado' })} />}
      {resumen && <Button key="resumen" label={textos.botonResumen} onPress={() => pideResumen($, ajustes)} />}
    </Box>
  )
  if (!ultracode && !justa) return fila
  const m = IDIOMAS[ajustes.lengua]
  return (
    <Box flexDirection="column">
      {fila}
      {ultracode && <Text color="warning">{textos.avisoUltracode}</Text>}
      {justa && <Text color="warning">{avisoLimite(justa, ajustes)}</Text>}
      {justa && (
        <Box gap={1}>
          <Button key="ahorro-maximo" label={m.modos.maximo} onPress={() => elige($, justa, 'maximo')} />
          <Button key="ahorro-seguir" label={m.limite.seguir} onPress={() => elige($, justa, undefined)} />
          <Button key="ahorro-minimo" label={m.modos.minimo} onPress={() => elige($, justa, 'minimo')} />
        </Box>
      )}
    </Box>
  )
}
