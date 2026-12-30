<p align="right"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="assets/en/cabecera.svg" alt="EstiraElChicle for Claude: more Claude on the same plan" width="100%">
</p>

<p align="center">A Claude plugin, written by Claude, fine-tuned by someone on the $20 plan who is tired of hitting the limit before lunch.</p>

<p align="center">
  <img src="assets/en/insignia-version.svg" alt="version 2.4.8 beta">
  <a href="LICENSE"><img src="assets/en/insignia-licencia.svg" alt="Apache 2.0 license"></a>
  <img src="assets/en/insignia-pruebas.svg" alt="117 tests passing">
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

## Updates

When a session starts, at most once every 24 hours, the plugin asks GitHub for one public file: [`plugin.json`](https://raw.githubusercontent.com/THEALEXISYT/estira-el-chicle/main/estira-el-chicle/.claude-plugin/plugin.json). It only reads the version number from it. The request carries none of your data (GitHub sees your IP address, as with any visit).

If there is a new version, a notice appears above the text box with “Update” and “Hide” buttons (it will not nag again about that version). Nothing updates on its own. When you press “Update”, or type `/chicle update`, it runs on your computer:

```
claude plugin marketplace update <marketplace>
claude plugin update estira-el-chicle@<marketplace>
```

The new version applies when you restart Claude Code. If it fails, or you did not install it from a marketplace (claude.ai account, `--plugin-dir`), it tells you how to do it by hand. To turn the check off: `/chicle feature comprobarActualizaciones off` (`/chicle update` still checks when you ask).

## What it does

<p align="center">
  <img src="assets/captura-linea.png" alt="The real status line in the Claude app" width="778">
  <br><sub>The line in the app (Spanish UI), with “Minimize” and “Remove”.</sub>
</p>

| Feature | In short |
|:-:|---|
| <img src="assets/icono-modelo.svg" width="40" alt=""><br>**Model matched to the task** | Conversations on an expensive model move to Sonnet. Haiku, if you had picked it, stays. |
| <img src="assets/icono-esfuerzo.svg" width="40" alt=""><br>**Effort to measure** | Four levels, per message: low, medium, high and extra high. `max` if you ask for it, or if something keeps failing, with `/chicle max on`. |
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
| Very long conversation | Keeps growing | Summarized at 250,000 tokens and you can move to another |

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
| `/chicle line mini` | Minimizes the status line (`hide` removes it, `full` brings it back) |
| `/chicle update` | Checks for a new version and installs it |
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

## Frequently asked

**How much does it save?** It depends on the work. This is a first rough view, taken from one person's real history (30 December 2026):

| | Without the plugin | With the plugin |
|---|---:|---:|
| Sessions | 47 | 17 |
| Messages | 1622 | 618 |
| Estimated cost per message | $0.61 | $0.24 (60% less) |
| Estimated cost per reply | $0.099 | $0.041 (58% less) |

This is not proof: the tasks differ, "with" covers barely a week, much of it spent developing the plugin itself, and cost is at API prices, not your plan limit. Each helper also has its own startup cost: for small tasks it may not pay off. To see your own numbers without using your limit: `python3 medicion/uso.py` (the report is in Spanish).

**What does real use look like?** Since 2.4.7 came out (28 to 30 December 2026, on 2.4.7 and 2.4.8), from one person's history:

| Figure | Value |
|---|---:|
| Conversations | 11 |
| Messages | 324 |
| Model steps in the conversation | 1389 |
| Input reread from cache | 97.9 % |
| Context per step (median) | 137,500 tokens |
| Messages at low / medium / high / very high effort | 28 % / 60 % / 11 % / 1 message |

This is real use, not a controlled test: there is nothing to compare it with and it does not measure savings. Helper steps are not included.

**Why is it almost always Sonnet?** That is by design: Sonnet does the everyday work and what changes is the effort. Opus comes in when something hard is handed to the `arquitecto` helper; in the comparison it was 2% of replies and 11% of cost.

**How do I update?** When there is a new version a notice appears with an "Update" button; `/chicle update` works too. Then restart Claude Code (see [Updates](#updates)).

**Can I remove the line or the buttons?** Yes: "Minimize" shrinks it and "Remove" hides it.

**How much does it cost?** Nothing: it is free and open source (see the license at the end). You keep using your Claude plan limit as usual.

**What do I need?** Claude Code 2.1.275 or later. It works in the Code tab of the desktop app, in the terminal and in editors. It does nothing in the regular chat.

**Does it work on Windows?** Yes. It has been used on Windows with 2.4.6 and what failed was fixed in 2.4.7; later versions have not been tried there yet. If you see anything odd, report it in the [issues](https://github.com/THEALEXISYT/estira-el-chicle/issues/new/choose).

**I installed it. Do I have to do anything?** No. Open a new conversation and type as usual. Above the text box you will see whether it is on and which model replied.

**How do I know it is working?** From that line. `/chicle` also shows the mode, the settings and how much of your limit you have used.

**I had picked Opus and Sonnet replies.** That is the saving. Type `force` on its own line or followed by punctuation ("Force: review this"), or press the button, and it will use your choice. `save` turns saving back on.

**Does it change model or effort in the middle of a reply?** Messages you send while Claude is working do not change the current effort, except the `force`, `save` and `max effort` commands.

**How does it choose the effort?** From what each message asks: chat is low, a clear change is medium, analysis is high, and a full audit or migration is extra high. More in [the guide](USER_GUIDE.md).

**Does rating each message use tokens too?** Yes, a little: one small Haiku request per message (greetings and "thanks" skip it). It reads your message, the end of the last reply and a short summary of the project. Turn it off with `/chicle feature valorarConModelo off` and keywords decide instead.

**The effort was too low.** Ask for a deeper analysis, change the effort by hand (it is respected) or write `max effort` on its own line for that task. You can also pin it: `/chicle lock sonnet medium`.

**Does it use `max` or ultracode on its own?** No. `max` only if you ask or allow it with `/chicle max on`. For ultracode it only shows a notice; it does not turn it on.

**Does a helper always save?** It starts almost empty, so it pays off when there is a lot to read or many steps. For a small task it can cost more.

**What happens in very long conversations?** At 120,000 tokens a button appears to save a summary and continue elsewhere; at 250,000 the conversation is compacted. Both figures can be changed in the settings (`resumenes`).

**Where are summaries and settings stored?** Summaries in `~/resumenes-claude/` and settings in `~/.claude/estira-el-chicle.json`, both on your computer.

**How do I go back to the default settings?** With `/chicle reset`. It keeps your own texts, keywords, commands, rules and helpers.

**How do I uninstall it?** Disable or uninstall it from `/plugin`. Summaries and the settings file stay on your computer; delete them by hand if you do not want them.

**Does quality drop?** A lighter model can fall short on some tasks. That is what `arquitecto`, high effort on delicate subjects and the `force` keyword are for.

**What about other languages?** There is English and Spanish. With `auto` the language set in Claude Code or on your system is used; if it is not recognized, Spanish. The words that detect hard and delicate work count in both; keywords (`force` or `forzar`) follow the language.

**Does it send my data anywhere?** No. The plugin makes one network request of its own, to know whether there is a new version (see [Updates](#updates)), and it carries none of your data. Your messages go to Claude as usual, and helpers may use Claude Code web search if their task calls for it.

**I see the line twice.** An older version (for example `ahorro`) is also enabled: turn it off or uninstall it and start a new conversation.

**My change is not applied.** Look for the warning: it is usually a comma or a quote.

## More

[User guide](USER_GUIDE.md): [how effort is chosen](USER_GUIDE.md#how-effort-is-chosen) · [automatic or locked](USER_GUIDE.md#automatic-or-locked) · [savings modes](USER_GUIDE.md#savings-modes-and-limit-warning) · [customize](USER_GUIDE.md#customize) · [prices](USER_GUIDE.md#prices-for-reference)

[Changelog](CHANGELOG.md) · [Leave a suggestion](https://github.com/THEALEXISYT/estira-el-chicle/issues/new/choose)

## What's new

It is in **beta** and improves little by little.

- **2.4.8 beta:** new-version notice with an “Update” button; “done” or “ready” keep the effort.
- **2.4.7 beta:** automatic messages and messages sent mid-task no longer move the effort; `builder` works at medium.
- **2.4 beta:** in automatic mode, helpers also raise and lower their level with the task.
- **2.3 beta:** locked effort per model or automatic (`/chicle lock`, `/chicle auto`), max or ultracode recommendation on very big tasks.
- **2.2:** savings modes and a warning when your limit runs low.
- **2.1:** four effort levels, the `/chicle` command, Spanish and English.

Ideas or bugs? [Open a suggestion](https://github.com/THEALEXISYT/estira-el-chicle/issues/new).

## Author and license

Created by [THEALEXISYT](https://github.com/THEALEXISYT). [Apache 2.0](LICENSE) license: you may use, modify and share it, but you must keep the license and the [NOTICE](NOTICE) file with the authorship, and state what you changed. The original project is https://github.com/THEALEXISYT/estira-el-chicle.

Proyecto personal, no oficial y sin relación con Anthropic. Claude es una marca de Anthropic.

(Personal project, unofficial and not affiliated with Anthropic. Claude is a trademark of Anthropic.)
