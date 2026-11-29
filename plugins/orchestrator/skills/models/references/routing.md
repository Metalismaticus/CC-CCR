# Model preferences and runtime binding

## Shared defaults and project overrides

The native panel saves global defaults for all projects in the plugin's persistent store. It supplies
effective choices to the next normal prompt without a separate model call; see [interface](interface.md).
Explicit task choices win over a complete project override, which wins over globals, then inheritance.
The following file is optional, only for an exception. Never create one just because a chat is new.

Store `.claude/orchestrator-models.local.json` under the active project root:

```json
{
  "schema_version": 1,
  "roles": {
    "main": "inherit",
    "implementation": "inherit",
    "research": "inherit",
    "review": "inherit"
  }
}
```

All four roles are required. Selectors are `inherit` or exact host IDs: nonempty strings up to 512 characters,
without surrounding whitespace/control characters. Provider-qualified names, punctuation, and deployment IDs
are allowed; internal spaces only when part of the actual ID. Display labels are not IDs. No credentials,
endpoint, fallback, provider-routing, or effort fields.

`main` covers direct main-session work; the other roles cover warranted delegated implementation, research,
and review. They do not mandate agents. One model everywhere means the same value in all four fields. Worker
`inherit` follows the **actual current main model**, not a pending requested main choice.

Reuse effective choices before relevant delegation; a task instruction overrides its role temporarily unless
saving is requested. No project file means use global defaults; only no settings anywhere means inheritance.
Invalid data is an error, not permission to reset or substitute. Host/organization restrictions still apply.
Without mods, global storage cannot be inspected by this skill or the Python helper; disclose this limitation.

## Optional read-only helper

From an Orchestrator checkout:

```sh
python plugins/orchestrator/scripts/model_preferences.py show
python plugins/orchestrator/scripts/model_preferences.py select --role implementation
python plugins/orchestrator/scripts/model_preferences.py validate --config .claude/orchestrator-models.local.json
```

For an installed copy, resolve the script from the plugin root and pass the actual project file with
`--config`, never the cache as project root. `show`/`select` default on a missing file; `validate` requires
one. The helper only inspects that file, not the native global store. Its missing-file defaults do not report
effective global choices. It never discovers/switches models, contacts providers, or writes files; runtime
application remains unverified.

## Bind through the host

1. Separate **requested choice**, **launch selector**, and **observed model**. An alias alone cannot establish
   a pinned backend version.
2. Apply the main choice through supported host controls; if owner picker action is needed, keep it pending.
   Do not execute chat slash commands in a shell, claim a preference edit changed inference, or silently alter
   global defaults.
3. For workers, use a supported per-invocation selector. Do not pass full IDs to alias-only parameters. An
   existing host mapping is usable only with an established target; otherwise request a usable selector and
   mark the binding pending/unsupported. Do not edit Producer, global environment, provider routes, or managed
   restrictions to force it.
4. Omit overrides for `inherit` only when definition and host behavior actually inherit. Built-in roles may
   have their own defaults. Main-session review uses the main model, not the worker review preference.
5. Check host startup/task metadata on the next necessary launch. Forced settings, allowlists, capacity
   fallback, or gateways may substitute models: report mismatches, hold only explicitly constrained work, and
   continue independent authorized work. Do not cycle providers or launch paid probes without a request.
6. Retain a compact requested/observed note in existing evidence when useful. No telemetry pipeline, benchmark
   matrix, extra agents, retry resets, or invalidation of otherwise matching tests merely for a model change.

## Claude Code

Stock Claude Code's Agent override accepts aliases; subagent definitions can support full model IDs. Producer
has `model: inherit`, so a supported invocation override can select another model without editing it. Inspect
the actual host schema and policy rather than hard-coding aliases; custom hosts/gateways may differ.

References: [main model controls](https://code.claude.com/docs/en/model-config), [subagent
selection](https://code.claude.com/docs/en/sub-agents#choose-a-model). The preference file is an Orchestrator
convention, not a built-in Claude Code setting.
