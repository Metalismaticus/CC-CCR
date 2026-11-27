# Model preferences and runtime binding

## Project-local format

Store only the four choices at `.claude/orchestrator-models.local.json` under the active project root:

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

All four roles are required. Values are either `inherit` or an exact model selector accepted by the relevant host mechanism. Selectors must be nonempty strings of at most 512 characters without surrounding whitespace or control characters; provider-qualified names, punctuation, and deployment identifiers are allowed. Use IDs, not display labels; internal spaces are accepted only if they belong to the host's actual ID. The file has no credential, endpoint, fallback, provider-routing, or effort fields. Leave those in the owner's existing host configuration.

- `main`: model for the main conversation and its direct work. `inherit` keeps the host's currently selected main model.
- `implementation`: a delegated implementation task, normally `producer:producer`.
- `research`: necessary delegated discovery or analysis, with the task's existing read-only boundary.
- `review`: a review that is actually justified or requested; this setting does not create a mandatory second review or test phase.

For one model everywhere, write the same selector into all four values. There is no separate mode that can hide stale role overrides. Worker `inherit` follows the **actual current main model**, not an unapplied requested `main` value. Read the file at session initialization or before the first relevant delegation, then reuse it unless it changes or the owner overrides a choice. A turn-specific owner instruction takes precedence for that assignment; persist it only when asked to change the saved preference. Host/organization restrictions always constrain what can run.

No file means all roles inherit. An invalid existing file is a configuration error, not permission to fall back silently. Report the affected choice and preserve independently executable work; never invent a replacement model or reset attempt counts during a model change.

## Deterministic local inspection

From an Orchestrator checkout, for a configuration in the current project:

```sh
python plugins/orchestrator/scripts/model_preferences.py show
python plugins/orchestrator/scripts/model_preferences.py select --role implementation
python plugins/orchestrator/scripts/model_preferences.py validate --config .claude/orchestrator-models.local.json
```

From an installed plugin, resolve the script from that plugin's root and pass the actual project-local file with `--config`. Never interpret the installed cache as the project root. `show` and `select` use explicit defaults if the file is missing; `validate` requires an existing file. The helper is read-only, makes no network requests, and does not discover models or apply a switch. Every result says runtime application is unverified.

## Bind to capabilities that actually exist

1. Read the desired role choice and inspect the relevant host's selection capability. Keep **requested choice**, **launch selector**, and **observed runtime model** separate. A provider may expose an alias whose backing model changes; do not claim a pinned backend version from an alias alone.
2. For the main role, use an exposed host control if available and authorized by the owner's model choice. Otherwise ask the owner to select the model through the host and keep it pending. Do not execute a chat slash command as a shell command or claim that editing these preferences changes the current inference request. Prefer session/project scope; do not silently change a global default.
3. For a worker, use the launch tool's supported per-invocation override. Do not pass an arbitrary full ID into a parameter restricted to aliases. If an existing supported host mapping can bind the requested model, use it only when its target is established; do not relabel a different model as the requested one. If this host cannot bind that choice without changing another plugin or provider settings, report it pending/unsupported and request a usable selector. Do not modify Producer, global environment variables, or managed model restrictions.
4. An inherited worker may omit an override only when its definition and host behavior actually inherit the main model. A built-in research/review agent can have its own default; inspect that rather than assuming. A direct check performed in the main conversation runs on the main model and is not a separate worker using the review preference.
5. Check host-reported startup/task metadata on the next real invocation. If a forced setting, allowlist, capacity fallback, or gateway substitutes another model, report the mismatch and do not label the requested choice applied. Hold only work whose explicit model constraint cannot be met; continue independent authorized work. Do not cycle through alternative providers or more expensive models without an existing owner choice.
6. Keep a compact requested/observed model note with a delegation's existing evidence when relevant. Do not create a telemetry service, duplicate log pipeline, benchmark matrix, or extra agent to track it. A model change never erases retry history or invalidates already applicable test evidence by itself.

## Claude Code reference behavior

In stock Claude Code, the main model is controlled by its model picker/session controls. The documented Agent tool override accepts aliases, while a subagent definition can support a full model ID. The installed Producer intentionally has `model: inherit`; a supported invocation override can select another model without editing it. Host overrides or policy can affect the actual result. A custom host or gateway may expose different selector forms, so inspect its actual tool schema and model metadata instead of hard-coding the stock aliases into this plugin.

References: [main model configuration](https://code.claude.com/docs/en/model-config), [subagent selection and precedence](https://code.claude.com/docs/en/sub-agents#choose-a-model). These document host behavior; this preference file is an Orchestrator convention, not a built-in Claude Code setting.
