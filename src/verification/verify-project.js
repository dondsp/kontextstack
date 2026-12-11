import path from "node:path";
import { readFile } from "node:fs/promises";
import { resolveProjectRoot } from "../core/paths.js";
import { CANONICAL_SOURCE, GENERATED_PATHS } from "../core/constants.js";
import { DESIGN_MANIFEST, inspectDesignSystem } from "../inspection/design-system.js";

export async function verifyProject(projectPath) {
  const root = await resolveProjectRoot(projectPath);
  const checks = [];
  let designRevision;

  for (const relativePath of GENERATED_PATHS) {
    try {
      const content = await readFile(path.join(root, relativePath), "utf8");
      checks.push({
        path: relativePath,
        ok: content.includes(CANONICAL_SOURCE),
        reason: content.includes(CANONICAL_SOURCE) ? null : "Canonical source is missing."
      });
    } catch {
      checks.push({ path: relativePath, ok: false, reason: "File is missing or unreadable." });
    }
  }

  for (const jsonPath of [".kontextstack/project.json", ".kontextstack/modules.lock.json"]) {
    const check = checks.find((entry) => entry.path === jsonPath);
    try {
      const record = JSON.parse(await readFile(path.join(root, jsonPath), "utf8"));
      if (jsonPath === ".kontextstack/project.json") designRevision = record?.handoff?.designSystem?.revision;
    } catch {
      check.ok = false;
      check.reason = "JSON is invalid or unreadable.";
    }
  }

  const design = await inspectDesignSystem(root);
  if (designRevision || design.status === "verified" || design.status === "invalid") {
    const result = design.status !== "verified"
      ? design.reason ?? "The design manifest recorded in the handoff is missing."
      : designRevision && design.revision !== designRevision ? "The verified design export differs from the revision recorded in this handoff." : null;
    checks.push({ path: DESIGN_MANIFEST, ok: result === null, reason: result });
  }

  return {
    valid: checks.every((check) => check.ok),
    checks
  };
}
