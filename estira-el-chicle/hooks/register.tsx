// Solo conecta los eventos de Claude Code. Las decisiones están en logica/ y el acceso a la sesión en sesion/.
import type { Register } from 'claude-code'
import type { Nivel, Visto } from '../types'
import { IDIOMAS } from './idiomas'
import { esCaro, igual, mismo, paraMarcha } from './logica/niveles'
import { huecos, instrucciones, nombreAgente, nombreEsfuerzo, nombreModelo } from './logica/presentacion'
import { rellena } from './logica/texto'
import { ajustesActuales, cargaAjustes } from './sesion/ajustes'
import { alDia, limita, nivelAyudante, registraAyudantes } from './sesion/arranque'
import { chicle, COMANDO, registraComando } from './sesion/chicle'
import { aplica, reescribe } from './sesion/comandos'
import { daPorConsultado, decide, decision, porConsultar } from './sesion/decision'
import { avisoActual } from './sesion/limite'
import { leeLinea } from './sesion/linea'
import { eleccionActual, ensena, memoria, recuerda, vistoActual } from './sesion/memoria'
import { avisoPasos } from './sesion/pasos'
import { ajustado, sincroniza, toca, via } from './sesion/selector'
import { alArrancar } from './sesion/version'
import { banda } from './vista/banda'

// Agentes de serie que usan el modelo de la conversación.
const HEREDAN = ['general-purpose', 'Explore', 'Plan', 'claude']
// Lo que envía la persona. Lo demás (avisos de tareas, de otras sesiones o de la app) es automático.
// 'unclassified' cuenta como suyo: así llega un mensaje cuyo origen el motor no puede atestiguar.
const DE_LA_PERSONA = ['composer', 'bridge', 'sdk', 'unclassified']

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const ajustes = await cargaAjustes($)
    if (ajustes.funciones.limiteContexto) await limita($, ajustes.resumenes.resumirAl)
    await registraAyudantes($, ajustes)
    await registraComando($, ajustes)
    // Con un temporizador, para que ni la red ni el disco retrasen el arranque.
    if (e.isInteractive) $.clock.after(1, () => alArrancar($, ajustes))
    return next(e)
  })

  // La respuesta es para la persona: no se le envía al modelo.
  on('command.run', { command: COMANDO }, async ($, e) => ({ text: await chicle($, e.args), isTextDisplayOnly: true as const }))

  // Solo se anota el título, para el resumen.
  on('classic.SessionStart', (_, e, next) => {
    memoria.titulo = e.session_title
    return next(e)
  })
  on('classic.UserPromptSubmit', (_, e, next) => {
    memoria.titulo = e.session_title
    return next(e)
  })

  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    const ajustes = await ajustesActuales($)
    if (!ajustes.funciones.reglas || e.traits.includes('bare')) return r
    const text = instrucciones(ajustes, $.plugin.name)
    return text ? { sections: [...r.sections, { id: `${$.plugin.name}:reglas`, text, scope: 'session' as const }] } : r
  })

  on('prompt.submit', async ($, e, next) => {
    const suyo = DE_LA_PERSONA.includes(e.origin.kind)
    // Un automático no cambia nada, salvo que sea el primer mensaje de la sesión.
    const arranque = !suyo && e.turnId === undefined && (await eleccionActual($))?.marcha === undefined
    if (e.isMeta && !arranque) return next(e)
    await alDia($, await ajustesActuales($))
    // Con turnId, Claude estaba trabajando cuando se envió.
    const aMedias = suyo && e.turnId !== undefined
    const { ultracode, nota } = await decide($, suyo || arranque ? e.text : undefined, arranque ? 'arranque' : aMedias ? 'aMedias' : undefined)
    const sigue = !suyo || aMedias
    const { modelo, esfuerzo, original, largo, agentes } = memoria.enPantalla
    const d = await decision($)
    await ensena($, { ...d, ...(modelo && { modelo, esfuerzo }), ...(d.modo === 'estirado' && original && { original }), ...(largo && { largo }), ...(sigue && agentes && { agentes }), ...((ultracode || (sigue && memoria.enPantalla.ultracode)) && { ultracode: true }) })
    return next(nota ? { ...e, context: [...(e.context ?? []), nota] } : e)
  })

  on('turn.step', async function* ($, e, next) {
    const ajustes = await ajustesActuales($)
    const guardado = await eleccionActual($)
    const ahora: Nivel = { modelo: e.model, esfuerzo: e.effort }

    if (e.agentId !== undefined) {
      const tipo = (await $.agent.list()).find(a => a.id === e.agentId)?.type ?? IDIOMAS[ajustes.lengua].linea.agente
      // Una bifurcación relee toda la conversación con el modelo de la sesión, que en la primera respuesta aún es el caro.
      // Se parte del esfuerzo que eligió la persona: el actual puede ser el bajo que puso el plugin.
      const estirado = guardado?.modo === 'estirado'
      const nivel = estirado ? nivelAyudante($.plugin.name, ajustes, tipo, e.agentId, e.effort) : undefined
      const suyo = estirado && tipo === 'fork' ? ajustado({ ...ahora, esfuerzo: guardado.original?.esfuerzo ?? ahora.esfuerzo }, ajustes) : nivel ? { ...ahora, esfuerzo: nivel } : ahora
      const con = IDIOMAS[ajustes.lengua].linea.con(nombreAgente(tipo, ajustes), nombreModelo(suyo.modelo))
      const quien = nivel ? `${con} (${nombreEsfuerzo(nivel, ajustes)})` : con
      const { agentes = [] } = memoria.enPantalla
      if (!agentes.includes(quien)) await ensena($, { ...memoria.enPantalla, agentes: [...agentes, quien] })
      return yield* next(igual(suyo, ahora) ? e : { ...e, model: suyo.modelo, effort: suyo.esfuerzo })
    }

    memoria.paso = e.index + 1
    const usa = await toca($, ajustes, guardado, ahora, e.index === 0)
    await sincroniza($, ajustes, usa)
    const d = await decision($)
    const original = d.modo === 'estirado' ? (memoria.deAntes ?? ahora).modelo : undefined
    const { modelo: visto, largo: eraLargo, agentes, ultracode } = memoria.enPantalla
    // Con un alias («sonnet») se deja el nombre completo que ya se veía.
    const modelo = visto?.includes(usa.modelo) ? visto : usa.modelo
    await ensena($, { ...d, modelo, esfuerzo: usa.esfuerzo, ...(original && { original }), ...(eraLargo && { largo: true }), ...(agentes && { agentes }), ...(ultracode && { ultracode }) })

    const r = yield* next(igual(usa, ahora) ? e : { ...e, model: usa.modelo, effort: usa.esfuerzo })
    if (!r.usage) return r
    // El modelo que ha contestado, según el servidor.
    const { input_tokens, cache_read_input_tokens, cache_creation_input_tokens, model } = r.usage
    memoria.contexto = input_tokens + cache_read_input_tokens + cache_creation_input_tokens
    const largo = memoria.contexto > ajustes.resumenes.avisarDesde
    if (model !== memoria.enPantalla.modelo || largo !== !!memoria.enPantalla.largo) {
      const { largo: _, ...resto } = memoria.enPantalla
      await ensena($, { ...resto, modelo: model, ...(largo && { largo }) })
    }
    // La primera vez, el nombre completo del modelo llega con la respuesta.
    const alias = paraMarcha(ajustes, memoria.marcha).conversacion.modelo
    if (usa.modelo === alias && model !== alias && mismo(alias, model)) {
      memoria.completo = model
      await sincroniza($, ajustes, { ...usa, modelo: model })
    }
    return r
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const vista = await leeLinea($)
    if (vista === 'oculta') return next(e)
    const ajustes = await ajustesActuales($)
    const v: Visto = (await vistoActual($)) ?? (await decision($))
    return banda($, $.ui.resolve(e), ajustes, v, await avisoActual($, ajustes), vista) ?? next(e)
  })

  // El límite se ha movido: la línea puede tener que avisar.
  on('session.measure', ($, e, next) => {
    if (e.changed.includes('rateLimits')) $.ui.invalidate('ui.render')
    return next(e)
  })

  // En lo muy difícil, Opus delimita antes del primer cambio. Se para una sola vez: si Claude insiste, sigue adelante.
  on('tool.call', { tool: ['Edit', 'Write', 'NotebookEdit'] }, async ($, e, next) => {
    const agente = e.agentId === undefined ? await porConsultar($) : undefined
    if (!agente) return next(e)
    await daPorConsultado($)
    return { deny: IDIOMAS[(await ajustesActuales($)).lengua].antesConsulta.replace('{agente}', agente) }
  })

  on('classic.PostToolBatch', async ($, e, next) => {
    const r = await next(e)
    const aviso = e.agent_id === undefined ? await avisoPasos($) : undefined
    return aviso ? { ...r, additionalContext: [...(r.additionalContext ?? []), aviso] } : r
  })

  on('agent.spawn', async ($, e, next) => {
    if (e.subagentType.split(':').pop() === 'arquitecto') await daPorConsultado($)
    const { funciones, modelosCaros, conversacion } = paraMarcha(await ajustesActuales($), memoria.marcha)
    const baja =
      funciones.ayudantesDeSerie &&
      funciones.cambiarModelo &&
      (await eleccionActual($))?.modo === 'estirado' &&
      e.model === undefined &&
      HEREDAN.includes(e.subagentType) &&
      esCaro(e.parentModel, modelosCaros)
    return next(baja ? { ...e, model: conversacion.modelo } : e)
  })

  on('turn.complete', async ($, e, next) => {
    const r = await next(e)
    const { pendiente, intentado } = memoria
    if (e.agentId !== undefined || e.reason !== 'answer' || pendiente === undefined) return r
    const ajustes = await ajustesActuales($)
    const el = await eleccionActual($)
    if (!ajustes.funciones.cambiarSelector || el === undefined || intentado.has(el.modo) || (await via($)) !== 'comandos') return r
    intentado.add(el.modo)
    const aviso = el.modo === 'elegido' ? ajustes.textos.vuelta : el.avisado ? '' : rellena(ajustes.textos.aviso, huecos(ajustes))
    if (el.modo === 'estirado') await recuerda($, { ...el, avisado: true })
    $.clock.after(1, () => aplica($, pendiente.meta, pendiente.desde, aviso))
    return r
  })

  on('session.append', { door: 'command' }, ($, e, next) => reescribe($, e, next))
}
