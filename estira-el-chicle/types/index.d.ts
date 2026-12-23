export type Nivel = { modelo: string; esfuerzo?: 'low' | 'medium' | 'high' | 'xhigh' | 'max' | number }

/** «estirado»: el plugin ajusta modelo y esfuerzo. «elegido»: manda lo que eligió la persona y, en ese caso, por qué. */
export type Decision = { modo: 'estirado' | 'elegido'; motivo?: 'forzado' | 'a mano' }

/** Lo que se recuerda de cada conversación. */
export type Eleccion = Decision & {
  /** Lo que había elegido la persona: a lo que vuelve «forzar». */
  original?: Nivel
  /** Lo último que confirmó la app para el selector. */
  puesto?: Nivel
  delicado?: true
  avisado?: true
}

/** Lo que enseña la línea de encima del cuadro de texto. */
export type Visto = Decision & { modelo?: string; esfuerzo?: Nivel['esfuerzo']; original?: string; largo?: true; agentes?: string[] }

declare module 'claude-code' {
  interface PluginState {
    'estira-el-chicle': { eleccion: Eleccion; visto: Visto }
  }
}
