import type { Modo } from '../../types'

export type { Modo }

/** Cuándo se avisa de que el límite va justo, en tanto por ciento. */
export type Limite = {
  /** Con este uso ya va justo. */
  justo: number
  /** A este ritmo no llega: se avisa desde este uso… */
  ritmoDesde: number
  /** …y con esta parte de la ventana ya transcurrida. */
  tiempoDesde: number
  /** Va sobrado si al ritmo actual acabaría por debajo de esto. */
  sobrado: number
}

export type NivelEsfuerzo = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export type Familia = 'haiku' | 'sonnet' | 'opus' | 'fable'

/** Cuánto pide un mensaje, de menos a más. */
export type Grado = 'ligero' | 'normal' | 'dificil' | 'muyDificil'

export type Esfuerzos = Record<Grado, NivelEsfuerzo>

export type Ayudante = {
  modelo: string
  /** Con él, va siempre así. Sin él, sigue a la tarea con la tabla de su modelo. */
  esfuerzo?: NivelEsfuerzo
  /** Escalones por encima (1) o por debajo (-1) de lo que pida la tarea. */
  escalon?: number
  /** Nunca baja de aquí al seguir a la tarea. */
  minimo?: NivelEsfuerzo
  /** Lo que lee Claude para saber qué es. */
  descripcion: string
  /** Cuándo delegar en él; aparece en las reglas de reparto. */
  cuando: string
  /** Sus instrucciones completas. */
  instrucciones: string
  herramientas: string[]
  maxTurnos: number
  /** Tokens a los que resume su propia conversación (mínimo 100000). */
  ventana: number
  sinClaudeMd: boolean
}

export type Funciones = {
  cambiarModelo: boolean
  ajustarEsfuerzo: boolean
  cambiarSelector: boolean
  lineaEstado: boolean
  boton: boolean
  botonResumen: boolean
  avisoUltracode: boolean
  limiteContexto: boolean
  ayudantes: boolean
  ayudantesDeSerie: boolean
  avisoLimite: boolean
  reglas: boolean
  /** Que Haiku juzgue la dificultad mirando el proyecto, en vez de solo las palabras. */
  valorarConModelo: boolean
  /** Cuando un mensaje lleva muchos pasos, recuerda a Claude que pase lo que falta a un ayudante. */
  avisoPasos: boolean
  /** Mirar en GitHub, como mucho una vez al día, si hay una versión nueva. */
  comprobarActualizaciones: boolean
}

export type Textos = {
  activado: string
  enPausa: string
  motivoForzado: string
  motivoAMano: string
  botonPausar: string
  botonVolver: string
  botonActivar: string
  botonResumen: string
  aviso: string
  avisoUltracode: string
  vuelta: string
  /** Lo que se le pide a Claude al pulsar el botón de resumen. */
  pedirResumen: string
  /** El bloque para copiar y pegar en otra conversación. */
  promptContinuar: string
}

export type Ajustes = {
  /** Lo que pide la persona y el idioma con el que se trabaja. */
  idioma: 'es' | 'en' | 'auto'
  lengua: 'es' | 'en'
  conversacion: { modelo: string }
  ahorro: Modo
  /** Solo en máximo ahorro: lo que vale en una conversación delicada (el modo normal). */
  delicado?: Ajustes
  limite: Limite
  /** El esfuerzo de cada modelo según lo que pida el mensaje. */
  esfuerzo: Record<Familia, Esfuerzos>
  /** Modelos con esfuerzo fijo. El que no está va en automático, según el mensaje. */
  fijo: Partial<Record<Familia, NivelEsfuerzo>>
  /** Permitir «max» cuando algo sigue fallando en muy alto. Gasta mucho. */
  max: boolean
  /** Modelos que se cambian por el de la conversación (vale una parte del nombre). */
  modelosCaros: string[]
  funciones: Funciones
  ordenes: { forzar: string; ahorrar: string; maximo: string }
  /** Palabras propias, además de las de serie. Un «*» al final admite cualquier terminación. */
  palabras: { usarLasDeSerie: boolean; delicado: string[]; dificil: string[] }
  textos: Textos
  resumenes: { avisarDesde: number; resumirAl: number; carpeta: string }
  ayudantes: Record<string, Ayudante>
  /** Secciones de las instrucciones permanentes, en el orden en que se envían. */
  reglas: Record<string, string>
}
