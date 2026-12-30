# Optional project and release reporting

Use these commands from a checkout containing this guide. They do not require an
account or network access. The published 0.5.2 CLI predates these commands.
Run the normal handoff and verification first. Skipping reporting changes nothing.

## Check a production release offline

Have the project's release workflow and owner complete the [acceptance record](RELEASE_ACCEPTANCE.md).
Use a fresh random UUID per deployment attempt, reused for retries of that report.
Save the results locally as JSON. Replace every placeholder with actual evidence.

~~~json
{
  "environment": "production",
  "releaseId": "<UUID v4 for this deployment>",
  "checkedAt": "<ISO date and time of the checks>",
  "expectedRevision": "<full approved commit>",
  "servedRevision": "<full revision confirmed by live assets or runtime>",
  "published": "passed",
  "https": "passed",
  "journey": "passed",
  "ownerAccepted": "passed",
  "backend": "inapplicable",
  "database": "inapplicable"
}
~~~

Use passed or failed for each check. Only backend and database may be inapplicable,
and only if genuinely unused. The matching installed kits require a result.
Use the actual served revision from the target. For a failed deployment with no
served revision, retain the incomplete evidence locally and do not claim success.

~~~sh
node bin/kontextstack.js deployment verify --project "$PROJECT" --evidence "$EVIDENCE"
~~~

The CLI checks project files and the supplied production results within 24 hours.
It does not probe a host. Failed outcomes exit nonzero. Missing, stale or preview
evidence produces no report. Keep full acceptance records private.

## Share a report by choice

From the checkout, set PROJECT to your project directory. Create one random ID
per installation outside the project and one per project. These shell redirects
are explicit file writes. Keep existing IDs and reuse them across updates.
Share the project ID with teammates for the same project. Give independent forks
new IDs. Keep the installation ID private. IDs can link reports over time.

~~~sh
(umask 077; set -C; node bin/kontextstack.js impact id > "$HOME/.kontextstack-installation")
(set -C; node bin/kontextstack.js impact id > "$PROJECT/.kontextstack/impact-id")
node bin/kontextstack.js impact export --project "$PROJECT" --installation "$HOME/.kontextstack-installation"
node bin/kontextstack.js deployment verify --project "$PROJECT" --evidence "$EVIDENCE" --installation "$HOME/.kontextstack-installation"
~~~

Review the JSON and optionally paste **only the report** into
[ContextKraft reporting](https://app.contextkraft.com/kontextstack/report)
once that companion is available. You choose each submission. No background
collection occurs. Only the two random IDs, UTC day, known module names, schema
and optional release UUID and outcome are included. A browser deletion key or
an explicitly linked account lets you withdraw reports. Public display requires
a separate submission and review. A local pass alone is self-reported.
