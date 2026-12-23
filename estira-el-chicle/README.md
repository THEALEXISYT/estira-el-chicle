# EstiraElChicle para Claude

**Más Claude con el mismo plan: elige el modelo y el esfuerzo según la tarea.**

```
/plugin install estira-el-chicle --marketplace THEALEXISYT/estira-el-chicle
```

Qué hace, cómo se usa y cómo se personaliza, en la [portada del repositorio](https://github.com/THEALEXISYT/estira-el-chicle#readme).

## El código

- `hooks/register.tsx`: conecta los eventos.
- `hooks/ajustes/`: valores de serie y lectura de tu archivo.
- `hooks/logica/`: decisiones, sin acceso a la sesión.
- `hooks/sesion/` y `hooks/vista/`: estado, acciones y lo que se ve.
- `tests/`: se ejecutan con `claude plugin test .`

Creado por [THEALEXISYT](https://github.com/THEALEXISYT). Licencia [Apache 2.0](LICENSE); conserva el archivo [NOTICE](NOTICE). Proyecto original: https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.
