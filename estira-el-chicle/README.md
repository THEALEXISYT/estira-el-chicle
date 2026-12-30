<p align="right"><b>English</b> · <a href="README.es.md">Español</a></p>

# EstiraElChicle for Claude (beta)

A Claude plugin, written by Claude, fine-tuned by someone on the $20 plan who is tired of hitting the limit before lunch.

**More Claude on the same plan: model and effort matched to each task.**

```
/plugin install estira-el-chicle --marketplace THEALEXISYT/estira-el-chicle
```

`/chicle lock sonnet medium haiku low` keeps those models at that effort; `/chicle auto` decides from each message again. In beta and improving: suggestions welcome in Issues.

What it does, how to use it and how to customize it: see the [repository front page](https://github.com/THEALEXISYT/estira-el-chicle#readme). The `/chicle` command shows how everything is set and lets you change it.

## Modes and warning

`/chicle save max`, `normal` or `min` chooses between spending the least, the usual, or more performance (spends more). When your limit is running low, the line asks how to continue; you decide.

## Updates and network

At most once a day it asks GitHub for the project's public `plugin.json` to know whether there is a new version, sending none of your data. Only when you press “Update” or type `/chicle update` does it run `claude plugin marketplace update` and `claude plugin update`. Turn it off with `/chicle feature comprobarActualizaciones off`.

## The code

- `hooks/register.tsx`: wires the events.
- `hooks/ajustes/`: defaults and reading your file.
- `hooks/idiomas/`: texts in English and Spanish.
- `hooks/logica/`: decisions, with no session access.
- `hooks/sesion/` and `hooks/vista/`: state, actions and what you see.
- `tests/`: run with `claude plugin test .`

Created by [THEALEXISYT](https://github.com/THEALEXISYT). [Apache 2.0](LICENSE) license; keep the [NOTICE](NOTICE) file. Original project: https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.
