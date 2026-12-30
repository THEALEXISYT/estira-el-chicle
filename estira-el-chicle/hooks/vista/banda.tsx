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
import { ponLinea, type VistaLinea } from '../sesion/linea'
import { responde } from '../sesion/limite'
import { eleccionActual, ensena, memoria } from '../sesion/memoria'
import { pideResumen } from '../sesion/resumen'
import { ajustado, sincroniza } from '../sesion/selector'
import { actualiza, descarta } from '../sesion/version'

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
export function banda($: EngineInterface, { Box, Text, Button }: Elements[RenderSurface], ajustes: Ajustes, v: Visto, justa?: Ventana, vista: VistaLinea = 'entera') {
  const { funciones, textos } = ajustes
  const pausar = funciones.boton && v.modo === 'estirado'
  const activar = funciones.boton && v.motivo !== undefined
  const resumen = funciones.botonResumen && v.largo
  const ultracode = funciones.avisoUltracode && v.ultracode
  const nueva = funciones.comprobarActualizaciones || memoria.nueva?.resultado ? memoria.nueva : undefined
  if (!funciones.lineaEstado && !pausar && !activar && !resumen && !ultracode && !justa && !nueva) return undefined
  const m = IDIOMAS[ajustes.lengua]
  const quita = async () => {
    await ponLinea($, 'oculta')
    await $.ui.toast(m.chicle.lineaOculta)
  }
  const mini = vista === 'mini'
  const fila = mini ? (
    <Box gap={1}>
      <Text color={v.modo === 'estirado' ? 'success' : 'warning'}>●</Text>
      <Text dimColor>Chicle</Text>
      {funciones.boton && <Button key="abrir" label={m.linea.abrir} onPress={() => ponLinea($, 'entera')} />}
      {funciones.boton && <Button key="quitar" label={m.linea.quitar} onPress={quita} />}
    </Box>
  ) : (
    <Box gap={1}>
      {funciones.lineaEstado && <Text color={v.modo === 'estirado' ? 'success' : 'warning'}>●</Text>}
      {funciones.lineaEstado && <Text dimColor>{linea(v, ajustes)}</Text>}
      {pausar && <Button key="pausar" label={textoPausar(v.original, v.modelo, ajustes)} onPress={() => pulsa($, ajustes, { modo: 'elegido', motivo: 'forzado' })} />}
      {activar && <Button key="activar" label={textos.botonActivar} onPress={() => pulsa($, ajustes, { modo: 'estirado' })} />}
      {resumen && <Button key="resumen" label={textos.botonResumen} onPress={() => pideResumen($, ajustes)} />}
      {funciones.boton && funciones.lineaEstado && <Button key="minimizar" label={m.linea.minimizar} onPress={() => ponLinea($, 'mini')} />}
      {funciones.boton && funciones.lineaEstado && <Button key="quitar" label={m.linea.quitar} onPress={quita} />}
    </Box>
  )
  const encargo = ultracode && !mini
  if (!encargo && !justa && !nueva) return fila
  return (
    <Box flexDirection="column">
      {fila}
      {nueva && <Text color="warning">{nueva.resultado ?? (nueva.enCurso ? m.actualizacion.enCurso : m.actualizacion.hay(nueva.version))}</Text>}
      {nueva && !nueva.enCurso && (
        <Box gap={1}>
          {!nueva.hecha && <Button key="actualizar" label={m.actualizacion.boton} onPress={async () => {
            const texto = await actualiza($, ajustes.lengua)
            if (texto) await $.ui.toast(texto, { timeoutMs: 10_000 })
          }} />}
          <Button key="ocultar-version" label={m.actualizacion.ocultar} onPress={() => descarta($)} />
        </Box>
      )}
      {encargo && <Text color="warning">{textos.avisoUltracode}</Text>}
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
