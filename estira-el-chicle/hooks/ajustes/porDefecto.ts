// Valores de serie. No hace falta editar este archivo: se cambian con /chicle o en ~/.claude/estira-el-chicle.json (ver README).
import { IDIOMAS, type Lengua } from '../idiomas'
import { AYUDANTES } from './ayudantes'
import { FAMILIAS } from './esquema'
import type { Ajustes, Esfuerzos, Modo } from './tipos'

const ESFUERZOS_DE: Record<Modo, Esfuerzos> = {
  maximo: { ligero: 'low', normal: 'low', dificil: 'medium', muyDificil: 'high' },
  normal: { ligero: 'low', normal: 'medium', dificil: 'high', muyDificil: 'xhigh' },
  minimo: { ligero: 'medium', normal: 'high', dificil: 'xhigh', muyDificil: 'xhigh' },
}

export function porDefecto(lengua: Lengua, ahorro: Modo = 'normal'): Ajustes {
  const { textos, ordenes, reglas, ayudantes } = IDIOMAS[lengua]
  const maximo = ahorro === 'maximo'
  return {
    ahorro,
    ...(maximo && { delicado: porDefecto(lengua) }),
    limite: { justo: 80, ritmoDesde: 40, tiempoDesde: 10, sobrado: 50 },
    idioma: 'auto',
    lengua,
    conversacion: { modelo: maximo ? 'haiku' : 'sonnet' },
    esfuerzo: Object.fromEntries(FAMILIAS.map(f => [f, { ...ESFUERZOS_DE[ahorro] }])) as Ajustes['esfuerzo'],
    fijo: {},
    max: false,
    modelosCaros: maximo ? ['opus', 'fable', 'sonnet'] : ['opus', 'fable'],
    funciones: {
      cambiarModelo: true,
      ajustarEsfuerzo: true,
      cambiarSelector: true,
      lineaEstado: true,
      boton: true,
      botonResumen: true,
      avisoUltracode: !maximo,
      limiteContexto: true,
      ayudantes: true,
      ayudantesDeSerie: true,
      avisoLimite: true,
      valorarConModelo: true,
      avisoPasos: true,
      reglas: true,
      comprobarActualizaciones: true,
    },
    ordenes,
    palabras: { usarLasDeSerie: true, delicado: [], dificil: [] },
    textos,
    // Al pasar de «avisarDesde» tokens sale el botón de resumen; al llegar a «resumirAl» la conversación se resume sola.
    resumenes: { avisarDesde: 120_000, resumirAl: 250_000, carpeta: '~/resumenes-claude' },
    ayudantes: {
      scout: { ...AYUDANTES.scout, ...ayudantes.scout },
      builder: { ...AYUDANTES.builder, ...ayudantes.builder },
      arquitecto: { ...AYUDANTES.arquitecto, ...ayudantes.arquitecto, ...(maximo && { modelo: 'sonnet' }) },
    },
    reglas,
  }
}
