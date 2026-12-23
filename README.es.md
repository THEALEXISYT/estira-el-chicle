<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

<p align="center">
  <img src="assets/cabecera.svg" alt="EstiraElChicle para Claude: más Claude con el mismo plan" width="100%">
</p>

<p align="center">El plugin de Claude, hecho por Claude y afinado por una persona con la suscripción de 20 $ que no quiere ver "has llegado al límite" antes de merendar.</p>

<p align="center">
  <img src="assets/insignia-version.svg" alt="versión 2.4 beta">
  <a href="LICENSE"><img src="assets/insignia-licencia.svg" alt="licencia Apache 2.0"></a>
  <img src="assets/insignia-pruebas.svg" alt="80 pruebas superadas">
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

## Qué hace

| Función | En pocas palabras |
|:-:|---|
| <img src="assets/icono-modelo.svg" width="40" alt=""><br>**Modelo según la tarea** | Las conversaciones con un modelo caro pasan a Sonnet. Haiku, si lo habías elegido, se respeta. |
| <img src="assets/icono-esfuerzo.svg" width="40" alt=""><br>**Esfuerzo a medida** | Cuatro niveles según cada mensaje: bajo, medio, alto y muy alto. `max` solo si tú lo pides. |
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
| Conversación muy larga | Sigue creciendo | Se resume a los 200.000 tokens y puedes saltar a otra |

## Cómo decide el esfuerzo

| Nivel | Cuándo | Haiku | Sonnet | Opus | Fable |
|---|---|:-:|:-:|:-:|:-:|
| Ligero | Saludo, gracias o una pregunta mínima | `low` | `low` | `low` | `low` |
| Normal | Lo habitual, y siempre que haya duda | `medium` | `medium` | `medium` | `medium` |
| Difícil | Algo no funciona, pides análisis a fondo, tarea técnica o tema delicado | `high` | `high` | `high` | `high` |
| Muy difícil | Se juntan dos señales, o sigue fallando estando ya en difícil | `xhigh` | `xhigh` | `xhigh` | `xhigh` |

Para que no vaya saltando:

- Sube en el acto. Baja un solo escalón y tras dos mensajes tranquilos seguidos.
- «Sí», «vale», «sigue» o «hazlo» mantienen el nivel.
- Lo delicado (datos personales, pagos, nóminas, migraciones, servidores de producción, borrados y contraseñas) deja la conversación en difícil como mínimo.
- No cuenta lo que va en bloques de código, las líneas de un registro ni los textos largos pegados.
- El esfuerzo que tú habías elegido en bajo se respeta, igual que lo que cambies a mano o con `forzar`.

**`max`** gasta mucho y nunca sale solo. Para pedirlo en un encargo, escribe `esfuerzo máximo` en una línea aparte o seguido de puntuación. Para usarlo en todo lo muy difícil, `/chicle max on`.

**Ultracode.** Si el encargo es muy grande (auditar o migrar un proyecto entero, muchas cosas a la vez), sale un aviso bajo la línea. También recuerda que puedes pedir `esfuerzo máximo`. El plugin no activa ninguno de los dos: si quieres ultracode y tu cuenta lo tiene, escribe `/effort ultracode`. Gasta mucho más. El aviso se apaga con `/chicle funcion avisoUltracode off`.

La detección es por palabras, sencilla y previsible: alguna vez no acertará. Sin el nivel de esfuerzo fijado por mensaje, cambiar de nivel obliga a reescribir la caché, y por eso se baja despacio.

## Automático o fijo

De serie va en **automático**: el esfuerzo sale de la tabla de arriba según lo que pidas. Si lo prefieres, fija el de cada modelo y combínalos como quieras:

```
/chicle fijo sonnet medio haiku bajo
```

Sonnet irá siempre en medio y Haiku en bajo, tanto en la conversación como en los ayudantes. Los modelos que no fijes siguen en automático. Para volver atrás, `/chicle auto` (todos) o `/chicle auto sonnet` (uno). El modelo de la conversación se elige aparte, con `/chicle modelo`.

| Quieres | Haz esto |
|---|---|
| No tocar nada | Instálalo y ya |
| Dejar uno puesto y olvidarte | `/chicle modelo sonnet` y `/chicle fijo sonnet medio` |
| Fijar unos y dejar otros solos | `/chicle fijo haiku bajo` |
| Volver a que decida solo | `/chicle auto` |

Dos excepciones, para que no salga caro el ahorro: en lo delicado, un fijo bajo no rebaja lo que saldría en automático; y si pides `esfuerzo máximo` en un mensaje, vale en ese encargo.

En el archivo de ajustes es `"fijo": { "sonnet": "medium", "haiku": "low" }`.

### Los ayudantes también cambian

En automático, cada ayudante sigue a la tarea a su manera (modo `normal` de ahorro):

| Tarea | `scout` (Haiku) | `builder` (Sonnet) | `arquitecto` (Opus) |
|---|---|---|---|
| Sencilla | bajo | bajo | alto |
| Normal | bajo | medio | alto |
| Difícil | medio | alto | alto |
| Muy difícil | alto | extra | extra |

`scout` va un escalón por debajo (`"escalon": -1`) y `arquitecto` nunca baja de alto (`"minimo": "high"`). Si fijas un modelo o le pones `esfuerzo` a un ayudante, va siempre así. Un esfuerzo pedido al lanzarlo no se cambia.

## Modos de ahorro y aviso del límite

Elige cuánto ahorrar con `/chicle ahorro maximo`, `normal` o `minimo`:

- **Máximo ahorro:** la conversación pasa a Haiku, también si tenías Sonnet, con poco esfuerzo y ayudantes más ligeros. En una conversación delicada se queda como en Normal.
- **Normal:** el de serie, lo que cuenta esta página.
- **Más rendimiento:** sigue en Sonnet con más esfuerzo. Gasta más.

Lo que hayas puesto tú en tu archivo de ajustes manda sobre el modo.

Si el límite de 5 horas o el de 7 días va justo (al 80 %, o a un ritmo con el que no llegas), la línea te pregunta cómo seguir: **Máximo ahorro**, **Seguir así** o **Más rendimiento**. Lo que elijas vale para todas las conversaciones hasta que ese límite se renueve. El plugin nunca cambia de modo solo. `/chicle` enseña el modo, el uso de cada límite y un consejo.

Los datos del límite solo existen con suscripción y tras la primera respuesta. El aviso se apaga con `/chicle funcion avisoLimite off` y sus umbrales van en el archivo: `"limite": { "justo": 80, "ritmoDesde": 40, "tiempoDesde": 10, "sobrado": 50 }`.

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

## Personalizar

Usa `/chicle` o crea el archivo `~/.claude/estira-el-chicle.json` (en Windows, `.claude\estira-el-chicle.json` dentro de tu carpeta de usuario). Pon **solo lo que quieras cambiar**: lo demás queda como viene. Se lee al abrir una conversación, sobrevive a las actualizaciones y, si algo está mal, sale un aviso y se usa el valor de serie.

**Otros modelos y esfuerzos.** Esfuerzos válidos: `low`, `medium`, `high`, `xhigh` y `max`. Las claves `conversacion.esfuerzo` y `esfuerzoDificil` de la 2.0 siguen valiendo.

```json
{
  "idioma": "es",
  "max": false,
  "conversacion": { "modelo": "opus" },
  "esfuerzo": { "opus": { "ligero": "low", "normal": "medium", "dificil": "high", "muyDificil": "xhigh" } },
  "modelosCaros": ["fable"],
  "ayudantes": { "scout": { "modelo": "sonnet" } }
}
```

**Apagar funciones.** Estas son todas; `false` apaga cada una.

```json
{
  "funciones": {
    "cambiarModelo": true,
    "ajustarEsfuerzo": true,
    "cambiarSelector": false,
    "lineaEstado": true,
    "boton": true,
    "botonResumen": true,
    "avisoUltracode": true,
    "avisoLimite": true,
    "limiteContexto": true,
    "ayudantes": true,
    "ayudantesDeSerie": true,
    "reglas": true
  }
}
```

`ayudantesDeSerie` hace que los agentes genéricos de Claude Code usen el modelo de la conversación cuando el tuyo es caro.

**Tus órdenes y tus palabras.** Un `*` al final vale por cualquier terminación. Con `usarLasDeSerie` en `false` solo cuentan las tuyas.

```json
{
  "ordenes": { "forzar": "a tope", "ahorrar": "estira", "maximo": "echa el resto" },
  "palabras": { "usarLasDeSerie": true, "delicado": ["contrato*"], "dificil": ["no compila"] }
}
```

**Textos, ayudantes y reglas.** `false` quita un ayudante o una regla; un nombre nuevo lo añade (un ayudante nuevo necesita `descripcion` e `instrucciones`).

```json
{
  "textos": { "activado": "Chicle estirado", "enPausa": "Chicle quieto", "botonActivar": "Estirar" },
  "resumenes": { "avisarDesde": 90000, "resumirAl": 150000, "carpeta": "~/notas" },
  "ayudantes": {
    "arquitecto": false,
    "traductor": {
      "modelo": "haiku",
      "descripcion": "Traduce textos.",
      "instrucciones": "Eres traductor. Devuelve solo la traducción."
    }
  },
  "reglas": { "gasto": false, "tono": "Contesta de tú y sin tecnicismos." }
}
```

Todo lo que se puede cambiar, con sus valores de serie:

| Qué | Dónde mirar |
|---|---|
| Modelos, funciones, órdenes, textos, botones y plantillas del resumen (`textos.pedirResumen`, `textos.promptContinuar`) | [`porDefecto.ts`](estira-el-chicle/hooks/ajustes/porDefecto.ts) |
| Ayudantes (`modelo`, `esfuerzo`, `escalon`, `minimo`, `descripcion`, `cuando`, `instrucciones`, `herramientas`, `maxTurnos`, `ventana`, `sinClaudeMd`) | [`ayudantes.ts`](estira-el-chicle/hooks/ajustes/ayudantes.ts) |
| Todos los textos en cada idioma | [`es.ts`](estira-el-chicle/hooks/idiomas/es.ts) y [`en.ts`](estira-el-chicle/hooks/idiomas/en.ts) |
| Reglas de trabajo (`base`, `reparto`, `modelo`, `gasto`, `cuidado`) | [`es.ts`](estira-el-chicle/hooks/idiomas/es.ts) |

## Precios, como referencia

<p align="center">
  <img src="assets/precios.svg" alt="Precio de la API de Claude (diciembre 2026): Opus 5.6 4 y 20 dólares; Sonnet 5.6 2 y 10; Haiku 5.5 0,10 y 0,50 hasta 100.000 tokens, y 0,50 y 2,50 por encima (entrada y salida por millón de tokens)" width="100%">
</p>

Fuente: [precios oficiales](https://platform.claude.com/docs/en/about-claude/pricing). Es el precio de la API, **no** el cálculo del límite de tu plan, que Anthropic no publica así.

## Preguntas frecuentes

**¿Cuánto ahorro?** Depende del trabajo y no está medido. Cada ayudante tiene además su propio gasto de arranque: para tareas pequeñas puede no compensar.

**¿Baja la calidad?** Un modelo más ligero puede quedarse corto en algunas tareas. Para eso están `arquitecto`, el esfuerzo alto en lo delicado y la orden `forzar`.

**¿Y si escribo en otro idioma?** Hay español e inglés. Con `auto` se usa el idioma que tengas puesto en Claude Code o en el sistema; si no se reconoce, español. Las palabras que detectan lo difícil y lo delicado valen en los dos; las órdenes (`forzar` o `force`) van con el idioma.

**¿Envía mis datos a algún sitio?** El código del plugin no hace peticiones de red. Tus mensajes van a Claude como siempre, y los ayudantes pueden usar la búsqueda web de Claude Code si su encargo lo pide.

**No se aplica mi cambio.** Abre una conversación nueva y mira el aviso: suele ser una coma o unas comillas.

## Novedades

Está en **beta** y se mejora poco a poco.

- **2.4 beta:** en automático, los ayudantes también suben y bajan de nivel según la tarea.
- **2.3 beta:** esfuerzo fijo por modelo o automático (`/chicle fijo`, `/chicle auto`), recomendación de máximo o ultracode en encargos muy grandes.
- **2.2:** modos de ahorro y aviso cuando el límite va justo.
- **2.1:** cuatro niveles de esfuerzo, comando `/chicle`, español e inglés.

¿Ideas o fallos? [Abre una sugerencia](https://github.com/THEALEXISYT/estira-el-chicle/issues/new).

## Autor y licencia

Creado por [THEALEXISYT](https://github.com/THEALEXISYT). Licencia [Apache 2.0](LICENSE): puedes usarlo, modificarlo y compartirlo, pero debes conservar la licencia y el archivo [NOTICE](NOTICE) con la autoría, e indicar qué has cambiado. El proyecto original es https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.
