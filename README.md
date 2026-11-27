# CC-CCR

Claude Code marketplace for **Orchestrator** (`orchestrator`), a main-session workflow for development projects. Version: **0.4.0**.

The plugin keeps small changes in the main session, delegates when useful, assigns one verification owner, and prevents repeated full test runs and unproductive retry loops. It does not impose a universal task deadline. It contains instructions, not a model router or API proxy.

## Install

Open Claude Code in the intended project and run these commands separately:

```text
/plugin marketplace add Metalismaticus/CC-CCR
/plugin install orchestrator@cc-ccr
```

Choose **local** (only you in this project) or **project** scope. Avoid user scope unless you want these rules in every project. Reload plugins if prompted, then start a new session and confirm the plugin is enabled in `/plugin`.

The output style applies automatically through `force-for-plugin: true`. It retains the standard coding instructions with `keep-coding-instructions: true`. If another enabled plugin also forces an output style, resolve that conflict before use.

The companion executor is distributed separately in [CC-Game](https://github.com/Metalismaticus/CC-Game):

```text
/plugin marketplace add Metalismaticus/CC-Game
/plugin install producer@cc-game
```

The executor is optional: when unavailable, the orchestrator can work directly within the authorized scope. Installing this marketplace does not install the companion automatically. The companion is now named **Producer**, available as `producer:producer`, and has one shared core with games and software profiles. The `CC-Game` repository and `cc-game` marketplace names remain unchanged.

## Project instructions

Keep project documentation, acceptance criteria, build commands, and relevant constraints. Review active `CLAUDE.md` and legacy agent profiles for conflicting workflow rules, such as a full gate after every edit, mandatory delegation for every change, or fixed model routing. Installation does not rewrite these files. Preserve context-management settings you maintain separately.

The style follows the active project's documentation locations rather than requiring a particular game's layout. Project documentation and game code are not included here.

For new or undocumented software or game projects, the orchestrator uses the companion plugin's `/producer:setup` workflow in the main conversation. It first inspects existing files, asks for missing materials or decisions, and creates minimal documentation from confirmed facts. If no documents exist, the user can describe the intent instead of preparing files in advance. Existing answers and documents are reused. Routine fixes with enough context do not require onboarding, and setup adds no routine approval gate before already authorized implementation.

Profile selection follows the requested behavior and acceptance criteria. Gameplay and playable content use games; applications, websites, services, libraries, tools, and data workflows use software. For example, a game's account service uses software even inside a game repository. A task spanning both kinds of components uses only the relevant checks from each profile, with one verification owner. An unknown empty project requires product intent before choosing a profile or stack.

The project determines the engine, languages, versions, and verification tools. Neither Rust/Bevy nor Windows is assumed. When the companion setup skill is unavailable, the orchestrator can perform the compact intake directly. Setup does not imply that an engine is installed or that a build has passed. Installation alone does not create project documents.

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

The package contains one output style and its manifest. There are no credentials, model-provider settings, hooks, MCP servers, or bundled project/session logs. Instructions guide model behavior; they do not mechanically enforce every rule. Process-tree supervision is supplied by the companion executor and only applies to commands launched through its helper.

From a checkout with Claude Code CLI installed:

```sh
claude plugin validate . --strict
claude plugin validate ./plugins/orchestrator --strict
```

References: [plugin installation and updates](https://code.claude.com/docs/en/plugins/install), [output styles](https://code.claude.com/docs/en/output-styles).
