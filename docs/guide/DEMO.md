# Preview a ChatGPT Sites handoff in 60 seconds

A fictional course platform has a new public site and an existing student app.
The owner wants to keep them in one repository. Watch the CLI check the
handoff before anyone changes a file.

![Six steps from a local check to a read-only handoff preview](../assets/preview.gif)

## Follow along

The animation shows excerpts from the stable CLI in a disposable Git repository.
The preview ID is shortened. The [example handoff](../../examples/chatgpt-sites-handoff/handoff.json)
names `example/learning-platform`. Use the real approved handoff for your own
repository. A different repository should fail the identity check.

1. Open a clean project folder and put its approved handoff one directory above it.
2. Run `kontextstack doctor` and check for `"healthy": true`.
3. Run `kontextstack validate --handoff ../handoff.json` to check the file.
4. Run `kontextstack inspect --project .` to confirm the repository and branch.
5. Run `kontextstack preview --project . --handoff ../handoff.json`. Check the
   proposed files and confirm `"writePerformed": false`.
6. Stop to review the plan. Follow the [first handoff guide](FIRST_HANDOFF.md)
   before applying changes. Publishing requires a separate decision.

## Give your agent a task

**ChatGPT Sites export.** Open the exported files in your chosen coding agent.
Ask it to identify what the export contains, which services the app still
needs, and whether it belongs in an existing repository. Confirm your choice
before creating a handoff in [ContextKraft](https://contextkraft.com/guide/handoff).

**Codex or Claude Code.** With the CLI installed and your project open, try
this read-only prompt in an agent that can run local shell commands.

> Read the repository instructions and DESIGN.md. Run kontextstack doctor,
> inspect this project, and compare the current branch and repository with
> the approved handoff in ../handoff.json. If they match, validate the handoff
> and preview the changes. List conflicts and proposed files. Stop before
> writing files, applying the plan, pushing code, or changing hosting.

## See a real release

[ContextKraft’s public guide](https://contextkraft.com/guide) is a live example
of the companion workflow. The [release record](../releases/0.6.0-alpha.2.md)
shows how the team verified the published toolkit against the guides and
checked the hosted release. For your own project, start with the
[custom domain guide](https://contextkraft.com/guide/capability/domain-cpanel).
