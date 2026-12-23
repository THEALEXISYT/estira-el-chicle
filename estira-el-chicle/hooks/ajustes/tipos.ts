export type NivelEsfuerzo = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

export type Ayudante = {
  modelo: string
  esfuerzo: NivelEsfuerzo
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
  limiteContexto: boolean
  ayudantes: boolean
  ayudantesDeSerie: boolean
  reglas: boolean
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
  vuelta: string
  /** Lo que se le pide a Claude al pulsar el botón de resumen. */
  pedirResumen: string
  /** El bloque para copiar y pegar en otra conversación. */
  promptContinuar: string
}

export type Ajustes = {
  conversacion: { modelo: string; esfuerzo: NivelEsfuerzo; esfuerzoDificil: NivelEsfuerzo }
  /** Modelos que se cambian por el de la conversación (vale una parte del nombre). */
  modelosCaros: string[]
  funciones: Funciones
  ordenes: { forzar: string; ahorrar: string }
  /** Palabras propias, además de las de serie. Un «*» al final admite cualquier terminación. */
  palabras: { usarLasDeSerie: boolean; delicado: string[]; dificil: string[] }
  textos: Textos
  resumenes: { avisarDesde: number; resumirAl: number; carpeta: string }
  ayudantes: Record<string, Ayudante>
  /** Secciones de las instrucciones permanentes, en el orden en que se envían. */
  reglas: Record<string, string>
}
