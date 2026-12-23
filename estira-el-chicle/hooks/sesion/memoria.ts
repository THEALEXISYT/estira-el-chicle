// Lo que se recuerda: en $.state lo de cada conversación; en `memoria` lo de este proceso.
import type { EngineInterface } from 'claude-code'
import type { Eleccion, Nivel, Visto } from '../../types'
import type { Ajustes } from '../ajustes/tipos'

const VISTO = { plugin: 'estira-el-chicle', key: 'visto' } as const

export const memoria: {
  ajustes?: Ajustes
  /** Los niveles que puede tener la sesión sin que la persona haya tocado el selector. */
  suyos: Nivel[]
  /** Lo que enseña el selector según lo último que confirmó la app, y cuándo lo confirmó. */
  puesto?: Nivel
  confirmado: number
  cambiando: boolean
  /** La app o la persona han dicho que no: no se insiste, y se sigue ajustando petición a petición. */
  negado: boolean
  intenso: boolean
  /** Título de la conversación, si tiene. */
  titulo?: string
  /** Nombre completo del modelo de la conversación («claude-sonnet-5-6»), que es el que pide la app. */
  completo?: string
  pendiente?: { meta: Nivel; desde: Nivel }
  intentado: Set<Eleccion['modo']>
  /** Lo elegido por la persona: tras /clear la sesión sigue ajustada y hay que saber a qué volver. */
  deAntes?: Nivel
  /** Lo que enseña la línea. Los agentes escriben a la vez que la conversación, así que manda esta copia. */
  enPantalla: Visto
} = { suyos: [], confirmado: 0, cambiando: false, negado: false, intenso: false, intentado: new Set(), enPantalla: { modo: 'elegido' } }

export async function eleccionActual($: EngineInterface): Promise<Eleccion | undefined> {
  return (await $.state.get({ plugin: 'estira-el-chicle', key: 'eleccion' })).value
}

export async function recuerda($: EngineInterface, eleccion: Eleccion): Promise<void> {
  await $.state.set({ plugin: 'estira-el-chicle', key: 'eleccion' }, eleccion, { lasts: 'transcript' })
}

export async function vistoActual($: EngineInterface): Promise<Visto | undefined> {
  return (await $.state.get(VISTO)).value
}

export async function ensena($: EngineInterface, visto: Visto): Promise<void> {
  memoria.enPantalla = visto
  await $.state.set(VISTO, visto)
}
