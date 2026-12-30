# Optional project and release reporting

Reporting starts **off**. Installation, previews and applying a handoff never send
reports. All local checks work without an account or connection. Use a CLI that
lists `reporting` in `kontextstack help`. For a source checkout, replace
`kontextstack` below with `node bin/kontextstack.js` and use the project path
instead of the example dot.

## Opt in for one verified project

In your project directory, choose **one** option. Enabling saves your choice
locally. The first successful verification after that can submit a report.

- **Unlinked** counts an installation without attributing it to a person.
  Run `kontextstack reporting enable --project . --consent unlinked`.
- **Linked** counts a participating ContextKraft account across installations.
  Sign in at [Reporting options](https://app.contextkraft.com/kontextstack/report),
  open **Automatic reporting from the CLI**, check the consent box and create a
  reporting key. Run `kontextstack reporting enable --project . --consent linked`
  and paste it at the hidden prompt. Never put it in a command, repository or
  chat. Each 180-day key binds to one project and installation on first receipt.
  It cannot read reports or publish a listing.

~~~sh
kontextstack reporting status --project .
kontextstack verify --project .
kontextstack deployment verify --project . --evidence /path/to/acceptance.json
~~~

A successful project and module integrity check can report activity once per UTC
day. An accepted deployment reports a release once per project and release UUID.
Reuse that UUID on retries. Only run the deployment command with your actual
production checks below. Failed or incomplete checks send nothing. Hosting,
builds and deployments by themselves trigger no events. The dashboard separates
reported outcomes from independently reviewed launches. A linked account is a
proxy for a builder. Offline users, nonparticipants and earlier activity are
outside these figures.

### Privacy and control

Only the schema, random installation and project UUIDs, UTC day, known module
names and any accepted release UUID and outcome go to
`https://app.contextkraft.com/api/impact/cli` over HTTPS. A separate reporting
key goes in a header. No project names, paths, URLs, source, revisions, evidence,
account details or cookies go in the report. The service hashes identifiers.
Reports can be linked over time. Network infrastructure may log IP addresses.
Public listings always require explicit permission and review.

Settings, keys and retries live in `~/.kontextstack-reporting`, outside the
project. Protect this directory like a password. It uses private permissions
on POSIX systems and inherits your profile permissions on Windows. The CLI
generates a local project UUID unless an existing `.kontextstack/impact-id`
supplies one at opt-in. Use the same random project ID for teammates to avoid
counting separate checkouts twice. Sharing IDs also makes reports linkable.
Installation IDs are separate for linked and unlinked reports.

- Set `KONTEXTSTACK_OFFLINE=1` or `DO_NOT_TRACK=1` to skip automatic collection
  and delivery. A nonempty `CI` also pauses both. No background job runs.
- Connection failure leaves local validation intact. Up to 24 reports wait
  locally. The next eligible check or `kontextstack reporting flush --project .`
  tries up to three within two seconds. Reports older than seven UTC days
  are discarded on the next use. Check pending count with `reporting status`.
  A conflict indicates the same release ID already has a different outcome.
- Run `kontextstack reporting disable --project .` to stop and discard pending
  reports immediately. This leaves past reports intact. Linked keys can be
  revoked together on the reporting page. A rejected linked key stops reporting
  without switching modes. To renew, disable locally and opt in with a new key.
- To erase unlinked submissions, use `kontextstack reporting withdraw --project .`
  **before moving or deleting the project or settings**. If offline, it stops
  locally first. Repeat online to complete deletion before switching to linked
  mode. Losing the local key can prevent withdrawal. For linked submissions,
  use **Manage or withdraw reports** on the website to delete all account
  reports, reviews, listings and revoke all reporting keys.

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

## Export a one-time report offline

The commands here always skip automatic reporting. Using a different ID for
manual and automatic reports can inflate the counts.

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
[ContextKraft reporting](https://app.contextkraft.com/kontextstack/report). You choose each submission. No background
collection occurs. Only the two random IDs, UTC day, known module names, schema
and optional release UUID and outcome are included. A browser deletion key or
an explicitly linked account lets you withdraw reports. Public display requires
a separate submission and review. A local pass alone is self-reported.
