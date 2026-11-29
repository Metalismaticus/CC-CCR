---
name: models
description: Configure or inspect model choices for main work, implementation, research, and review, or one model for all. Use actual host selectors; do not install providers or change credentials.
---

# Choose models by role

Run `/orchestrator:models` or an equivalent request in the main conversation. Read [format and binding
rules](references/routing.md) before saving/applying choices. This configures Orchestrator, not Producer or
provider routing.

## Discover and choose

Identify the project root and read `.claude/orchestrator-models.local.json`. No file means inheritance without
an unsolicited interview. Status/read-only requests do not authorize edits.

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

An explicit configuration request authorizes only the project-local preference file. Validate before
replacement, preserve unrelated files, and disclose malformed existing data without printing sensitive values
or silently resetting choices. Recover only owner-confirmed choices. Store no credentials, endpoints, account
details, costs, or global settings. The optional standard-library helper validates/displays preferences; no
Python installation is required.

Apply through the host per the reference. Writing JSON or instructions cannot switch the model serving this
conversation. Keep a needed picker/new-session action pending; pass worker overrides only through supported
selectors and confirm actual inheritance. Do not modify/copy Producer or change roles/provider settings to
bypass host limits.

Return a four-role table distinguishing requested choices from applied/observed, available for next launch,
pending host action, or unverified. Catalog availability is not runtime proof; observe the next necessary
delegation instead of paid probe tasks. Disclose substitutions. Choices persist without repeated permission
questions, extra agents/review phases, retry resets, or restarts of useful running work.
