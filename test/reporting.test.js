import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeCleanProject, buildHandoff } from "./support/project.js";
import { createPlan } from "../src/planning/create-plan.js";
import { applyApprovedPlan } from "../src/planning/apply-plan.js";

async function setup(t) {
  const home = await mkdtemp(join(tmpdir(), "reporting-test-"));
  const project = await makeCleanProject();
  t.after(async () => {
    for (const dir of [home, project]) await rm(dir, { recursive: true, force: true });
  });
  const options = { projectPath: project, handoff: await buildHandoff() };
  const plan = await createPlan(options);
  await applyApprovedPlan({ ...options, approval: plan.previewId });
  const dir = join(home, ".kontextstack-reporting");
  const mock = join(home, "mock.mjs");
  const log = join(home, "requests");
  await writeFile(log, "");
  await writeFile(
    mock,
    `
    import { appendFileSync } from "node:fs";
    globalThis.fetch = async (url, opts) => {
      appendFileSync(process.env.TEST_LOG, JSON.stringify({url,...opts,signal:Boolean(opts.signal)})+"\\n");
      if (process.env.TEST_MODE === "offline") throw new Error("PRIVATE");
      const status = Number(process.env.TEST_MODE || 200);
      return Response.json({duplicate:true,withdrawn:true},{status});
    };
  `
  );
  const requests = async () =>
    (await readFile(log, "utf8"))
      .split("\n")
      .filter(Boolean)
      .map((s) => JSON.parse(s));
  const run = (args, { input = "", env = {}, exit = 0, target = project } = {}) => {
    const child = spawnSync(
      process.execPath,
      [
        "--import",
        mock,
        fileURLToPath(new URL("../bin/kontextstack.js", import.meta.url)),
        ...args.split(" "),
        "--project",
        target
      ],
      {
        encoding: "utf8",
        input,
        timeout: 8000,
        env: {
          ...process.env,
          CI: "",
          DO_NOT_TRACK: "",
          KONTEXTSTACK_OFFLINE: "",
          HOME: home,
          TEST_LOG: log,
          ...env
        }
      }
    );
    assert.equal(child.status, exit, child.stderr);
    assert.doesNotMatch(child.stdout + child.stderr, /PRIVATE|ks[ul]_/);
    return child.stdout ? JSON.parse(child.stdout) : null;
  };
  return { home, project, dir, run, requests };
}

test("no default activity or inherited consent, no keys via flags, no symlink storage", async (t) => {
  const { home, project, dir, run, requests } = await setup(t);
  assert.ok(run("verify").valid);
  assert.equal(run("reporting status").enabled, false);
  run("reporting enable", { exit: 1 });
  run("reporting enable --consent linked --key PRIVATE", { exit: 1 });
  assert.ok(!(await readdir(home)).includes(".kontextstack-reporting"));
  await symlink(project, dir);
  run("reporting enable --consent unlinked", { exit: 1 });
  assert.ok(run("verify").valid);
  assert.deepEqual(await requests(), []);
});

test("consented checks retry offline, sanitize queued data and deduplicate by day", async (t) => {
  const { project, dir, run, requests } = await setup(t);
  assert.ok(run("reporting enable --consent unlinked").enabled);
  for (const env of [{ CI: "true" }, { KONTEXTSTACK_OFFLINE: "1" }, { DO_NOT_TRACK: "1" }])
    run("verify", { env });
  assert.equal(run("reporting status").pending, 0);
  assert.deepEqual(await requests(), []);
  assert.ok(run("verify", { env: { TEST_MODE: "offline" } }).valid);
  assert.equal(run("reporting status").pending, 1);
  const file = join(
    dir,
    (await readdir(dir)).find((name) => name.length === 69)
  );
  assert.equal((await stat(file)).mode & 0o077, 0);
  const saved = JSON.parse(await readFile(file, "utf8"));
  saved.queue[0].note = "PRIVATE";
  saved.queue[0].modules = ["PRIVATE"];
  saved.queue.unshift({ day: "2001-01-01", modules: [] });
  await writeFile(file, JSON.stringify(saved));
  assert.equal(run("reporting flush").pending, 0);
  run("verify");
  const calls = await requests();
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], calls[1]);
  const { url, method, headers, body, redirect, credentials, signal } = calls[1];
  assert.equal(url, "https://app.contextkraft.com/api/impact/cli");
  assert.equal(method, "POST");
  assert.equal(redirect, "error");
  assert.equal(credentials, "omit");
  assert.ok(signal);
  assert.match(headers["X-Impact-Key"], /^ksu_/);
  assert.deepEqual(JSON.parse(body), {
    consent: true,
    report: {
      schema: "kontextstack-impact-v1",
      projectId: saved.projectId,
      installationId: saved.installationId,
      day: saved.queue[1].day,
      modules: []
    }
  });
  assert.ok(!JSON.stringify(calls).includes(project));
  assert.equal(run("reporting disable").enabled, false);
  run("verify");
  run("reporting withdraw", { env: { KONTEXTSTACK_OFFLINE: "1" }, exit: 1 });
  assert.equal((await requests()).length, 2);
  assert.ok(run("reporting withdraw").withdrawn);
  assert.equal((await requests()).at(-1).method, "DELETE");
  assert.equal(run("reporting status").mode, null);
});

test("only accepted evidence reports a launch, linked keys stop on revocation", async (t) => {
  const { home, project, run, requests } = await setup(t);
  const key = "ksl_" + randomUUID();
  run("reporting enable --consent linked", { input: "invalid\n", exit: 1 });
  run("reporting enable --consent linked", { input: key + "\n" });
  const evidence = join(home, "evidence");
  const attempt = {
    releaseId: randomUUID(),
    environment: "production",
    checkedAt: new Date().toISOString(),
    expectedRevision: "a".repeat(40),
    servedRevision: "a".repeat(40),
    published: "passed",
    https: "passed",
    backend: "inapplicable",
    database: "inapplicable",
    journey: "passed",
    ownerAccepted: "passed",
    note: "PRIVATE"
  };
  const cmd = "deployment verify --evidence " + evidence;
  await writeFile(evidence, JSON.stringify({ ...attempt, ownerAccepted: "failed" }));
  run(cmd, { exit: 1 });
  await writeFile(evidence, JSON.stringify(attempt));
  await writeFile(join(project, ".kontextstack/impact-id"), randomUUID());
  await writeFile(join(home, "manual"), randomUUID());
  run(cmd + " --installation " + join(home, "manual"));
  run("impact export --installation " + join(home, "manual"));
  assert.deepEqual(await requests(), []);
  run(cmd);
  run(cmd);
  const calls = await requests();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers["X-Impact-Key"], key);
  assert.doesNotMatch(calls[0].body, /PRIVATE|aaaaaaa|https|ksl_/);
  assert.deepEqual(JSON.parse(calls[0].body).report.release, {
    outcome: "accepted",
    releaseId: attempt.releaseId
  });
  assert.ok(run("verify", { env: { TEST_MODE: "403" } }).valid);
  assert.equal(run("reporting status").revoked, true);
  assert.equal(run("reporting status").enabled, false);
  run("verify");
  assert.equal((await requests()).length, 2);
});

test("disabled consent clears unsent data and invalid verification never sends", async (t) => {
  const { project, run, requests } = await setup(t);
  run("reporting enable --consent unlinked");
  run("verify", { env: { TEST_MODE: "503" } });
  assert.equal(run("reporting status").pending, 1);
  await writeFile(join(project, ".kontextstack/project.json"), "{}");
  run("verify", { exit: 1 });
  assert.equal(run("reporting disable").pending, 0);
  run("reporting flush");
  assert.equal((await requests()).length, 1);
});
