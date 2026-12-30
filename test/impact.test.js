import test from "node:test";
import assert from "node:assert/strict";
import { writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { makeCleanProject, buildHandoff } from "./support/project.js";
import { createPlan } from "../src/planning/create-plan.js";
import { applyApprovedPlan } from "../src/planning/apply-plan.js";
import { buildReport, makeId } from "../src/verification/impact.js";

async function setup(t) {
  const project = await makeCleanProject();
  t.after(() => rm(project, { recursive: true, force: true }));
  const handoff = await buildHandoff();
  const options = { projectPath: project, handoff };
  const plan = await createPlan(options);
  await applyApprovedPlan({ ...options, approval: plan.previewId });
  const installation = join(project, "install-id");
  await writeFile(installation, makeId());
  await writeFile(join(project, ".kontextstack/impact-id"), makeId());
  return { project, installation };
}

test("reports only stable pseudonymous IDs and bundled modules after local verification", async t => {
  const options = await setup(t);
  const first = await buildReport(options);
  assert.deepEqual(Object.keys(first).sort(), ["day","installationId","modules","projectId","schema"]);
  assert.deepEqual(await buildReport(options), first);
  assert.deepEqual(first.modules, []);
  await writeFile(join(options.project, ".kontextstack/project.json"), "{}");
  await assert.rejects(buildReport(options), /verification failed/);
});

test("production evidence is checked locally and private inputs never leave the record", async t => {
  const options = await setup(t);
  options.evidence = join(options.project, "evidence.json");
  const e = { releaseId: makeId(), environment: "production", checkedAt: new Date().toISOString(),
    expectedRevision: "a".repeat(40), servedRevision: "a".repeat(40), published: "passed", https: "passed",
    backend: "inapplicable", database: "inapplicable", journey: "passed", ownerAccepted: "passed", note: "PRIVATE" };
  async function check(patch) {
    await writeFile(options.evidence, JSON.stringify({ ...e, ...patch }));
    return buildReport(options);
  }
  const report = await check({});
  assert.deepEqual(await buildReport({ project: options.project, evidence: options.evidence }), { release: report.release });
  assert.deepEqual(report.release, { releaseId: e.releaseId, outcome: "accepted" });
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE|aaaaaaa|example-project/);
  for (const patch of [{ servedRevision: "b".repeat(40) }, { https: "failed" }, { journey: "failed" }, { ownerAccepted: "failed" }])
    assert.equal((await check(patch)).release.outcome, "failed");
  for (const patch of [{ environment: "preview" }, { checkedAt: "2000-01-01" }, { database: null }, { https: "inapplicable" }])
    await assert.rejects(check(patch));
});
