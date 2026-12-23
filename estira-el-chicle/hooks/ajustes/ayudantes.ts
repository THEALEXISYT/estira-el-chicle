// Lo que no depende del idioma; sus textos están en idiomas/. Sin «esfuerzo» propio toman el normal de su modelo.
import type { Ayudante } from './tipos'

type Tecnico = Omit<Ayudante, 'descripcion' | 'cuando' | 'instrucciones'>

const CONSULTA = ['Read', 'Grep', 'Glob', 'Bash', 'PowerShell']

export const AYUDANTES = {
  scout: { modelo: 'haiku', herramientas: [...CONSULTA, 'WebSearch', 'WebFetch'], maxTurnos: 25, ventana: 100_000, sinClaudeMd: true },
  builder: { modelo: 'sonnet', herramientas: [...CONSULTA, 'Edit', 'Write'], maxTurnos: 80, ventana: 200_000, sinClaudeMd: false },
  arquitecto: { modelo: 'opus', esfuerzo: 'high', herramientas: CONSULTA, maxTurnos: 30, ventana: 200_000, sinClaudeMd: false },
} satisfies Record<string, Tecnico>
