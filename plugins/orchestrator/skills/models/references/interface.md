# Native model settings

Orchestrator 0.6.0 adds a native mod to the same plugin. Install at user scope to use it in all local
projects on this computer. No separate plugin, service, provider request, or per-chat setup is needed.
Tested with Claude Code 2.1.316's native mod validator and offline UI harness.

## Controls

- Click **Модели** above the prompt, or use empty `/orchestrator:models` or `/orchestrator-models`.
- The form starts at **Всех проектов**. Set four roles, or copy the main choice to all roles, then Save.
- Choose **Только этого проекта** only for an exception. Existing project files are never auto-migrated.
- Closing without saving discards the draft. A saved choice is a preference, not runtime verification.
- The main model still uses the host's picker. `inherit` keeps following that actual model.

Dropdowns reuse model options exposed by the host's model configuration row, when available, and saved
selectors. Without a catalog, the form says so and accepts an exact ID/alias entered once. It does not guess
gateway mappings or assume a main-model catalog establishes worker availability. No vendor list is built in.
Bind and verify on necessary work as described in [routing](routing.md), never by launching paid probes.

## Persistence and priority

Global defaults use the plugin-scoped native store key `model-defaults-v1`, shared across sessions/projects
on this machine. They are not in the installed version's cache or project instructions. The host owns
storage; no cloud or cross-machine synchronization is claimed.

Priority: explicit task choice > project `.claude/orchestrator-models.local.json` > globals > inherit.
All four roles are saved together. A project file is a complete override, including `inherit` values.
The panel warns when one exists: changing globals does not change that project. Remove an unwanted project
override explicitly to return it to globals; the panel never deletes project files.

Only Save writes. Opening, selecting, cancelling, and saving use local code, not a model turn. Effective
preferences are attached as a short note to the first user-requested turn and after changes/new sessions or
compaction. That note uses normal context tokens; configuration itself makes no inference call. The main
orchestration instructions still consume their ordinary context budget.

Changes apply on the next submitted prompt; running work is not restarted. The panel checks stale drafts
before saving; this is not a transactional lock for exactly simultaneous saves. Project-file writes use the
host filesystem API. Malformed/read-failed settings are reported, never silently defaulted.

If mods are disabled/unsupported, the button and global integration are unavailable; the original
conversational skill and explicit project preferences remain usable. Do not describe that fallback as the
global form or silently assume saved globals disappeared.
