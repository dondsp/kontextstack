![KontextStack with ContextKraft. From your design system to your repository and your own domain.](docs/assets/workflow.svg)

# KontextStack

[![Stable npm version](https://img.shields.io/npm/v/kontextstack?label=npm)](https://www.npmjs.com/package/kontextstack)
[![Monthly npm downloads](https://img.shields.io/npm/dm/kontextstack)](https://www.npmjs.com/package/kontextstack)
[![CI](https://github.com/dondsp/kontextstack/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dondsp/kontextstack/actions/workflows/ci.yml)
[![Apache 2.0 license](https://img.shields.io/badge/license-Apache--2.0-17614b)](https://github.com/dondsp/kontextstack/blob/main/LICENSE)

**Build with AI. Own what you launch.**

KontextStack is an open-source command-line tool for planning how to deploy
a web app on your own domain. Use it locally with your coding agent to check
your project, preview changes and plan cPanel hosting, a Node.js backend,
MySQL, sign-in and GitHub Actions.

ContextKraft and KontextStack exist to give people who build with AI
creative control over what they make and ownership over what they launch.
[ContextKraft](https://contextkraft.com) turns your choices into a brief
and a design system. Keep [DESIGN.md](https://contextkraft.com/samples/design-system/DESIGN.md)
with your code so your agent can follow it from the first screen through
later updates. You can switch agents or hosting providers as your app grows.

[KontextStack homepage](https://contextkraft.com/kontextstack) ·
[Watch the 60-second demo](docs/guide/DEMO.md) ·
[Connect your domain](https://contextkraft.com/guide/capability/domain-cpanel)

## Try it in a minute

With Node.js 20 or newer, run the stable CLI without a global install.

```sh
npx --yes kontextstack@latest doctor
npx --yes kontextstack@latest modules available
```

Look for `"healthy": true` and the list of bundled modules. These checks
leave your project files untouched. You can also try a
[ChatGPT Sites handoff](examples/chatgpt-sites-handoff/README.md)
or use the [prompt for Codex or Claude Code](docs/guide/DEMO.md#give-your-agent-a-task).

**Choose the right version.** Stable npm `latest` helps you plan a release.
The [preview release](https://github.com/dondsp/kontextstack/blob/main/docs/releases/0.6.0-alpha.2.md)
adds implementation kits. You and your agent review the plan and perform
any changes to GitHub, hosting or databases. The CLI runs on your computer.

Start with the pinned [KontextStack sequence](docs/guide/START_HERE.md). It
lists the complete order from installation and mandatory Current-State capture
through local validation, Codex continuation and later safe updates.

## From an approved design to a running web app

1. **Choose the creative direction in ContextKraft.** Approve a palette and
   visual direction for your product so the first build follows your brand.
   Export the build package and keep `DESIGN.md`, `design-tokens.css`, and
   `contextkraft-design.json` together at the root of your project repository.
2. **Build and update with your coding agent.** Ask the agent to read the design
   files and use the shared tokens for the first build and later UI changes.
   The current KontextStack source checks the exported files during handoff,
   records the approved design revision, and reports mismatches on verification.
   See the [design system handoff contract](docs/architecture/HANDOFF_CONTRACT.md#contextkraft-design-system).
3. **Set up hosting and services.** Use the implementation kits and the
   [KontextStack deployment guides](https://contextkraft.com/kontextstack#deployment-guides) for the parts
   your app needs:

   | Capability | What it helps you set up |
   | --- | --- |
   | [Custom domain and hosting](https://contextkraft.com/guide/capability/domain-cpanel) | Serve a static site or a web app on your own domain or subdomain with HTTPS on cPanel. |
   | [Node.js backend](https://contextkraft.com/guide/capability/node-cpanel) | Run an API and server-side logic on compatible hosting. |
   | [MySQL database](https://contextkraft.com/guide/capability/mysql-storage) | Configure persistent storage and plan migrations, backups, and recovery. |
   | [Signup and sign-in](https://contextkraft.com/guide/capability/auth-local) | Add account registration and email-and-password sign-in, with optional [Google sign-in](https://contextkraft.com/guide/capability/auth-google). |
   | [Outgoing email](https://contextkraft.com/guide/capability/outgoing-email) | Follow the companion guide for verification emails, password resets, and notifications. |
   | [Admin and maintenance](https://contextkraft.com/guide/capability/admin-panel) | Follow the companion guide to plan a protected admin dashboard and maintenance access. |
   | [GitHub Actions](https://contextkraft.com/guide/capability/github-cpanel-deploy) | Configure a workflow to test, build, and deploy approved changes to your host. |
   | [Release checks and recovery](https://contextkraft.com/guide/capability/production-operations) | Check what went live, document acceptance, and prepare a rollback. |

## Updates and releases

Git tags identify immutable KontextStack versions and GitHub releases announce
the approved changes. Clone-first users can inspect their current identity and
the safe update sequence without changing files:

```bash
node bin/kontextstack.js about
node bin/kontextstack.js update guide --mode simple
git fetch origin --tags
git log HEAD..origin/main --oneline
```

After reviewing the changes and confirming the worktree is clean, update only
with a fast-forward and rerun verification:

```bash
git pull --ff-only origin main
npm ci --ignore-scripts
npm test
node bin/kontextstack.js doctor
```

Users who need a fixed teaching or production-review baseline should check out
an exact published tag instead of relying on a moving branch. KontextStack
never updates itself or a target project silently.

npm users can compare their installed version with the published version and
then request the update explicitly:

```bash
npm list --global kontextstack --depth=0
npm view kontextstack version
npm install --global kontextstack@latest
kontextstack doctor
```

## Why KontextStack

- The user's project repository remains the source of truth.
- Inspection and preview are read-only.
- Apply requires the exact preview ID and stays within the selected project.
- Modules are independently versioned and source-traceable.
- Each package release carries its exact compatible module registry; core and
  modules are never silently upgraded.
- Generated records point back to the canonical source and exact versions.
- Builder origin and repository architecture remain separate decisions. Handoff
  Pack v2 requires an approved repository/release boundary and reopening
  triggers before preview.

## Clone-first installation

```bash
git clone https://github.com/dondsp/kontextstack.git
cd kontextstack
npm ci --ignore-scripts
npm test
node bin/kontextstack.js install verify --mode simple
node bin/kontextstack.js doctor
```

## npm installation

For the implementation-kit evaluation prerelease, choose it explicitly:

```bash
npm install --global kontextstack@0.6.0-alpha.2
kontextstack doctor
```

The `next` channel is for evaluation; `latest` remains the stable planning
foundation. See the [alpha.2 implementation-kit scope and release evidence](docs/releases/0.6.0-alpha.2.md).
Existing customized records still produce upgrade conflicts.

Install the public package globally:

```bash
npm install --global kontextstack@latest
kontextstack doctor
kontextstack install contract --mode simple
```

Run an exact version without keeping a global installation:

```bash
npx kontextstack@latest doctor
```

No hosted KontextStack or npm account is required. KontextStack uses Node.js 20 or newer
and only Node.js built-ins.

Use `--mode simple` for a small or early-stage project. Use `--mode mature` for
an established project with architecture, environment, deployment, data,
authentication or operational context that needs deeper readiness checks. Both
modes install the same handoff core and remain local-first. See
[the installation guide](docs/guide/INSTALLATION.md).

## First handoff

Start with a local project clone and a reviewed Handoff Pack created from the
mandatory Current-State ContextPack. An original ContextKraft Starter
ContextPack is useful historical intent, but it never replaces current
repository extraction. See the [first handoff guide](docs/guide/FIRST_HANDOFF.md).

For projects begun in ChatGPT Sites, AI Studio or another builder, decide the
canonical implementation repository and release unit before creating or
selecting a GitHub repository. A builder project does not itself authorize a
new repository, database, runtime, domain or deployment path. KontextStack can
still read legacy Handoff Pack v1 files; new ContextKraft exports use v2.

```bash
node bin/kontextstack.js validate --handoff /path/to/handoff.json
node bin/kontextstack.js inspect --project /path/to/project
node bin/kontextstack.js preview \
  --project /path/to/project \
  --handoff /path/to/handoff.json
```

Preview prints an approval ID without writing target files. Apply only after
reviewing the exact plan:

```bash
node bin/kontextstack.js apply \
  --project /path/to/project \
  --handoff /path/to/handoff.json \
  --approve <preview-id>

node bin/kontextstack.js verify --project /path/to/project
```

KontextStack never commits or pushes the target project. It prints suggested
Git commands for the user to review.

## Commands

| Command | Purpose | Writes files |
| --- | --- | --- |
| `about` | Show version, canonical source and local Git identity | No |
| `doctor` | Check the local runtime and bundled artifacts | No |
| `install contract --mode <simple\|mature>` | Print the official, version-matched installation contract | No |
| `install verify --mode <simple\|mature>` | Verify clone integrity, attribution and canonical source trace | No |
| `validate` | Validate a Handoff Pack without printing secret values | No |
| `inspect` | Summarize a target project read-only | No |
| `preview` | Render the exact proposed handoff plan and approval ID | No |
| `apply` | Apply only the approved, safe project-owned records | Yes |
| `verify` | Check installed provenance and expected records | No |
| `modules available` | List bundled/compatible modules | No |
| `modules installed --project <directory>` | Read the selected project's module lock | No |
| `modules inspect --module <name>` | Show compatibility, permissions and declared files | No |
| `modules fingerprint --from <directory>` | Compute a portable local bundle identity | No |
| `modules import --from <directory>` | Validate and cache one exact local module version | Local cache only |
| `modules preview` | Classify an exact project module plan | No |
| `modules apply` | Apply only an exact approved module plan | Yes |
| `modules verify --project <directory>` | Verify installed module provenance and files | No |
| `update guide --mode <simple\|mature>` | Print a source-traced, fast-forward-only core update guide | No |

## Bundled modules

This prerelease bundles `handoff-core`, `domain-cpanel`, `static-site-cpanel`,
`node-cpanel`, `mysql-storage`, `auth-local`, optional `auth-google`,
`github-cpanel-deploy`, and `production-operations`. The modules generate
project-owned plans and runbooks while leaving provider, hosting, database,
identity, credential, migration, workflow, recovery, and production authority
with the human operator. Domain/static 0.3.0 and Node 0.4.0 additionally install
implementation contracts, Codex briefs, templates, checks and recovery guidance.
Their prior planning-only versions remain available with original fingerprints.

```bash
kontextstack modules available
kontextstack modules inspect --module domain-cpanel --project /path/to/project
kontextstack modules inspect --module static-site-cpanel --project /path/to/project
kontextstack modules inspect --module node-cpanel --project /path/to/project
kontextstack modules inspect --module mysql-storage --project /path/to/project
kontextstack modules inspect --module auth-local --project /path/to/project
kontextstack modules inspect --module auth-google --project /path/to/project
kontextstack modules inspect --module github-cpanel-deploy --project /path/to/project
kontextstack modules inspect --module production-operations --project /path/to/project
```

Module discovery does not authorize module execution or installation. Every
module follows inspect → preview → approval → apply → verify.

KontextStack can import reviewed portable modules from the local filesystem. It
does not contact a remote registry. Portable modules cannot use the network or
execute commands and may write only within their own project-owned documentation
and metadata namespaces. See the [module lifecycle guide](docs/guide/MODULE_LIFECYCLE.md).

## Source and ownership

The canonical source is <https://github.com/dondsp/kontextstack>. The Apache-2.0
license permits use and modification while requiring preservation of applicable
license, copyright and NOTICE attribution when redistributed. Generated
project records also retain the core and module source/version.

Direct clones retain the canonical repository as `origin`. Fork-based installs
remain traceable when `upstream` points to the canonical repository. The
read-only installation verifier detects both layouts and suggests a reviewed
`git remote` command when canonical trace is missing; it never edits remotes.

See [NOTICE](NOTICE), [LICENSE](LICENSE), [SECURITY.md](SECURITY.md), and
[CONTRIBUTING.md](CONTRIBUTING.md). Machine-readable ownership and provenance
are recorded in [kontextstack.source.json](kontextstack.source.json).

## Measuring launches

[Check release evidence locally](docs/guide/IMPACT.md) and optionally share a minimal report. Automatic reporting is off by default. Use `kontextstack reporting status --project .`
to check your choice. You can opt in per project to share successful checks and
accepted releases with or without a linked account. Set `KONTEXTSTACK_OFFLINE=1`
to pause reporting or use `kontextstack reporting disable --project .` to stop
and discard pending reports.
