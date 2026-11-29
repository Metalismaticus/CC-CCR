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
3. With the native mod active, start delegated prompts with `[orchestrator-role: implementation]`,
   `[orchestrator-role: research]`, or `[orchestrator-role: review]`. The `agent.spawn` hook applies the saved
   selector, including full CCR IDs; omit the LLM tool's alias-only model argument. For an explicit owner
   task override only, add `[orchestrator-model: exact-selector]` on the next line. Never invent an override.
   Without mods, use supported host selectors and mark unsupported bindings pending. Do not edit Producer,
   environment variables, or provider routes to force a choice.
4. Omit overrides for `inherit` only when definition and host behavior actually inherit. Built-in roles may
   have their own defaults. Main-session review uses the main model, not the worker review preference.
5. Check host startup/task metadata on the next necessary launch. Forced settings, allowlists, capacity
   fallback, or gateways may substitute models: report mismatches, hold only explicitly constrained work, and
   continue independent authorized work. Do not cycle providers or launch paid probes without a request.
6. Retain a compact requested/observed note in existing evidence when useful. No telemetry pipeline, benchmark
   matrix, extra agents, retry resets, or invalidation of otherwise matching tests merely for a model change.

## Claude Code

The model-facing Agent parameter may accept only aliases. The native mod's `agent.spawn` event supports
full IDs. Producer remains `model: inherit`; its definition does not need modification. Forks inherit their
parent, so use a normal new agent for a different model. Resumed agents retain their original assignment.

## CCR adapter

The panel reads the host model list, or the applied Desktop profile's model list when the current CCR route
belongs to it. Friendly labels map to exact encoded gateway IDs; no hard-coded provider list is shipped.
The adapter supplies both the full model selector and CCR's documented
`<CCR-SUBAGENT-MODEL>provider/model</CCR-SUBAGENT-MODEL>` prefix for new workers. Do not add this tag yourself.
Unknown CCR routes and conflicting tags are refused before launch, without a fallback or probe request.
`producer:producer` defaults to implementation and `Explore`/`Plan` to research; explicit role markers win.
Other agent types need a role marker when worker preferences are configured.

The adapter reads only the applied profile, not provider databases, backups or transcripts. The profile may
also contain secrets: only model IDs/labels are retained; raw configuration must never be logged or copied.
Saved preferences contain selectors, not credentials. No provider settings are edited.

The panel reports a route as **assigned**, not upstream-verified. A host's returned gateway model ID cannot
prove which backend answered. Inspect existing task metadata on real work if available; do not introduce
paid probes, extra agents or transcript logging to claim verification.

References: [main model controls](https://code.claude.com/docs/en/model-config), [subagent
selection](https://code.claude.com/docs/en/sub-agents#choose-a-model), [native mods](https://code.claude.com/docs/en/plugins/mods/reference),
[CCR routing](https://github.com/musistudio/claude-code-router/blob/main/docs/src/content/docs/en/configuration/routing.md).
The preference file is an Orchestrator
convention, not a built-in Claude Code setting.
