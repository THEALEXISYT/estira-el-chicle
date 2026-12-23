import type { EngineInterface } from 'claude-code'
import type { Ajustes } from '../ajustes/tipos'
import { IDIOMAS } from '../idiomas'
import { encargoResumen, type Origen } from '../logica/resumen'
import { memoria } from './memoria'

const dosCifras = (n: number) => String(n).padStart(2, '0')

async function origen($: EngineInterface): Promise<Origen> {
  // Si un dato no está disponible, el resumen se guarda igual sin él.
  const intenta = <T>(lee: Promise<T>) => lee.catch(() => undefined)
  const hoy = await intenta($.clock.now().then(ms => new Date(ms)))
  return {
    id: await intenta($.session.id()),
    titulo: memoria.titulo,
    carpeta: await intenta($.session.root()),
    fecha: hoy && `${hoy.getFullYear()}-${dosCifras(hoy.getMonth() + 1)}-${dosCifras(hoy.getDate())}`,
    historial: (await intenta($.session.info()))?.transcriptPath || undefined,
  }
}

/** Lo pide como si lo escribiera la persona; si Claude está ocupado, espera a que acabe. */
export async function pideResumen($: EngineInterface, ajustes: Ajustes): Promise<void> {
  const text = encargoResumen(await origen($), ajustes)
  await $.prompt.submit({ text, asUser: true, consent: IDIOMAS[ajustes.lengua].resumen.consentimiento(ajustes.textos.botonResumen) })
}
