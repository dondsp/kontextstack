import { constants } from "node:fs";
import { lstat, open } from "node:fs/promises";
import path from "node:path";
import { sha256 } from "../core/json.js";

export const DESIGN_MANIFEST = "contextkraft-design.json";
const designPaths = ["DESIGN.md", "design-tokens.css"];
const sha256Pattern = /^[a-f0-9]{64}$/;
const maxFileBytes = 256 * 1024;
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

async function readDesignFile(filePath) {
  const entry = await lstat(filePath);
  if (!entry.isFile() || entry.size > maxFileBytes) throw new Error("Unusable design file.");
  const handle = await open(filePath, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maxFileBytes) throw new Error("Unusable design file.");
    // Hash the canonical LF text from the export even on CRLF Git checkouts.
    const content = await handle.readFile();
    if (content.length > maxFileBytes) throw new Error("Unusable design file.");
    return utf8.decode(content).replaceAll("\r\n", "\n");
  } finally {
    await handle.close();
  }
}

export async function inspectDesignSystem(root) {
  let manifest;
  try {
    manifest = JSON.parse(await readDesignFile(path.join(root, DESIGN_MANIFEST)));
  } catch (error) {
    if (error.code === "ENOENT") {
      const design = await lstat(path.join(root, "DESIGN.md")).catch(() => null);
      return design?.isFile() ? { status: "unversioned", paths: ["DESIGN.md"] } : { status: "unrecorded" };
    }
    return { status: "invalid", reason: "The design manifest must be a readable JSON file." };
  }

  if (manifest?.schema !== "contextkraft-design-system/v1" ||
      typeof manifest.revision !== "string" || !sha256Pattern.test(manifest.revision) ||
      !manifest.files || Object.keys(manifest.files).length !== designPaths.length ||
      !designPaths.every(file => typeof manifest.files[file] === "string" && sha256Pattern.test(manifest.files[file]))) {
    return { status: "invalid", reason: "The design manifest must identify the two supported design files and their SHA-256 hashes." };
  }

  const hashes = {};
  for (const file of designPaths) {
    try {
      hashes[file] = sha256(await readDesignFile(path.join(root, file)));
    } catch {
      return { status: "invalid", reason: `${file} must be a readable, regular design file in the project root.` };
    }
    if (hashes[file] !== manifest.files[file]) {
      return { status: "invalid", reason: `${file} differs from the exported design revision.` };
    }
  }
  if (sha256(JSON.stringify(hashes)) !== manifest.revision) {
    return { status: "invalid", reason: "The reported design revision differs from the verified file hashes." };
  }
  return { status: "verified", revision: manifest.revision, paths: [DESIGN_MANIFEST, ...designPaths] };
}
