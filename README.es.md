<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center">
  <img src="assets/cabecera.svg" alt="EstiraElChicle para Claude: más Claude con el mismo plan" width="100%">
</p>

<p align="center">El plugin de Claude, hecho por Claude y afinado por una persona con la suscripción de 20 $ que no quiere ver "has llegado al límite" antes de merendar.</p>

<p align="center">
  <img src="assets/insignia-version.svg" alt="versión 2.4.8 beta">
  <a href="LICENSE"><img src="assets/insignia-licencia.svg" alt="licencia Apache 2.0"></a>
  <img src="assets/insignia-pruebas.svg" alt="117 pruebas superadas">
</p>

<p align="center"><b>Un plugin para Claude Code que ahorra tokens y estira tus límites de uso: el modelo fuerte solo donde hace falta.</b><br>
Funciona nada más instalarlo y todo se puede cambiar.</p>

> **Beta.** Se va mejorando poco a poco, todo el rato. Puede fallar: si algo no te cuadra o se te ocurre una mejora, [déjame una sugerencia](https://github.com/THEALEXISYT/estira-el-chicle/issues/new).

## Instalación

Un solo paso, en una conversación de Claude Code (2.1.275 o posterior):

```
/plugin install estira-el-chicle --marketplace THEALEXISYT/estira-el-chicle
```

¿Tenías instalada una versión anterior con otro nombre? Desinstálala antes para que no actúen las dos.

## Actualizaciones

Al empezar una sesión, como mucho una vez cada 24 horas, el plugin pide a GitHub un archivo público: [`plugin.json`](https://raw.githubusercontent.com/THEALEXISYT/estira-el-chicle/main/estira-el-chicle/.claude-plugin/plugin.json). Solo lee de él el número de versión. La petición no lleva datos tuyos (GitHub ve, como en cualquier visita, tu dirección IP).

Si hay versión nueva, lo avisa encima del cuadro de texto, con los botones «Actualizar» y «Ocultar» (no vuelve a insistir con esa versión). Nada se actualiza solo. Al pulsar «Actualizar», o al escribir `/chicle actualizar`, ejecuta en tu equipo:

```
claude plugin marketplace update <marketplace>
claude plugin update estira-el-chicle@<marketplace>
```

La versión nueva se aplica al reiniciar Claude Code. Si falla, o si no lo instalaste desde un marketplace (cuenta de claude.ai, `--plugin-dir`), te dice cómo hacerlo a mano. Para apagar la comprobación: `/chicle funcion comprobarActualizaciones off` (`/chicle actualizar` sigue comprobando cuando tú lo pides).

## Qué hace

<p align="center">
  <img src="assets/captura-linea.png" alt="Línea de estado real en la app de Claude" width="778">
  <br><sub>La línea en la app, con «Minimizar» y «Quitar».</sub>
</p>

| Función | En pocas palabras |
|:-:|---|
| <img src="assets/icono-modelo.svg" width="40" alt=""><br>**Modelo según la tarea** | Las conversaciones con un modelo caro pasan a Sonnet. Haiku, si lo habías elegido, se respeta. |
| <img src="assets/icono-esfuerzo.svg" width="40" alt=""><br>**Esfuerzo a medida** | Cuatro niveles según cada mensaje: bajo, medio, alto y muy alto. `max` si tú lo pides, o si algo sigue fallando, con `/chicle max on`. |
| <img src="assets/icono-linea.svg" width="40" alt=""><br>**Línea y botón** | Encima del cuadro de texto ves si está activado y qué modelo ha contestado de verdad. Un botón lo pausa. |
| <img src="assets/icono-ayudantes.svg" width="40" alt=""><br>**Ayudantes** | `scout` busca, `builder` implementa y `arquitecto` decide lo difícil. |
| <img src="assets/icono-resumen.svg" width="40" alt=""><br>**Resumen para seguir en otra** | En conversaciones largas, un botón guarda el estado y te da el texto para continuar. |
| <img src="assets/icono-linea.svg" width="40" alt=""><br>**Aviso de ultracode** | En un encargo muy grande te avisa una vez. No lo activa. |
| <img src="assets/icono-ajustes.svg" width="40" alt=""><br>**A tu manera** | Con `/chicle` o en un solo archivo. En español o en inglés. |

<p align="center">
  <img src="assets/reparto.svg" alt="Reparto de tareas entre la conversación y los ayudantes scout, builder y arquitecto" width="100%">
</p>

<p align="center">
  <img src="assets/ilustracion.svg" alt="Ilustración de la línea de estado y los botones sobre el cuadro de texto" width="100%">
</p>

## Antes y después

| | Sin el plugin | Con EstiraElChicle |
|---|---|---|
| Modelo | El que esté puesto, para todo | Sonnet de normal; Opus cuando se le encarga algo difícil |
| Buscar en muchos archivos | Lo hace la conversación | Lo puede hacer `scout`, con Haiku |
| Tema delicado | Depende de que te acuerdes | Sube el esfuerzo solo |
| Un «gracias» | Con el esfuerzo que hubiera | Esfuerzo bajo |
| Conversación muy larga | Sigue creciendo | Se resume a los 250.000 tokens y puedes saltar a otra |

## El comando /chicle

Sin nada detrás enseña cómo está todo. También admite las palabras en inglés (`save`, `lock`, `model`, `effort`, `agent`, `feature`, `language`).

| Escribe | Qué hace |
|---|---|
| `/chicle ahorro maximo` / `normal` / `minimo` | Modo de ahorro |
| `/chicle modelo sonnet` | Modelo de las conversaciones |
| `/chicle esfuerzo opus medium high` | Esfuerzo normal y difícil de un modelo |
| `/chicle esfuerzo opus muy-dificil high` | Un nivel suelto: `ligero`, `normal`, `dificil` o `muy-dificil` |
| `/chicle fijo sonnet medio` | Ese modelo siempre con ese esfuerzo |
| `/chicle auto` | Vuelve al automático |
| `/chicle max on` / `off` | Permite `max` (gasta mucho) |
| `/chicle ayudante scout sonnet low` / `scout off` | Cambia o quita un ayudante |
| `/chicle funcion boton off` | Apaga o enciende una función |
| `/chicle idioma es` / `en` / `auto` | Idioma |
| `/chicle linea mini` | Minimiza la línea (`oculta` la quita, `entera` la devuelve) |
| `/chicle actualizar` | Comprueba si hay versión nueva y la instala |
| `/chicle reset` | Vuelve a lo de serie; conserva tus textos, palabras, órdenes, reglas y ayudantes propios |

Guarda solo lo que cambias en `~/.claude/estira-el-chicle.json` y lo aplica desde la próxima respuesta. Si el archivo no es un JSON válido, no lo toca y lo dice. Apagar `limiteContexto` necesita abrir una sesión nueva.

## Uso

No hay que hacer nada: escribe como siempre.

| Quieres | Haz |
|---|---|
| Usar el modelo que habías elegido | Escribe `forzar` en una línea aparte o seguido de puntuación («Forzar: revisa este contrato»), o pulsa el botón |
| Volver a estirar | Escribe `ahorrar` o pulsa «Activar ahorro» |
| Elegir tú a mitad de conversación | Cambia el modelo o el esfuerzo a mano: se respeta |
| Quitarlo | Desactiva o desinstala el plugin |

Las conversaciones que lanza un script usan siempre el modelo elegido. En la app de escritorio, el plugin cambia también el selector con la herramienta de la propia app, solo en los modos automático y sin permisos.

Funciona en la pestaña Code de la app de escritorio, en la terminal y en los editores, con una versión reciente de Claude Code. En el chat normal no actúa.

### Seguir en otra conversación

Cuando una conversación pasa de 120.000 tokens aparece «Guardar resumen para seguir en otra». Claude guarda el resumen en `~/resumenes-claude/`, anota al principio de qué conversación viene (lo que se sepa: identificador, título, carpeta, fecha e historial) y termina con un bloque para copiar en otra conversación o agente. Ejemplo inventado:

```
Lee el resumen en /home/ana/resumenes-claude/tienda-ejemplo.md y sigue ese trabajo.
Viene de:
- Conversación de origen: «Tienda de ejemplo» (identificador 0000-ejemplo)
- Carpeta del proyecto: /home/ana/proyectos/tienda-ejemplo
- Fecha del resumen: 2026-12-23
- Historial completo: /home/ana/.claude/projects/tienda-ejemplo/0000-ejemplo.jsonl
Solo si te falta algo, búscalo en el historial completo (por palabras clave; es grande, no lo leas entero).
Antes de actuar, comprueba lo que pueda haber cambiado (rama, PR, versión desplegada).
Siguiente paso: probar el formulario de pedidos.
```

## Preguntas frecuentes

**¿Cuánto ahorro?** Depende del trabajo. Esta es una primera vista aproximada, sacada del historial real de una sola persona (30 de diciembre de 2026):

| | Sin el plugin | Con el plugin |
|---|---:|---:|
| Sesiones | 47 | 17 |
| Mensajes | 1622 | 618 |
| Coste estimado por mensaje | 0,61 $ | 0,24 $ (60 % menos) |
| Coste estimado por respuesta | 0,099 $ | 0,041 $ (58 % menos) |

No es una prueba: son tareas distintas, «con» es apenas una semana, buena parte dedicada a desarrollar el propio plugin, y el coste es a tarifa de API, no el porcentaje del límite. Cada ayudante tiene además su propio gasto de arranque: para tareas pequeñas puede no compensar. Para ver tus propias cifras sin gastar límite: `python3 medicion/uso.py`.

**¿Cómo se reparte en el uso real?** Desde que salió la 2.4.7 (del 28 al 30 de diciembre de 2026, con 2.4.7 y 2.4.8), en el historial de una sola persona:

| Dato | Valor |
|---|---:|
| Conversaciones | 11 |
| Mensajes | 324 |
| Pasos del modelo en la conversación | 1389 |
| Entrada releída desde caché | 97,9 % |
| Contexto por paso (mediana) | 137.500 tokens |
| Mensajes en esfuerzo bajo / medio / alto / muy alto | 28 % / 60 % / 11 % / 1 mensaje |

Es uso real, no una prueba controlada: no hay con qué compararlo y no mide ahorro. No incluye los pasos de los ayudantes.

**¿Por qué casi siempre sale Sonnet?** Es lo previsto: Sonnet hace el trabajo normal y lo que cambia es el esfuerzo. Opus entra cuando se le encarga algo difícil al ayudante `arquitecto`; en la comparativa fue el 2 % de las respuestas y el 11 % del coste.

**¿Cómo lo actualizo?** Cuando hay versión nueva aparece un aviso con el botón «Actualizar»; también vale `/chicle actualizar`. Después, reinicia Claude Code (ver [Actualizaciones](#actualizaciones)).

**¿Puedo quitar la línea o los botones?** Sí: «Minimizar» la deja en lo mínimo y «Quitar» la oculta.

**¿Cuánto cuesta?** Nada: es gratis y de código abierto (ver [Autor y licencia](#autor-y-licencia)). Sigues gastando el límite de tu plan de Claude como siempre.

**¿Qué necesito?** Claude Code 2.1.275 o posterior. Funciona en la pestaña Code de la app de escritorio, en la terminal y en los editores. En el chat normal no actúa.

**¿Funciona en Windows?** Sí. Se ha usado en Windows con la 2.4.6 y lo que falló se corrigió en la 2.4.7; las versiones posteriores aún no se han probado allí. Si ves algo raro, cuéntalo en las [incidencias](https://github.com/THEALEXISYT/estira-el-chicle/issues/new/choose).

**Lo he instalado, ¿tengo que hacer algo?** No. Abre una conversación nueva y escribe como siempre. Encima del cuadro de texto verás si está activado y qué modelo ha contestado.

**¿Cómo sé que está funcionando?** Por esa línea. `/chicle` enseña además el modo, los ajustes y el uso de tu límite.

**Había elegido Opus y me contesta Sonnet.** Es el ahorro. Escribe `forzar` en una línea aparte o seguido de puntuación («Forzar: revisa esto»), o pulsa el botón, y usará el que tenías. Con `ahorrar` vuelve.

**¿Cambia de modelo o esfuerzo a mitad de una respuesta?** Los mensajes que envías mientras Claude trabaja no cambian el esfuerzo en curso, salvo las órdenes `forzar`, `ahorrar` y `esfuerzo máximo`.

**¿Cómo elige el esfuerzo?** Por lo que pide cada mensaje: charla en bajo, un cambio claro en medio, un análisis en alto y una auditoría o migración completa en muy alto. Más en [la guía](USER_GUIDE.es.md#cómo-decide-el-esfuerzo).

**¿Valorar cada mensaje también gasta?** Sí, un poco: es una consulta pequeña a Haiku por mensaje (los saludos y los «gracias» no la hacen). Lee tu mensaje, el final de la última respuesta y un resumen del proyecto. Se apaga con `/chicle funcion valorarConModelo off` y entonces deciden las palabras.

**Se ha quedado corto de esfuerzo.** Dile que lo analice a fondo, cambia el esfuerzo a mano (se respeta) o escribe `esfuerzo máximo` en una línea aparte para ese encargo. También puedes fijarlo: `/chicle fijo sonnet medio`.

**¿Usa `max` o ultracode por su cuenta?** No. `max` solo si lo pides o si lo permites con `/chicle max on`. Con ultracode solo avisa; no lo activa.

**¿Gasta menos un ayudante?** Arranca casi vacío, así que compensa cuando hay mucho que leer o muchos pasos. Para una tarea pequeña puede salir más caro.

**¿Qué pasa en las conversaciones muy largas?** A los 120.000 tokens sale un botón para guardar un resumen y seguir en otra; a los 250.000 la conversación se resume. Ambas cifras se cambian en los ajustes (`resumenes`).

**¿Dónde se guardan los resúmenes y los ajustes?** Los resúmenes en `~/resumenes-claude/` y los ajustes en `~/.claude/estira-el-chicle.json`, los dos en tu equipo.

**¿Cómo vuelvo a los ajustes de serie?** Con `/chicle reset`. Conserva tus textos, palabras, órdenes, reglas y ayudantes propios.

**¿Cómo lo desinstalo?** Desactívalo o desinstálalo desde `/plugin`. Los resúmenes y el archivo de ajustes se quedan en tu equipo; bórralos a mano si no los quieres.

**¿Baja la calidad?** Un modelo más ligero puede quedarse corto en algunas tareas. Para eso están `arquitecto`, el esfuerzo alto en lo delicado y la orden `forzar`.

**¿Y si escribo en otro idioma?** Hay español e inglés. Con `auto` se usa el idioma que tengas puesto en Claude Code o en el sistema; si no se reconoce, español. Las palabras que detectan lo difícil y lo delicado valen en los dos; las órdenes (`forzar` o `force`) van con el idioma.

**¿Envía mis datos a algún sitio?** No. El plugin hace una sola petición de red propia, para saber si hay versión nueva (ver [Actualizaciones](#actualizaciones)), y no lleva ningún dato tuyo. Tus mensajes van a Claude como siempre, y los ayudantes pueden usar la búsqueda web de Claude Code si su encargo lo pide.

**La línea me sale dos veces.** Tienes activa también una versión antigua (por ejemplo `ahorro`): desactívala o desinstálala y abre una conversación nueva.

**No se aplica mi cambio.** Abre una conversación nueva y mira el aviso: suele ser una coma o unas comillas.

## Más

[Guía de uso](USER_GUIDE.es.md): [cómo decide el esfuerzo](USER_GUIDE.es.md#cómo-decide-el-esfuerzo) · [automático o fijo](USER_GUIDE.es.md#automático-o-fijo) · [modos de ahorro](USER_GUIDE.es.md#modos-de-ahorro-y-aviso-del-límite) · [personalizar](USER_GUIDE.es.md#personalizar) · [precios](USER_GUIDE.es.md#precios-como-referencia)

[Historial de cambios](CHANGELOG.md) · [Dejar una sugerencia](https://github.com/THEALEXISYT/estira-el-chicle/issues/new/choose)

## Novedades

Está en **beta** y se mejora poco a poco.

- **2.4.8 beta:** aviso de versión nueva con botón «Actualizar»; «ya», «listo» o «hecho» mantienen el esfuerzo.
- **2.4.7 beta:** el esfuerzo ya no sube ni baja solo con mensajes automáticos o enviados a media tarea; `builder` trabaja en medio.
- **2.4 beta:** en automático, los ayudantes también suben y bajan de nivel según la tarea.
- **2.3 beta:** esfuerzo fijo por modelo o automático (`/chicle fijo`, `/chicle auto`), recomendación de máximo o ultracode en encargos muy grandes.
- **2.2:** modos de ahorro y aviso cuando el límite va justo.
- **2.1:** cuatro niveles de esfuerzo, comando `/chicle`, español e inglés.

¿Ideas o fallos? [Abre una sugerencia](https://github.com/THEALEXISYT/estira-el-chicle/issues/new).

## Autor y licencia

Creado por [THEALEXISYT](https://github.com/THEALEXISYT). Licencia [Apache 2.0](LICENSE): puedes usarlo, modificarlo y compartirlo, pero debes conservar la licencia y el archivo [NOTICE](NOTICE) con la autoría, e indicar qué has cambiado. El proyecto original es https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.
