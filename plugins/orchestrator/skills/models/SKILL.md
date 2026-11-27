---
name: models
description: Configure or inspect the orchestrator's model choices for main work, implementation, research, and review. Use when the owner wants to choose models by role, use one model for all roles, or change an existing model preference. Use the host's actual available model identifiers; do not install providers or change credentials.
---

# Choose models by role

Run `/orchestrator:models` in the main conversation, or use an equivalent natural-language request. Read [the preference format and runtime binding rules](references/routing.md) before changing or applying choices. This configures the orchestrator only; do not modify Producer, its profiles, or installed plugin files.

## Discover the choices

Identify the selected project root and read `.claude/orchestrator-models.local.json` if it exists. With no file, all four roles use `inherit`; do not interrupt ordinary work just to configure models. An explicit request for a status/read-only inspection does not authorize changing preferences.

Inspect model metadata and the supported model-selection parameters exposed by the current host. If the host provides a picker or model-list API, use its current entries. Distinguish models available to the main conversation from identifiers accepted when launching an agent. An installed provider, remembered model name, or model's own self-description is not availability evidence. Do not enumerate provider credentials, dump configuration containing secrets, fetch a model catalog from unrelated accounts, or run benchmarks to populate the choices.

If the available list cannot be read, ask the owner for the exact selectable model IDs/aliases or to choose them in the host. Offer `inherit` as a deliberate option, not a silent replacement. Accept arbitrary host-supported provider/model IDs; do not limit the menu to a bundled vendor list or infer that a model is better, faster, or cheaper from its name.

## Ask once, then save

Use the owner's already stated preferences. Otherwise offer these two forms:

- **By role:** main work, implementation, research, review. Present available choices with their exact IDs and any observed binding limitations. Collect the four choices in one concise exchange where practical; keep unchanged roles as they are.
- **One model for all:** choose one exact ID or `inherit`, then assign that same choice to all four roles. Do not require four repeated answers.

The owner can say that one role should inherit the active main-session model while another uses an explicit model. If models are not discoverable, save an explicitly supplied ID only as a requested preference and label availability/binding as unverified. Do not invent aliases or change provider routes to make the ID work.

Saving choices is authorized by an explicit configuration request. Write only the small project-local preference file described in the reference, preserving any unrelated project files. Validate the structure before replacing an existing valid file. For a malformed existing file, report the format problem without printing potentially sensitive values; recover only the choices the owner confirms, rather than silently resetting them. Do not put preferences in the public plugin, global settings, or project documentation. Do not store tokens, endpoints, account details, costs, or credentials.

The bundled `scripts/model_preferences.py` can validate and display this file using Python's standard library. It is optional: if Python is unavailable, validate the same documented JSON format directly rather than installing a runtime or blocking configuration. It resolves preferences only and never changes a model itself.

## Apply through the host

Apply supported selections through the host's actual controls, following the reference. A change in the current conversation's instructions cannot itself change the model serving that conversation. If the host requires the owner's model-picker action or a new session, give the exact supported next step and mark the main role pending. Do not claim it switched because a file was written.

For delegated work, pass an explicit model override only when the launch tool accepts that exact selector. `inherit` means the actual main-session model, not a literal model ID to pass blindly and not whatever a built-in worker happens to default to. Verify the worker's inheritance or binding mechanism. Do not edit or copy Producer into a new agent just to pin a model, and do not launch a different role merely to evade the host's restrictions.

Return a compact table with the four requested choices and whether each is applied/observed, available for the next launch, pending a host action, or unverified. A metadata/catalog check proves requestability, not a completed run. Verify the actual worker model on the next necessary delegation using host-reported metadata; do not spawn paid test tasks just to confirm this setup unless requested. Keep any known host substitution visible.

Do not ask for approval again at every task after the owner chose the models. These roles are model preferences, not four mandatory agents or a new review/testing pipeline. Existing scoped-work and retry limits remain unchanged; do not restart running work just because preferences changed.
