import { randomUUID } from "node:crypto";
import { readFile, lstat } from "node:fs/promises";
import { resolveProjectRoot, safeTargetPath } from "../core/paths.js";
import { loadModuleLock, verifyLockedModules } from "../modules/lock.js";
import { verifyProject } from "./verify-project.js";

const known = new Set(["domain-cpanel", "static-site-cpanel", "node-cpanel", "mysql-storage",
  "auth-local", "auth-google", "github-cpanel-deploy", "production-operations"]);
export const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const revision = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;

export function makeId() {
  return randomUUID();
}

async function smallFile(file) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.size > 16384) throw new Error("Expected a small regular file.");
  return (await readFile(file, "utf8")).trim();
}

function checkRelease(evidence, modules) {
  const e = evidence;
  if (e?.environment !== "production" || typeof e.releaseId !== "string" || !idPattern.test(e.releaseId) ||
      typeof e.expectedRevision !== "string" || typeof e.servedRevision !== "string" ||
      !revision.test(e.expectedRevision) || !revision.test(e.servedRevision) ||
      typeof e.checkedAt !== "string" || !Number.isFinite(Date.parse(e.checkedAt)) ||
      Date.parse(e.checkedAt) > Date.now() || Date.parse(e.checkedAt) < Date.now() - 86400000) {
    throw new Error("Supply production evidence with a release UUID, full revisions and a check from the last 24 hours.");
  }
  const checks = ["published", "https", "journey", "ownerAccepted", "backend", "database"];
  const optional = { backend: "node-cpanel", database: "mysql-storage" };
  for (const key of checks) {
    if (["passed", "failed"].includes(e[key])) continue;
    if (Object.hasOwn(optional, key) && !modules.includes(optional[key]) && e[key] === "inapplicable") continue;
    throw new Error("Missing or unsupported production check: " + key);
  }
  const accepted = e.expectedRevision === e.servedRevision && checks.every(key => e[key] !== "failed");
  return { releaseId: e.releaseId, outcome: accepted ? "accepted" : "failed" };
}

// Emit only a fixed allowlist. No local paths, origin, private modules or commit IDs.
export function publicModules(names) {
  return [...new Set(names.filter(name => known.has(name)))].sort();
}

export async function verifiedModules(project) {
  const root = await resolveProjectRoot(project);
  const { value: lock } = await loadModuleLock(root);
  if (!lock.modules.some(m => m.name === "handoff-core") ||
      !(await verifyProject(root)).valid || !(await verifyLockedModules(root, lock)).valid) {
    throw new Error("Project or module verification failed. Fix the handoff before reporting.");
  }
  return publicModules(lock.modules.map(m => m.name));
}

export async function buildReport({ project, installation, evidence }) {
  const root = await resolveProjectRoot(project);
  const modules = await verifiedModules(root);
  let report = {};
  if (installation || !evidence) {
    const projectId = await smallFile(await safeTargetPath(root, ".kontextstack/impact-id"));
    const installationId = await smallFile(installation);
    if (!idPattern.test(projectId) || !idPattern.test(installationId) || installationId === projectId) {
      throw new Error("Use different random project and installation IDs. See impact id.");
    }
    report = { schema: "kontextstack-impact-v1", installationId, projectId, modules,
      day: new Date().toISOString().slice(0, 10) };
  }
  if (evidence) {
    let record;
    try { record = JSON.parse(await smallFile(evidence)); }
    catch { throw new Error("Cannot read production evidence as a small JSON file."); }
    report.release = checkRelease(record, modules);
  }
  return report;
}
