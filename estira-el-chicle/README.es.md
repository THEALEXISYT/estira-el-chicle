<p align="right"><a href="README.md">English</a> · <b>Español</b></p>

# EstiraElChicle para Claude (beta)

El plugin de Claude, hecho por Claude y afinado por una persona con la suscripción de 20 $ que no quiere ver "has llegado al límite" antes de merendar.

**Más Claude con el mismo plan: elige el modelo y el esfuerzo según la tarea.**

```
/plugin install estira-el-chicle --marketplace THEALEXISYT/estira-el-chicle
```

Qué hace, cómo se usa y cómo se personaliza, en la [portada del repositorio](https://github.com/THEALEXISYT/estira-el-chicle/blob/main/README.es.md). El comando `/chicle` enseña cómo está todo y permite cambiarlo.

## Automático o fijo

`/chicle fijo sonnet medio haiku bajo` deja esos modelos con ese esfuerzo; `/chicle auto` vuelve a decidir según cada mensaje.

## Modos y aviso

`/chicle ahorro maximo`, `normal` o `minimo` elige entre gastar lo menos, lo de siempre o más rendimiento (gasta más). Si tu límite va justo, la línea te pregunta cómo seguir; tú decides.

## Actualizaciones y red

Como mucho una vez al día pide a GitHub el `plugin.json` público del proyecto para saber si hay versión nueva, sin enviar datos tuyos. Solo al pulsar «Actualizar» o escribir `/chicle actualizar` ejecuta `claude plugin marketplace update` y `claude plugin update`. Se apaga con `/chicle funcion comprobarActualizaciones off`.

## El código

- `hooks/register.tsx`: conecta los eventos.
- `hooks/ajustes/`: valores de serie y lectura de tu archivo.
- `hooks/idiomas/`: los textos en español y en inglés.
- `hooks/logica/`: decisiones, sin acceso a la sesión.
- `hooks/sesion/` y `hooks/vista/`: estado, acciones y lo que se ve.
- `tests/`: se ejecutan con `claude plugin test .`

Creado por [THEALEXISYT](https://github.com/THEALEXISYT). Licencia [Apache 2.0](LICENSE); conserva el archivo [NOTICE](NOTICE). Proyecto original: https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.
