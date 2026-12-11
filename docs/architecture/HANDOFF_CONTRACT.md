# Handoff Contract

KontextStack keeps five artifact roles distinct:

1. **Intent ContextPack** — intended purpose, users, outcomes, constraints and
   architecture direction.
2. **Current-State Snapshot** — repository-grounded implementation facts,
   freshness, tests, drift, risks and unknowns.
3. **Reconciled ContextPack** — intended, observed and decided values without
   rewriting disagreement away.
4. **Handoff Pack** — the bounded, schema-valid input for one current goal.
5. **Handoff Receipt** — the target-project record of the exact preview, module,
   source and files applied.

Machine-readable JSON uses exact schema versions; Markdown carries human review
context. Handoff Packs do not contain credentials, session URLs, dumps, user
records, or complete proprietary source.

Repository evidence proves what is implemented. It does not prove product
approval or production acceptance. Explicit user/project decisions can
supersede old intent, but the transition remains visible.

Legacy Handoff Pack v1 remains readable at
[`schemas/handoff/v1.json`](../../schemas/handoff/v1.json). New ContextKraft
handoffs use repository-boundary-aware v2 at
[`schemas/handoff/v2.json`](../../schemas/handoff/v2.json). Unsupported future
schema versions fail closed.

## Repository and release boundary

Handoff Pack v2 separates builder origin from architecture. `chatgpt-sites` or
`ai-studio` records where implementation began; neither value authorizes a new
repository, runtime, database, domain or deployment path.

Before v2 validates, the owner must approve:

- the canonical implementation repository;
- reuse, standalone, independently owned or temporary-split strategy;
- unified, independent or temporary release unit;
- related repositories and whether each is active, candidate, rollback evidence
  or retired;
- shared journeys/capabilities and systems of record;
- the reason for unification or separation;
- temporary bridges and their documented status;
- a project-owned decision record; and
- at least one condition that reopens the decision.

KontextStack checks that the canonical decision matches the target repository.
It does not decide the architecture automatically or inspect unrelated sibling
repositories.

## ContextKraft design system

The ContextKraft build package can provide a repository-root `DESIGN.md`,
`design-tokens.css`, and `contextkraft-design.json`. Keep the three files together
in the canonical implementation repository. The built interface should use the
shared tokens and follow the same design contract on future changes.

The manifest uses schema `contextkraft-design-system/v1`. Its `files` object names
the two fixed paths and their lowercase SHA-256 hashes of UTF-8 text with LF
line endings. `revision` is the lowercase SHA-256 of compact JSON with the
`DESIGN.md` key first and `design-tokens.css` second. KontextStack checks the
local hashes during inspection and preview without exposing file contents. A
present but invalid export blocks apply. A verified revision is recorded in the
receipt and continuation prompt. `verify` reports a mismatch with that receipt
if the owner later changes the export. Hash verification establishes integrity;
the owner reviews design changes and the target project checks browser behavior.

Projects with a root `DESIGN.md` alone can continue using it as their project
design record. Existing Handoff Pack formats also remain supported.
