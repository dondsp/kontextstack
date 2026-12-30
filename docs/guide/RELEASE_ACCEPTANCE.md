# Release acceptance record

Copy this record into the target project for each production release. Use it
with the current `github-cpanel-deploy` and `production-operations` kit checklists
when those modules apply. The project keeps its own records, evidence and
approval. Provider actions continue through its authorized release workflow.

## Release identity

| Field | Reviewed value or evidence |
| --- | --- |
| Canonical repository and exact commit | |
| Release unit, audience and owner | |
| Approved design revision or repository design reference | |
| Proposed product change and affected routes or states | |
| CI run and approved deployment window | |

## Deployed surfaces

Use one row per independently built or deployed surface. Record an explicit
status and evidence reference for each step. Example surfaces include a public
static site, a separate app hostname, a same-origin endpoint, and an admin
workspace. Skip entries that are outside the selected release scope.

| Surface and target | Source and artifact inventory or digest | Published revision | Verification and recovery |
| --- | --- | --- | --- |
| Public files and canonical URL | | | |
| Private runtime or host handler and mount | | | |
| Admin surface and access policy | | | |
| Data migration or storage target | | | |

## Acceptance evidence

Choose **passed**, **failed**, **unverified**, or **inapplicable** for each
applicable row. Record which revision, environment, audience or authorized test
recipient was checked. Explain inapplicable results. Use synthetic fixtures
and redacted evidence references. Keep credentials, private payloads, and real
customer records out of this record.

| Check | Result | Evidence reference and limits |
| --- | --- | --- |
| Intended audience can access the correct release over HTTPS | | |
| Hosted manifest matches served assets, canonical redirects, direct visits, refresh, missing routes and cache behavior | | |
| Browser checks match the approved design on affected mobile and desktop states | | |
| Private runtime serves the expected revision and health result | | |
| Public journey works with validation, success and retry states | | |
| Sign-in, registration policy and authorized/denied admin actions work as approved | | |
| Migration and independent restore rehearsal are recorded | | |
| Test submission reaches the intended durable store | | |
| Booking, if applicable, reaches the intended confirmation state | | |
| Mail transport accepts the authorized test message | | |
| The actual test inbox receives the matching message | | |
| Owner accepts the launch scope or eligible activation | | |

A privately shared preview can pass its browser checks while live capabilities
remain unverified. Successful validation, a saved record, transport acceptance
and inbox receipt each require their own evidence. If the recipient or runtime
changes, record earlier evidence against the earlier target.

## Recovery

| Recovery action | Last verified input and procedure | Evidence, owner and limits |
| --- | --- | --- |
| Restore or redeploy public files | | |
| Roll back private runtime and restart | | |
| Reverse routing or restore the front-end mount | | |
| Recover data through a checked forward fix or backup restore | | |
| Disable the capability or return to the approved preview state | | |

Record the final owner decision, unresolved items and observation window. Keep
the release record with the canonical project and link it from later handoffs.

## Optional release checks

[Check production evidence offline and choose whether to share a report](IMPACT.md).
