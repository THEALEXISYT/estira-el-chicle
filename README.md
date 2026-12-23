<p align="right"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="assets/en/cabecera.svg" alt="EstiraElChicle for Claude: more Claude on the same plan" width="100%">
</p>

<p align="center">A Claude plugin, written by Claude, fine-tuned by someone on the $20 plan who is tired of hitting the limit before lunch.</p>

<p align="center">
  <img src="assets/en/insignia-version.svg" alt="version 2.4 beta">
  <a href="LICENSE"><img src="assets/en/insignia-licencia.svg" alt="Apache 2.0 license"></a>
  <img src="assets/en/insignia-pruebas.svg" alt="80 tests passing">
</p>

<p align="center"><b>A Claude Code plugin that saves tokens and stretches your usage limits: the strong model only where it is needed.</b><br>
It works as soon as you install it, and everything can be changed.</p>

> **Beta.** It is being improved little by little, all the time. It may get things wrong: if something looks off or you have an idea, [leave a suggestion](https://github.com/THEALEXISYT/estira-el-chicle/issues/new).

## Install

One step, in a Claude Code conversation (2.1.275 or later):

```
/plugin install estira-el-chicle --marketplace THEALEXISYT/estira-el-chicle
```

Had an earlier version installed under another name? Uninstall it first so both do not act.

## What it does

| Feature | In short |
|:-:|---|
| <img src="assets/icono-modelo.svg" width="40" alt=""><br>**Model matched to the task** | Conversations on an expensive model move to Sonnet. Haiku, if you had picked it, stays. |
| <img src="assets/icono-esfuerzo.svg" width="40" alt=""><br>**Effort to measure** | Four levels, per message: low, medium, high and extra high. `max` only if you ask for it. |
| <img src="assets/icono-linea.svg" width="40" alt=""><br>**Status line and button** | Above the text box you see whether it is on and which model really answered. A button pauses it. |
| <img src="assets/icono-ayudantes.svg" width="40" alt=""><br>**Helpers** | `scout` searches, `builder` implements and `arquitecto` decides what is hard. |
| <img src="assets/icono-resumen.svg" width="40" alt=""><br>**Summary to continue elsewhere** | In long conversations, a button saves the state and gives you the text to carry on. |
| <img src="assets/icono-linea.svg" width="40" alt=""><br>**Ultracode warning** | On a very big task it warns you once. It does not turn it on. |
| <img src="assets/icono-ajustes.svg" width="40" alt=""><br>**Your way** | With `/chicle` or in a single file. In English or Spanish. |

<p align="center">
  <img src="assets/en/reparto.svg" alt="How work is split between the conversation and the scout, builder and arquitecto helpers" width="100%">
</p>

<p align="center">
  <img src="assets/en/ilustracion.svg" alt="Illustration of the status line, the buttons and the ultracode warning above the text box" width="100%">
</p>

## Before and after

| | Without the plugin | With EstiraElChicle |
|---|---|---|
| Model | Whatever is set, for everything | Sonnet normally; Opus when handed something hard |
| Searching many files | The conversation does it | `scout` can do it, on Haiku |
| Delicate subject | Depends on you remembering | Effort goes up on its own |
| A "thanks" | At whatever effort was set | Low effort |
| Very long conversation | Keeps growing | Summarized at 200,000 tokens and you can move to another |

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
- Delicate subjects (personal data, payments, payroll, migrations, production servers, deletions and passwords) keep the conversation on hard at least.
- Code blocks, log lines and long pasted text do not count.
- A low effort that you had picked is kept, as is anything you change by hand or with `force`.

**`max`** spends a lot and never appears on its own. To ask for it on one task, type `max effort` on its own line or followed by punctuation. To use it for everything very hard, `/chicle max on`.

**Ultracode.** If the task is very big (auditing or migrating a whole project, many things at once), a warning shows under the status line. It also reminds you that you can ask for `max effort`. The plugin turns neither on: if you want ultracode and your account has it, type `/effort ultracode`. It spends far more. Turn the warning off with `/chicle feature avisoUltracode off`.

Detection is by words, simple and predictable: it will sometimes miss. Without per-message effort, changing level rewrites the cache, which is why it goes down slowly.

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

## The /chicle command

On its own it shows how everything is set.

| Type | What it does |
|---|---|
| `/chicle model sonnet` | Model for conversations |
| `/chicle effort opus medium high` | Normal and hard effort of a model |
| `/chicle effort opus very-hard high` | A single level: `light`, `normal`, `hard` or `very-hard` |
| `/chicle lock sonnet medium` | That model always at that effort |
| `/chicle auto` | Back to automatic |
| `/chicle max on` / `off` | Allows `max` (spends a lot) |
| `/chicle agent scout sonnet low` / `scout off` | Changes or removes a helper |
| `/chicle feature boton off` | Turns a feature off or on |
| `/chicle save max` / `normal` / `min` | Savings mode |
| `/chicle language es` / `en` / `auto` | Language |
| `/chicle reset` | Back to defaults; keeps your texts, words, keywords, rules and own helpers |

It saves only what you change in `~/.claude/estira-el-chicle.json` and applies it from the next response. If the file is not valid JSON, it leaves it alone and says so. Turning off `limiteContexto` needs a new session.

## Usage

There is nothing to do: type as usual.

| You want | Do |
|---|---|
| Use the model you had picked | Type `force` on its own line or followed by punctuation ("Force: review this contract"), or press the button |
| Stretch again | Type `save` or press "Turn savings on" |
| Choose yourself mid-conversation | Change model or effort by hand: it is respected |
| Remove it | Disable or uninstall the plugin |

Conversations launched by a script always use the chosen model. In the desktop app the plugin also changes the selector with the app's own tool, only in auto and bypass permission modes.

It works in the Code tab of the desktop app, in the terminal and in editors, with a recent version of Claude Code. It does nothing in the regular chat.

### Continuing in another conversation

When a conversation passes 120,000 tokens, "Save a summary to continue elsewhere" appears. Claude saves the summary in `~/resumenes-claude/`, notes at the top which conversation it comes from (whatever is known: id, title, folder, date and history) and ends with a block to copy into another conversation or agent.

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

Features (`funciones`), all on by default: `cambiarModelo` (switch model), `ajustarEsfuerzo` (adjust effort), `cambiarSelector` (move the selector), `lineaEstado` (status line), `boton` (button), `botonResumen` (summary button), `avisoUltracode`, `avisoLimite` (limit warning), `limiteContexto` (auto-summary cap), `ayudantes` (helpers), `ayudantesDeSerie` (built-in agents use the conversation model when yours is expensive), `reglas` (rules).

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

## Frequently asked

**How much does it save?** It depends on the work and has not been measured. Each helper also has its own startup cost: for small tasks it may not pay off.

**Does quality drop?** A lighter model can fall short on some tasks. That is what `arquitecto`, high effort on delicate subjects and the `force` keyword are for.

**What about other languages?** There is English and Spanish. With `auto` the language set in Claude Code or on your system is used; if it is not recognized, Spanish. The words that detect hard and delicate work count in both; keywords (`force` or `forzar`) follow the language.

**Does it send my data anywhere?** The plugin code makes no network requests. Your messages go to Claude as usual, and helpers may use Claude Code web search if their task calls for it.

**My change is not applied.** Look for the warning: it is usually a comma or a quote.

## What's new

It is in **beta** and improves little by little.

- **2.4 beta:** in automatic mode, helpers also raise and lower their level with the task.
- **2.3 beta:** locked effort per model or automatic (`/chicle lock`, `/chicle auto`), max or ultracode recommendation on very big tasks.
- **2.2:** savings modes and a warning when your limit runs low.
- **2.1:** four effort levels, the `/chicle` command, Spanish and English.

Ideas or bugs? [Open a suggestion](https://github.com/THEALEXISYT/estira-el-chicle/issues/new).

## Author and license

Created by [THEALEXISYT](https://github.com/THEALEXISYT). [Apache 2.0](LICENSE) license: you may use, modify and share it, but you must keep the license and the [NOTICE](NOTICE) file with the authorship, and state what you changed. The original project is https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.

(Personal project, unofficial and not affiliated with Anthropic. Claude is a trademark of Anthropic.)
