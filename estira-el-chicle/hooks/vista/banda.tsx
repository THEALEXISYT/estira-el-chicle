// La línea de encima del cuadro de texto y sus botones.
import type { Elements, EngineInterface, RenderSurface } from 'claude-code'
import type { Decision, Visto } from '../../types'
import type { Ajustes } from '../ajustes/tipos'
import { linea, textoPausar } from '../logica/presentacion'
import { guarda } from '../sesion/decision'
import { eleccionActual, ensena, memoria } from '../sesion/memoria'
import { pideResumen } from '../sesion/resumen'
import { ajustado, sincroniza } from '../sesion/selector'

/** Lo mismo que escribir «ahorrar» o «forzar», pero el selector cambia en el acto. */
async function pulsa($: EngineInterface, ajustes: Ajustes, d: Decision): Promise<void> {
  const antes = await eleccionActual($)
  const original = await guarda($, antes, d, antes?.delicado)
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

/** `undefined` si con estos ajustes no queda nada que pintar. */
export function banda($: EngineInterface, { Box, Text, Button }: Elements[RenderSurface], ajustes: Ajustes, v: Visto) {
  const { funciones, textos } = ajustes
  const pausar = funciones.boton && v.modo === 'estirado'
  const activar = funciones.boton && v.motivo !== undefined
  const resumen = funciones.botonResumen && v.largo
  if (!funciones.lineaEstado && !pausar && !activar && !resumen) return undefined
  return (
    <Box gap={1}>
      {funciones.lineaEstado && <Text color={v.modo === 'estirado' ? 'success' : 'warning'}>●</Text>}
      {funciones.lineaEstado && <Text dimColor>{linea(v, ajustes)}</Text>}
      {pausar && <Button key="pausar" label={textoPausar(v.original, v.modelo, ajustes)} onPress={() => pulsa($, ajustes, { modo: 'elegido', motivo: 'forzado' })} />}
      {activar && <Button key="activar" label={textos.botonActivar} onPress={() => pulsa($, ajustes, { modo: 'estirado' })} />}
      {resumen && <Button key="resumen" label={textos.botonResumen} onPress={() => pideResumen($, ajustes)} />}
    </Box>
  )
}
