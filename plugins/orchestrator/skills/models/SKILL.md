---
name: models
description: Configure or inspect model choices for main work, implementation, research, and review, or one model for all. Use actual host selectors; do not install providers or change credentials.
---

# Choose models by role

The native **Models** button and empty `/orchestrator:models` open a form without a model request. It saves
global defaults for all projects; project overrides are optional. See [native settings](references/interface.md).
This skill handles conversational requests and hosts without mods. Read [binding rules](references/routing.md)
before applying choices. Configure Orchestrator, not Producer or provider routing.

## Discover and choose

Reuse effective choices supplied in Orchestrator's context: explicit task choice, then the project file
`.claude/orchestrator-models.local.json`, then globals, then inheritance. Do not repeat setup in new chats or
projects. Without native mods, globals are unavailable; do not claim they are empty or invent them.
Status/read-only requests do not authorize edits.

Use current host picker/catalog metadata and launch schemas. Distinguish main-session choices from agent
selectors; remembered names, installed providers, and model self-reports prove no availability. Do not inspect
credentials, dump secret-bearing configuration, query unrelated accounts, or benchmark models.

Reuse stated choices; otherwise collect one concise selection:

- **By role:** main work, implementation, research, review; retain unchanged roles.
- **One model for all:** one selector or `inherit`, stored for all four roles.

Present exact available IDs and binding limits, with `inherit` as an explicit option. If discovery is
unavailable, ask for exact selectable IDs/host selection. An explicitly supplied ID may be saved as an
unverified preference; never invent aliases or silently substitute models. Accept any host-supported selector
without a vendor list or assumptions about quality/cost.

## Save and apply

Global defaults are saved through the native panel in the plugin's persistent store, not host settings.
Default the panel to all projects; never save a project exception unless requested. For an explicit
conversational project override, validate before replacing its file. Preserve unrelated files and disclose
malformed data without printing sensitive values or silently resetting it. Store selectors only: no
credentials, endpoints, provider settings, or rules in project Markdown. The Python helper inspects only a
project file, not the native global store; do not claim it displays effective global choices.

Apply through the host per the reference. Writing JSON or instructions cannot switch the model serving this
conversation. Keep a needed picker/new-session action pending; pass worker overrides only through supported
selectors and confirm actual inheritance. Do not modify/copy Producer or change roles/provider settings to
bypass host limits.

Return a four-role table distinguishing requested choices from applied/observed, available for next launch,
pending host action, or unverified. Catalog availability is not runtime proof; observe the next necessary
delegation instead of paid probe tasks. Disclose substitutions. Choices persist without repeated permission
questions, extra agents/review phases, retry resets, or restarts of useful running work.
