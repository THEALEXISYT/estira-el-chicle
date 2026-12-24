<p align="right"><b>English</b> · <a href="USER_GUIDE.es.md">Español</a></p>

# User guide

Everything you can tune in EstiraElChicle. [Back to the front page](README.md).

## How effort is chosen

| Level | When | Haiku | Sonnet | Opus | Fable |
|---|---|:-:|:-:|:-:|:-:|
| Light | Greeting, thanks or a minimal question | `low` | `low` | `low` | `low` |
| Normal | The usual, and whenever in doubt | `medium` | `medium` | `medium` | `medium` |
| Hard | Something is not working, you ask for a thorough look, a technical task or a delicate subject | `high` | `high` | `high` | `high` |
| Very hard | Two signals together, or still failing while already on hard | `xhigh` | `xhigh` | `xhigh` | `xhigh` |

So that it does not jump around:

- It goes up at once. It goes down one step only, after two calm messages in a row.
- "Yes", "ok", "go on" or "do it" keep the level.
- Delicate subjects (personal data, payments, payroll, migrations, production servers, deletions and passwords) keep the conversation on hard at least while you work on them: after 3 requests without mentioning them it lets go and drops again. "Yes", "go on" or "do it" do not count.
- Code blocks, log lines and long pasted text do not count.
- A low effort that you had picked is kept, as is anything you change by hand or with `force`.

**`max`** spends a lot and by default never appears on its own. To ask for it on one task, type `max effort` on its own line or followed by punctuation. With `/chicle max on` it appears by itself on the hardest tasks: three or more signals at once, a big task that is also hard, or something still failing when it was already at extra high. The ladder is then: medium, high, extra high and max.

**How it is graded.** Haiku reads your message and a summary of the project (name, top-level folders and the start of the README) and judges complexity. It is one small request per task. With `/chicle feature valorarConModelo off` only keywords decide.

**Ultracode.** If the task is very big (auditing or migrating a whole project, many things at once), a warning shows under the status line. It also reminds you that you can ask for `max effort`. The plugin turns neither on: if you want ultracode and your account has it, type `/effort ultracode`. It spends far more. Turn the warning off with `/chicle feature avisoUltracode off`.

Detection is by words, simple and predictable: it will sometimes miss. Without per-message effort, changing level rewrites the cache, which is why it goes down slowly.

**Opus scopes, Sonnet carries out.** When a very hard or large task starts, the plugin asks for `arquitecto` (Opus) to decide the plan before anything changes. The conversation stays on Sonnet. Asking Opus spends more; in `maximo` savings it is not asked.

## Automatic or locked

Out of the box it is **automatic**: effort comes from the table above, based on what you ask. If you prefer, lock the effort of each model and combine them as you like:

```
/chicle lock sonnet medium haiku low
```

Sonnet will always run on medium and Haiku on low, both in the conversation and in helpers. Models you do not lock stay automatic. To undo it, `/chicle auto` (all) or `/chicle auto sonnet` (one). The conversation model is chosen separately, with `/chicle model`.

| You want | Do this |
|---|---|
| To touch nothing | Install it and that is it |
| To set one and forget it | `/chicle model sonnet` and `/chicle lock sonnet medium` |
| To lock some and leave the rest | `/chicle lock haiku low` |
| It to decide on its own again | `/chicle auto` |

Two exceptions, so saving does not backfire: on delicate subjects, a low lock does not lower what automatic would pick; and if you ask for `max effort` in a message, it applies to that task.

In the settings file it is `"fijo": { "sonnet": "medium", "haiku": "low" }`.

### Helpers change too

In automatic mode each helper follows the task in its own way (`normal` savings mode):

| Task | `scout` (Haiku) | `builder` (Sonnet) | `arquitecto` (Opus) |
|---|---|---|---|
| Simple | low | low | high |
| Normal | low | medium | high |
| Hard | medium | high | high |
| Very hard | high | xhigh | xhigh |

`scout` runs one step below (`"escalon": -1`) and `arquitecto` never drops below high (`"minimo": "high"`). If you lock a model or give a helper its own `esfuerzo`, it always runs that way. An effort requested when the helper is launched is left alone.

## Savings modes and limit warning

Choose how much to save with `/chicle save max`, `normal` or `min`:

- **Max savings:** the conversation moves to Haiku, even if you had Sonnet, with low effort and lighter helpers. A delicate conversation stays as in Normal.
- **Normal:** the default, what this page describes.
- **More performance:** stays on Sonnet with more effort. It spends more.

Whatever you set yourself in your settings file wins over the mode.

When the 5-hour or 7-day limit is running low (at 80 %, or at a pace that will not make it), the line asks how to continue: **Max savings**, **Keep as is** or **More performance**. Your choice applies to all conversations until that limit resets. The plugin never changes mode on its own. `/chicle` shows the mode, the use of each limit and a tip.

Limit data only exists with a subscription and after the first response. Turn the warning off with `/chicle feature avisoLimite off`; its thresholds go in the file: `"limite": { "justo": 80, "ritmoDesde": 40, "tiempoDesde": 10, "sobrado": 50 }`.

## Customize

Use `/chicle` or create `~/.claude/estira-el-chicle.json` (on Windows, `.claude\estira-el-chicle.json` inside your user folder). Put **only what you want to change**. It is read when a conversation opens, survives updates and, if something is wrong, you get a warning and the default is used. Key names are in Spanish.

Valid effort values: `low`, `medium`, `high`, `xhigh` and `max`. The 2.0 keys `conversacion.esfuerzo` and `esfuerzoDificil` still work.

```json
{
  "idioma": "en",
  "max": false,
  "conversacion": { "modelo": "opus" },
  "esfuerzo": { "opus": { "ligero": "low", "normal": "medium", "dificil": "high", "muyDificil": "xhigh" } },
  "modelosCaros": ["fable"],
  "funciones": { "cambiarSelector": false, "avisoUltracode": true },
  "ordenes": { "forzar": "full power", "ahorrar": "stretch", "maximo": "all in" },
  "palabras": { "usarLasDeSerie": true, "delicado": ["contract*"], "dificil": ["does not compile"] },
  "textos": { "activado": "Gum stretched" },
  "resumenes": { "avisarDesde": 90000, "resumirAl": 150000, "carpeta": "~/notes" },
  "ayudantes": {
    "arquitecto": false,
    "translator": { "modelo": "haiku", "descripcion": "Translates texts.", "instrucciones": "You translate. Return only the translation." }
  },
  "reglas": { "gasto": false, "tone": "Answer without jargon." }
}
```

Features (`funciones`), all on by default: `cambiarModelo` (switch model), `ajustarEsfuerzo` (adjust effort), `cambiarSelector` (move the selector), `lineaEstado` (status line), `boton` (button), `botonResumen` (summary button), `avisoUltracode`, `valorarConModelo`, `avisoLimite` (limit warning), `limiteContexto` (auto-summary cap), `ayudantes` (helpers), `ayudantesDeSerie` (built-in agents use the conversation model when yours is expensive), `reglas` (rules).

| What | Where to look |
|---|---|
| Defaults | [`porDefecto.ts`](estira-el-chicle/hooks/ajustes/porDefecto.ts) |
| Helpers | [`ayudantes.ts`](estira-el-chicle/hooks/ajustes/ayudantes.ts) |
| All texts and work rules | [`en.ts`](estira-el-chicle/hooks/idiomas/en.ts) and [`es.ts`](estira-el-chicle/hooks/idiomas/es.ts) |

## Prices, for reference

<p align="center">
  <img src="assets/en/precios.svg" alt="Claude API pricing (December 2026), input and output per million tokens: Opus 5.6 $4 and $20; Sonnet 5.6 $2 and $10; Haiku 5.5 $0.10 and $0.50 up to 100,000 tokens, $0.50 and $2.50 above" width="100%">
</p>

Source: [official pricing](https://platform.claude.com/docs/en/about-claude/pricing). It is the API price, **not** how your plan limit is counted, which Anthropic does not publish that way.
