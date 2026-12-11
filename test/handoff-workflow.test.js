import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { createPlan, publicPlan } from "../src/planning/create-plan.js";
import { applyApprovedPlan } from "../src/planning/apply-plan.js";
import { verifyProject } from "../src/verification/verify-project.js";
import { verifyProjectModules } from "../src/modules/lifecycle.js";
import { GENERATED_PATHS } from "../src/core/constants.js";
import { sha256 } from "../src/core/json.js";
import { inspectDesignSystem } from "../src/inspection/design-system.js";
import { buildChatgptSitesHandoff, buildHandoff, commitAll, makeCleanProject, projectCommit } from "./support/project.js";

async function pathExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

test("preview is deterministic and does not write target files", async (t) => {
  const projectRoot = await makeCleanProject();
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  const handoff = await buildHandoff({
    project: {
      name: "Example Project",
      repository: "example/example-project",
      expectedBranch: "main",
      expectedCommit: projectCommit(projectRoot),
      localPath: ""
    }
  });

  const first = await createPlan({ projectPath: projectRoot, handoff });
  const second = await createPlan({ projectPath: projectRoot, handoff });
  assert.equal(first.status, "ready");
  assert.equal(first.writePerformed, false);
  assert.equal(first.previewId, second.previewId);
  assert.deepEqual(publicPlan(first), publicPlan(second));
  assert.ok(first.actions.every((action) => action.action === "add"));
  for (const relativePath of GENERATED_PATHS) {
    assert.equal(await pathExists(path.join(projectRoot, relativePath)), false);
  }
});

test("apply requires the exact preview and writes only declared records", async (t) => {
  const projectRoot = await makeCleanProject();
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  const handoff = await buildHandoff({
    project: {
      name: "Example Project",
      repository: "example/example-project",
      expectedBranch: "main",
      expectedCommit: projectCommit(projectRoot),
      localPath: ""
    }
  });
  const plan = await createPlan({ projectPath: projectRoot, handoff });

  await assert.rejects(
    applyApprovedPlan({ projectPath: projectRoot, handoff, approval: "sha256-wrong" }),
    /exactly match/
  );
  const result = await applyApprovedPlan({ projectPath: projectRoot, handoff, approval: plan.previewId });
  assert.deepEqual([...result.added].sort(), [...GENERATED_PATHS].sort());

  const verification = await verifyProject(projectRoot);
  assert.equal(verification.valid, true);
  const moduleVerification = await verifyProjectModules(projectRoot);
  assert.equal(moduleVerification.valid, true);
  const original = await readFile(path.join(projectRoot, "index.html"), "utf8");
  assert.equal(original, "<!doctype html><title>Fixture</title>\n");
});

test("dirty targets and existing differing output block apply", async (t) => {
  const projectRoot = await makeCleanProject();
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  await writeFile(path.join(projectRoot, "KONTEXTSTACK-NOTICE.txt"), "project-owned existing notice\n", "utf8");
  const commit = commitAll(projectRoot);
  const handoff = await buildHandoff({
    project: {
      name: "Example Project",
      repository: "example/example-project",
      expectedBranch: "main",
      expectedCommit: commit,
      localPath: ""
    }
  });

  const conflictPlan = await createPlan({ projectPath: projectRoot, handoff });
  assert.equal(conflictPlan.status, "blocked");
  assert.ok(conflictPlan.actions.some((action) => action.target === "KONTEXTSTACK-NOTICE.txt" && action.action === "conflict"));

  await writeFile(path.join(projectRoot, "uncommitted.txt"), "dirty\n", "utf8");
  const dirtyPlan = await createPlan({ projectPath: projectRoot, handoff });
  assert.ok(dirtyPlan.conflicts.some((conflict) => conflict.includes("working tree is dirty")));
});

test("ChatGPT Sites v2 decisions are preserved in project-owned handoff records", async (t) => {
  const projectRoot = await makeCleanProject();
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  const handoff = await buildChatgptSitesHandoff({
    project: {
      name: "Academy Example",
      repository: "example/example-project",
      expectedBranch: "main",
      expectedCommit: projectCommit(projectRoot),
      localPath: ""
    },
    architecture: {
      ...(await buildChatgptSitesHandoff()).architecture,
      canonicalRepository: "example/example-project"
    }
  });
  const plan = await createPlan({ projectPath: projectRoot, handoff });
  assert.equal(plan.status, "ready");
  await applyApprovedPlan({ projectPath: projectRoot, handoff, approval: plan.previewId });

  const projectRecord = JSON.parse(await readFile(path.join(projectRoot, ".kontextstack", "project.json"), "utf8"));
  assert.equal(projectRecord.handoff.sourceTrack, "chatgpt-sites");
  assert.equal(projectRecord.handoff.architecture.releaseUnit, "unified");
  assert.equal(projectRecord.handoff.architecture.canonicalRepository, "example/example-project");

  const receipt = await readFile(path.join(projectRoot, "docs", "kontextstack", "HANDOFF_RECEIPT.md"), "utf8");
  assert.match(receipt, /Repository and release boundary/);
  assert.match(receipt, /rollback-evidence/);
  assert.match(receipt, /Reopen this decision when/);
});

test("follow-up handoffs pin the reviewed design revision and surface drift", async (t) => {
  const projectRoot = await makeCleanProject();
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  const designPath = path.join(projectRoot, "DESIGN.md");
  const tokensPath = path.join(projectRoot, "design-tokens.css");
  const manifestPath = path.join(projectRoot, "contextkraft-design.json");
  const rules = "# Design system\n\nUse the approved palette.\n";
  const tokens = ":root { --ds-color-action-primary: #17423a; }\n";
  await writeFile(designPath, rules);
  assert.equal((await inspectDesignSystem(projectRoot)).status, "unversioned");
  await writeFile(tokensPath, tokens.replaceAll("\n", "\r\n"));
  const files = { "DESIGN.md": sha256(rules), "design-tokens.css": sha256(tokens) };
  const revision = sha256(JSON.stringify(files));
  const manifest = { schema: "contextkraft-design-system/v1", revision, files };
  await writeFile(manifestPath, JSON.stringify(manifest));
  const handoff = await buildChatgptSitesHandoff({
    project: {
      name: "Example Project",
      repository: "example/example-project",
      expectedBranch: "main",
      expectedCommit: commitAll(projectRoot),
      localPath: ""
    },
    architecture: {
      ...(await buildChatgptSitesHandoff()).architecture,
      canonicalRepository: "example/example-project"
    }
  });
  const plan = await createPlan({ projectPath: projectRoot, handoff });
  assert.equal(plan.status, "ready");
  assert.equal(plan.designSystem.revision, revision);
  await applyApprovedPlan({ projectPath: projectRoot, handoff, approval: plan.previewId });
  const projectRecord = JSON.parse(await readFile(path.join(projectRoot, ".kontextstack/project.json"), "utf8"));
  assert.equal(projectRecord.handoff.designSystem.revision, revision);
  const continuation = await readFile(path.join(projectRoot, "docs/kontextstack/CONTINUE_IN_CODEX.md"), "utf8");
  assert.match(continuation, /Before UI work, read `contextkraft-design.json`, `DESIGN.md`, `design-tokens.css`/);
  assert.ok(continuation.includes(revision));
  assert.equal((await verifyProject(projectRoot)).valid, true);

  const changedTokens = tokens.replace("#17423a", "#c83251");
  await writeFile(tokensPath, changedTokens);
  const drift = await createPlan({ projectPath: projectRoot, handoff });
  assert.equal(drift.status, "blocked");
  assert.ok(drift.conflicts.some(message => message.includes("design-tokens.css differs")));
  const changedFiles = { ...files, "design-tokens.css": sha256(changedTokens) };
  await writeFile(manifestPath, JSON.stringify({ ...manifest, files: changedFiles, revision: sha256(JSON.stringify(changedFiles)) }));
  assert.equal((await inspectDesignSystem(projectRoot)).status, "verified");
  assert.equal((await verifyProject(projectRoot)).valid, false);

  await rm(tokensPath);
  await symlink(designPath, tokensPath);
  assert.equal((await inspectDesignSystem(projectRoot)).status, "invalid");
});
