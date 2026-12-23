// Valores de serie. No hace falta editar este archivo: se cambian desde ~/.claude/estira-el-chicle.json (ver README).
import { AYUDANTES } from './ayudantes'
import { REGLAS } from './reglas'
import type { Ajustes } from './tipos'

// Huecos: {carpeta}, {origen} (de qué conversación viene), {consultaHistorial} y {promptContinuar} (el bloque de abajo).
const RESUMEN = [
  'Guarda un resumen de esta conversación para seguir en una nueva sin releer nada. Hazlo en un solo paso y con lo que ya sabes, sin volver a abrir archivos ni avanzar tareas.',
  'Archivo: {carpeta}/<tema>.md (crea la carpeta si no existe; si ya hay uno de este tema, actualízalo). Máximo 80 líneas.',
  'Debe empezar con este bloque, copiado tal cual:',
  '## De dónde viene',
  '{origen}',
  'Después:',
  '- Objetivo y estado actual, con rama, PR y versión desplegada si los hay.',
  '- Mapa de archivos: ruta completa y para qué sirve cada uno importante. Avisa si algo solo está en la carpeta de esta conversación, porque se borra con ella.',
  '- Decisiones tomadas y por qué, y lo que he pedido que no se toque.',
  '- Cómo se prueba, qué falta por probar, siguientes pasos y preguntas sin contestar.',
  'Sin contraseñas, claves ni datos personales.',
  'Al acabar, termina tu respuesta con este bloque de código, listo para copiar en otra conversación u otro agente. Completa solo lo que va entre <>, con la ruta completa del archivo:',
  '```',
  '{promptContinuar}',
  '```',
].join('\n')

const CONTINUAR = [
  'Lee el resumen en <ruta completa del resumen> y sigue ese trabajo.',
  'Viene de:',
  '{origen}',
  '{consultaHistorial}',
  'Antes de actuar, comprueba lo que pueda haber cambiado (rama, PR, versión desplegada).',
  'Siguiente paso: <el siguiente paso, en una frase>',
].join('\n')

export const POR_DEFECTO: Ajustes = {
  conversacion: { modelo: 'sonnet', esfuerzo: 'medium', esfuerzoDificil: 'high' },
  modelosCaros: ['opus', 'fable'],
  funciones: {
    cambiarModelo: true,
    ajustarEsfuerzo: true,
    cambiarSelector: true,
    lineaEstado: true,
    boton: true,
    botonResumen: true,
    limiteContexto: true,
    ayudantes: true,
    ayudantesDeSerie: true,
    reglas: true,
  },
  ordenes: { forzar: 'forzar', ahorrar: 'ahorrar' },
  palabras: { usarLasDeSerie: true, delicado: [], dificil: [] },
  textos: {
    activado: 'Ahorro activado',
    enPausa: 'Ahorro en pausa',
    motivoForzado: 'lo has forzado',
    motivoAMano: 'modelo elegido a mano',
    botonPausar: 'Pausar ahorro',
    botonVolver: 'Volver a {modelo}',
    botonActivar: 'Activar ahorro',
    botonResumen: 'Guardar resumen para seguir en otra',
    aviso: 'Esta conversación va con {modelo} en esfuerzo {esfuerzo} para gastar menos. Si quieres el modelo que habías elegido, escribe «{forzar}».',
    vuelta: 'Esta conversación vuelve al modelo que habías elegido.',
    pedirResumen: RESUMEN,
    promptContinuar: CONTINUAR,
  },
  // Al pasar de «avisarDesde» tokens sale el botón de resumen; al llegar a «resumirAl» la conversación se resume sola.
  resumenes: { avisarDesde: 120_000, resumirAl: 200_000, carpeta: '~/resumenes-claude' },
  ayudantes: AYUDANTES,
  reglas: REGLAS,
}
