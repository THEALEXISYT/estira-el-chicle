// Lo que no depende del idioma; sus textos están en idiomas/. Sin «esfuerzo» propio siguen a la tarea; «escalon» y «minimo» los separan entre sí.
import type { Ayudante } from './tipos'

type Tecnico = Omit<Ayudante, 'descripcion' | 'cuando' | 'instrucciones'>

const CONSULTA = ['Read', 'Grep', 'Glob', 'Bash', 'PowerShell']

export const AYUDANTES = {
  scout: { modelo: 'haiku', escalon: -1, herramientas: [...CONSULTA, 'WebSearch', 'WebFetch'], maxTurnos: 25, ventana: 100_000, sinClaudeMd: true },
  builder: { modelo: 'sonnet', esfuerzo: 'medium', herramientas: [...CONSULTA, 'Edit', 'Write'], maxTurnos: 80, ventana: 140_000, sinClaudeMd: false },
  arquitecto: { modelo: 'opus', minimo: 'high', herramientas: CONSULTA, maxTurnos: 20, ventana: 100_000, sinClaudeMd: false },
} satisfies Record<string, Tecnico>
