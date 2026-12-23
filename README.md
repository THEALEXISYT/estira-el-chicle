<p align="center">
  <img src="assets/cabecera.svg" alt="EstiraElChicle para Claude: más Claude con el mismo plan" width="100%">
</p>

<p align="center">
  <img src="assets/insignia-version.svg" alt="versión 2.0.0">
  <a href="LICENSE"><img src="assets/insignia-licencia.svg" alt="licencia Apache 2.0"></a>
  <img src="assets/insignia-pruebas.svg" alt="29 pruebas superadas">
</p>

<p align="center"><b>Un plugin para Claude Code que pone el modelo fuerte solo donde hace falta.</b><br>
Funciona nada más instalarlo y todo se puede cambiar.</p>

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
| <img src="assets/icono-esfuerzo.svg" width="40" alt=""><br>**Esfuerzo a medida** | Medio de normal. Alto cuando algo sigue fallando o pides un análisis a fondo, y en toda la conversación si trata de datos personales, pagos, migraciones o producción. |
| <img src="assets/icono-linea.svg" width="40" alt=""><br>**Línea y botón** | Encima del cuadro de texto ves si está activado y qué modelo ha contestado de verdad. Un botón lo pausa. |
| <img src="assets/icono-ayudantes.svg" width="40" alt=""><br>**Ayudantes** | `scout` busca, `builder` implementa y `arquitecto` decide lo difícil. |
| <img src="assets/icono-resumen.svg" width="40" alt=""><br>**Resumen para seguir en otra** | En conversaciones largas, un botón guarda el estado y te da el texto para continuar. |
| <img src="assets/icono-ajustes.svg" width="40" alt=""><br>**A tu manera** | Modelos, palabras, órdenes, textos, ayudantes y reglas, en un solo archivo. |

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
| Conversación muy larga | Sigue creciendo | Se resume a los 200.000 tokens y puedes saltar a otra |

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

Crea el archivo `~/.claude/estira-el-chicle.json` (en Windows, `.claude\estira-el-chicle.json` dentro de tu carpeta de usuario). Pon **solo lo que quieras cambiar**: lo demás queda como viene. Se lee al abrir una conversación, sobrevive a las actualizaciones y, si algo está mal, sale un aviso y se usa el valor de serie.

**Otros modelos y esfuerzos.** Esfuerzos válidos: `low`, `medium`, `high`, `xhigh` y `max`.

```json
{
  "conversacion": { "modelo": "opus", "esfuerzo": "medium", "esfuerzoDificil": "xhigh" },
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
  "ordenes": { "forzar": "a tope", "ahorrar": "estira" },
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
| Ayudantes (`modelo`, `esfuerzo`, `descripcion`, `cuando`, `instrucciones`, `herramientas`, `maxTurnos`, `ventana`, `sinClaudeMd`) | [`ayudantes.ts`](estira-el-chicle/hooks/ajustes/ayudantes.ts) |
| Reglas de trabajo (`base`, `reparto`, `modelo`, `gasto`, `cuidado`) | [`reglas.ts`](estira-el-chicle/hooks/ajustes/reglas.ts) |

## Precios, como referencia

<p align="center">
  <img src="assets/precios.svg" alt="Precio de la API de Claude (diciembre 2026): Opus 5.6 4 y 20 dólares; Sonnet 5.6 2 y 10; Haiku 5.5 0,10 y 0,50 hasta 100.000 tokens, y 0,50 y 2,50 por encima (entrada y salida por millón de tokens)" width="100%">
</p>

Fuente: [precios oficiales](https://platform.claude.com/docs/en/about-claude/pricing). Es el precio de la API, **no** el cálculo del límite de tu plan, que Anthropic no publica así.

## Preguntas frecuentes

**¿Cuánto ahorro?** Depende del trabajo y no está medido. Cada ayudante tiene además su propio gasto de arranque: para tareas pequeñas puede no compensar.

**¿Baja la calidad?** Un modelo más ligero puede quedarse corto en algunas tareas. Para eso están `arquitecto`, el esfuerzo alto en lo delicado y la orden `forzar`.

**¿Y si escribo en otro idioma?** Las órdenes, los textos y las palabras de serie están en español. Puedes cambiarlos en tu archivo.

**¿Envía mis datos a algún sitio?** El código del plugin no hace peticiones de red. Tus mensajes van a Claude como siempre, y los ayudantes pueden usar la búsqueda web de Claude Code si su encargo lo pide.

**No se aplica mi cambio.** Abre una conversación nueva y mira el aviso: suele ser una coma o unas comillas.

## Autor y licencia

Creado por [THEALEXISYT](https://github.com/THEALEXISYT). Licencia [Apache 2.0](LICENSE): puedes usarlo, modificarlo y compartirlo, pero debes conservar la licencia y el archivo [NOTICE](NOTICE) con la autoría, e indicar qué has cambiado. El proyecto original es https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.
