# CC-CCR

Claude Code marketplace for **Orchestrator** (`orchestrator`), optional coordination of assignments and models. Version: **0.7.7**. Existing Producer installations remain compatible.

Version 0.7.7 removes the remaining development-policy duplication and the coordinator's responsibility for loading Producer in direct work. Orchestrator owns assignments, routing, dependencies and aggregate progress. Producer 0.5.8 provides its own main-session development skill and remains usable with Orchestrator disabled. Development policy is edited only in Producer; model UI and routing code are unchanged.

Version 0.7.6 requires a first observable result and progress checkpoint for long background assignments. The coordinator uses available host notifications or bounded waits, checks a missing result before another unchanged cycle, and preserves cumulative attempts. Technical checking and execution records remain owned by Producer; no background watchdog or universal task deadline is installed.

Version 0.7.5 introduced the initial separation of coordination and execution. Version 0.7.7 supersedes its direct-work loading instructions and duplicated completion/progress rules.

The plugin keeps small tasks in the main session, delegates when useful, and tracks ownership and dependencies. Executors define their technical procedures and acceptance gates; Orchestrator preserves them across handoffs. It does not impose a universal task deadline. Its native mod applies model preferences through the host and existing CCR installation; it is not an API proxy.

Version 0.7.0 adds friendly names from the active **CCR** model list and applies exact routes to newly launched workers. The native **Models** panel saves shared defaults without calling a model. Existing project overrides keep priority. The companion Producer is unchanged.

Version 0.7.1 makes the form compact, highlights Save, handles its press directly, and keeps a visible saving/success/error status. A successful write no longer depends on re-opening the model catalog. Offline interaction tests also run on the Desktop-bundled engine 2.1.330. Its newer strict TypeScript diagnostics still report existing untyped JavaScript interfaces and test fixtures; ordinary validation and runtime tests pass.

## Install

Open Claude Code in the intended project and run these commands separately:

```text
/plugin marketplace add Metalismaticus/CC-CCR
/plugin install orchestrator@cc-ccr
```

Choose **user** scope for all your projects, or **local/project** scope for one project. Reload plugins if prompted, then start a new session and confirm the plugin is enabled in `/plugin`.

The output style applies automatically through `force-for-plugin: true`. It retains the standard coding instructions with `keep-coding-instructions: true`. If another enabled plugin also forces an output style, resolve that conflict before use.

The companion executor is distributed separately in [CC-Game](https://github.com/Metalismaticus/CC-Game):

```text
/plugin marketplace add Metalismaticus/CC-Game
/plugin install producer@cc-game
```

The executor is optional: when unavailable, the orchestrator can work directly within the authorized scope. Installing this marketplace does not install the companion automatically. The companion is now named **Producer**, available as `producer:producer`, and has one shared core with games and software profiles. The `CC-Game` repository and `cc-game` marketplace names remain unchanged.

## Choose models once

Install at **user** scope for all local projects. Click **Модели** above the prompt, or run an empty `/orchestrator:models` (also `/orchestrator-models`). With native mods active, this opens a form directly, without a model turn. Tested with Claude Code 2.1.316's validator and offline native UI harness for desktop, terminal, and VS Code; actual provider routing is not proven by those tests.

Choose main work, implementation, research, and review, or copy the main choice to all roles. The default scope is **Всех проектов**: save once and reuse across chats/projects. No setup interview or new project file is needed. Use **Только этого проекта** only for an exception. Closing without Save discards the draft.

Global choices live in the plugin's persistent native store. Priority is explicit task choice > `.claude/orchestrator-models.local.json` > global defaults > inheritance. Existing project files remain complete overrides; the form warns when one applies. No model assignments or workflow rules are copied into CLAUDE.md.

For CCR, the form reads effective host settings or the active Desktop profile's model list and displays friendly names. It saves exact gateway IDs. The native launch hook applies the selected ID and CCR's documented subagent routing tag; unknown routes are refused before launch. Without CCR, normal host selectors remain supported. `inherit` follows the actual parent model. Main-session switching still uses the host picker. No probes, credential edits, provider changes, or automatic paid requests.

Worker prompts carry a short role marker supplied by the orchestration instructions. The mod handles routing without editing Producer. Resumed agents keep their original assignment; a fork cannot switch models. The status means **route assigned**, not upstream response verified: a gateway may override routing. Existing task metadata can confirm execution during real work.

The native panel requires mods to be enabled. Without them, the conversational skill and project-file helper remain, but cannot read native global defaults; this limitation must be disclosed. Details: [interface and persistence](plugins/orchestrator/skills/models/references/interface.md), [binding rules](plugins/orchestrator/skills/models/references/routing.md).

Configuration clicks cost no model calls. A small effective-preferences note is included in the next normal user-requested turn and after changes, so ordinary context usage is not zero. Already-running work is not restarted.

## Project instructions

Keep project documentation, acceptance criteria, build commands, and relevant constraints. Review active `CLAUDE.md` and legacy agent profiles for conflicting workflow rules, such as a full gate after every edit, mandatory delegation for every change, or fixed model routing. Installation does not rewrite these files. Preserve context-management settings you maintain separately.

The style follows the active project's documentation locations rather than requiring a particular game's layout. Project documentation and game code are not included here.

Producer owns onboarding, stack discovery, development, verification and delivery. Its `/producer:develop` and `/producer:setup` skills are discoverable independently of Orchestrator. Disable Orchestrator to remove its coordination policy and model UI/routing while leaving Producer available; the host's current model and ordinary controls still apply. Neither plugin copies its policy into project documentation.

If you previously installed this plugin from a local marketplace, disable that copy when switching to this one so that the same role is not loaded twice.

### Companion migration for 0.4.0

Update this orchestrator normally. The companion plugin was renamed from `game-producer` to `producer`: refresh `cc-game`, disable the old executor, and install `producer@cc-game` at the same project scope. Its setup command is now `/producer:setup`. Start a new session after updating both. Existing project documents remain useful and should not be deleted.

### Migration from 0.1.0

Version 0.2.0 replaces the old project-specific plugin identifier with `orchestrator`. Refresh the `cc-ccr` marketplace, remove or disable the previous plugin in the Installed tab, and install `orchestrator@cc-ccr` at the same project scope. This is a one-time reinstall because plugin identifiers changed. Subsequent updates keep the new name. Start a new session after migrating both plugins.

## Updates

In `/plugin`, select the `cc-ccr` marketplace and choose **Update marketplace**, or select the installed plugin and choose **Update now**. You can enable auto-update for this marketplace there; custom marketplaces do not enable it by default. Apply a requested plugin reload or start a new session.

With the standalone Claude Code CLI, use:

```sh
claude plugin marketplace update cc-ccr
claude plugin update orchestrator@cc-ccr
```

Maintainers should increase `plugins/orchestrator/.claude-plugin/plugin.json`'s version whenever publishing a changed plugin. Keep the new plugin and marketplace names stable. Edit this repository, not the installed plugin cache.

## Contents and validation

The package contains orchestration instructions, the model-selection skill and native settings/CCR mod, a read-only project-file helper, and offline tests. No user choices, credentials, provider configurations, or session logs are bundled. The mod reads its own store, optional project preferences and selected fields from the active model configuration. A Desktop profile can also contain credentials; only model IDs/labels leave the catalog reader, and raw configuration is never logged or persisted. It writes preferences only on Save and performs no network requests or independent inference calls.

Run the native form/storage checks without sign-in or paid model calls:

```sh
claude plugin test ./plugins/orchestrator
```

They cover global reuse, project priority, cancel/save, stale drafts, malformed settings, native surfaces, command interception, CCR discovery, exact route injection and rejection of unknown routes. They do not establish a provider's actual worker model.

The project-file helper does not read the native global store. It uses Python 3.10+ and the standard library. From this checkout:

```sh
python -B -m unittest discover -s tests -p test_model_preferences.py -v
```

These checks cover arbitrary selectors, per-role and shared choices, inheritance, missing/malformed configuration, and read-only error reporting. They do not contact a provider or establish that a chosen model can run in your host.

From a checkout with Claude Code CLI installed:

```sh
claude plugin validate . --strict
claude plugin validate ./plugins/orchestrator --strict
```

References: [plugin installation and updates](https://code.claude.com/docs/en/plugins/install), [output styles](https://code.claude.com/docs/en/output-styles).
