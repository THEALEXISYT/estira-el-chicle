/** Cuánto ahorrar: lo que menos gasta, lo de siempre o más rendimiento (gasta más). */
export type Modo = 'maximo' | 'normal' | 'minimo'

/** Lo contestado al aviso del límite, por ventana y en `$.store`: vale hasta `hasta` (cuando la ventana se renueva). Sin `modo`, «seguir así». */
export type Contestado = Record<string, { modo?: Modo; hasta: number; cuando: number }>

export type Nivel = { modelo: string; esfuerzo?: 'low' | 'medium' | 'high' | 'xhigh' | 'max' | number }

/** «estirado»: el plugin ajusta modelo y esfuerzo. «elegido»: manda lo que eligió la persona y, en ese caso, por qué. */
export type Decision = { modo: 'estirado' | 'elegido'; motivo?: 'forzado' | 'a mano' }

/** Lo que se recuerda de cada conversación. */
export type Eleccion = Decision & {
  /** Lo que había elegido la persona: a lo que vuelve «forzar». */
  original?: Nivel
  /** Lo último que confirmó la app para el selector. */
  puesto?: Nivel
  /** Cuánto pide lo que se está haciendo. */
  marcha?: {
    grado: 'ligero' | 'normal' | 'dificil' | 'muyDificil'
    calma: number
    delicado?: true
    sinMencion?: number
    maximo?: true
    tope?: true
    grande?: true
    /** Veces que ha dicho que algo sigue fallando en este encargo. */
    fallos?: number
    /** Opus tiene que delimitar este encargo, o ya se ha hecho. */
    consulta?: 'pendiente' | 'hecha'
    /** Lo arrancó un mensaje automático: lo automático no pasa de «high». */
    techo?: true
  }
  avisado?: true
}

/** Lo que enseña la línea de encima del cuadro de texto. */
export type Visto = Decision & { modelo?: string; esfuerzo?: Nivel['esfuerzo']; original?: string; largo?: true; agentes?: string[]; ultracode?: true }

declare module 'claude-code' {
  interface PluginState {
    'estira-el-chicle': { eleccion: Eleccion; visto: Visto }
  }
}
