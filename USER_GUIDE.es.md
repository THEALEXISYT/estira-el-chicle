<p align="right"><a href="USER_GUIDE.md">English</a> · <b>Español</b></p>

# Guía de uso

Todo lo que puedes ajustar en EstiraElChicle. [Volver a la portada](README.es.md).

## Cómo decide el esfuerzo

| Nivel | Cuándo | Haiku | Sonnet | Opus | Fable |
|---|---|:-:|:-:|:-:|:-:|
| Ligero | Charla, gracias, un comentario o una pregunta corta | `low` | `low` | `low` | `low` |
| Normal | Un cambio claro, o comprobar, probar o mirar algo; y siempre que haya duda | `medium` | `medium` | `medium` | `medium` |
| Difícil | Hay que analizar de verdad, algo falla por segunda vez o se cambian datos delicados | `high` | `high` | `high` | `high` |
| Muy difícil | Auditoría, arquitectura o migración completa, o algo falla por tercera vez | `xhigh` | `xhigh` | `xhigh` | `xhigh` |

**Qué mensajes cuentan.** Los que envías con Claude parado. Los que envías mientras trabaja no cambian el esfuerzo en curso, salvo `forzar`, `ahorrar` o `esfuerzo máximo`. Los avisos automáticos (tareas, otras sesiones, la app) tampoco lo cambian; si uno arranca la sesión, se valora como mucho en alto y sin pedir consultar a `arquitecto`.

**Cómo se valora.** Haiku lee tu mensaje, el final de la última respuesta y un resumen del proyecto (nombre, carpetas de primer nivel e inicio del README), y juzga lo que pide ese mensaje:

- Vale lo que pides ahora, no lo que costó lo anterior: comprobar algo después de una auditoría va en normal.
- Un «sí» o un «sigue» vale lo que estás aceptando. «dale», «ya», «listo», «hecho», «ya está», «ya ta», «done» y «ready» mantienen el esfuerzo que había.
- Mencionar nóminas, pagos o producción no sube a difícil. Cambiar, borrar o calcular esos datos, sí.
- Si algo sigue fallando, sube: a la segunda, difícil; a la tercera, muy difícil. Al arreglarse, baja.
- No cuenta lo que va en bloques de código, las líneas de un registro ni los textos largos pegados.
- El esfuerzo que tú habías elegido en bajo se respeta, igual que lo que cambies a mano o con `forzar`.

Es una consulta pequeña por mensaje, que también gasta; los saludos y los «gracias» no la hacen. A veces se equivocará. Con `/chicle funcion valorarConModelo off`, o si Haiku no contesta, deciden las palabras: sube en el acto, baja despacio y lo delicado se queda en difícil mientras dure.

**`max`** gasta mucho y de serie no sale solo. Para pedirlo en un encargo, escribe `esfuerzo máximo` en una línea aparte o seguido de puntuación. Con `/chicle max on` sale solo si algo sigue fallando cuando ya iba en muy alto (si deciden las palabras, también con tres señales a la vez).

**Ultracode.** Si el encargo es muy grande (auditar o migrar un proyecto entero, muchas cosas a la vez), sale un aviso bajo la línea. También recuerda que puedes pedir `esfuerzo máximo`. El plugin no activa ninguno de los dos: si quieres ultracode y tu cuenta lo tiene, escribe `/effort ultracode`. Gasta mucho más. El aviso se apaga con `/chicle funcion avisoUltracode off`.

**Opus delimita, Sonnet ejecuta.** En lo muy difícil, el plugin pide que `arquitecto` (Opus) decida el plan antes de tocar nada. Si Claude se lo salta, el primer cambio de un archivo se para una vez y se lo recuerda; si insiste, sigue. La conversación continúa en Sonnet. Consultar a Opus gasta más; en ahorro `maximo` no se pide.

**Muchos pasos.** Cada paso relee toda la conversación. Cada 12 pasos con el mismo mensaje, el plugin recuerda a Claude que puede pasar lo que falta a un ayudante, que arranca casi vacío. Se apaga con `/chicle funcion avisoPasos off`.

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

En automático, `scout` y `arquitecto` siguen a la tarea; `builder` va siempre en medio (modo `normal` de ahorro):

| Tarea | `scout` (Haiku) | `builder` (Sonnet) | `arquitecto` (Opus) |
|---|---|---|---|
| Sencilla | bajo | medio | alto |
| Normal | bajo | medio | alto |
| Difícil | medio | medio | alto |
| Muy difícil | alto | medio | extra |

`scout` va un escalón por debajo (`"escalon": -1`) y `arquitecto` nunca baja de alto (`"minimo": "high"`). Si fijas un modelo o le pones `esfuerzo` a un ayudante, va siempre así. Un esfuerzo pedido al lanzarlo no se cambia.

## Modos de ahorro y aviso del límite

Elige cuánto ahorrar con `/chicle ahorro maximo`, `normal` o `minimo`:

- **Máximo ahorro:** la conversación pasa a Haiku, también si tenías Sonnet, con poco esfuerzo y ayudantes más ligeros. En una conversación delicada se queda como en Normal.
- **Normal:** el de serie, lo que cuenta esta página.
- **Más rendimiento:** sigue en Sonnet con más esfuerzo. Gasta más.

Lo que hayas puesto tú en tu archivo de ajustes manda sobre el modo.

Si el límite de 5 horas o el de 7 días va justo (al 80 %, o a un ritmo con el que no llegas), la línea te pregunta cómo seguir: **Máximo ahorro**, **Seguir así** o **Más rendimiento**. Lo que elijas vale para todas las conversaciones hasta que ese límite se renueve. El plugin nunca cambia de modo solo. `/chicle` enseña el modo, el uso de cada límite y un consejo.

Los datos del límite solo existen con suscripción y tras la primera respuesta. El aviso se apaga con `/chicle funcion avisoLimite off` y sus umbrales van en el archivo: `"limite": { "justo": 80, "ritmoDesde": 40, "tiempoDesde": 10, "sobrado": 50 }`.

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
    "avisoPasos": true,
    "valorarConModelo": true,
    "avisoLimite": true,
    "limiteContexto": true,
    "ayudantes": true,
    "ayudantesDeSerie": true,
    "reglas": true,
    "comprobarActualizaciones": true
  }
}
```

`comprobarActualizaciones` mira en GitHub, como mucho una vez al día, si hay versión nueva ([detalles](README.es.md#actualizaciones)). `ayudantesDeSerie` hace que los agentes genéricos de Claude Code usen el modelo de la conversación cuando el tuyo es caro.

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
