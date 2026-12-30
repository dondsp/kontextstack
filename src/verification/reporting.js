import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { isInside, resolveProjectRoot, safeTargetPath } from "../core/paths.js";
import { idPattern, publicModules, verifiedModules } from "./impact.js";

const endpoint = "https://app.contextkraft.com/api/impact/cli";
const day = () => new Date().toISOString().slice(0, 10);
const validId = (value) => typeof value === "string" && idPattern.test(value);
const paused = () =>
  Boolean(process.env.CI || process.env.KONTEXTSTACK_OFFLINE === "1" || process.env.DO_NOT_TRACK === "1");
const hash = (value) => createHash("sha256").update(value).digest("hex");

async function readKey() {
  const input = process.stdin;
  if (input.isTTY)
    process.stderr.write(
      "Create a key at https://app.contextkraft.com/kontextstack/report\nPaste the private reporting key (hidden): "
    );
  const lines = createInterface({
    input,
    terminal: Boolean(input.isTTY),
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      }
    })
  });
  try {
    for await (const line of lines) return line.trim();
    return "";
  } finally {
    lines.close();
    if (input.isTTY) process.stderr.write("\n");
  }
}

async function details(file) {
  try {
    return await lstat(file);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function privateEntry(stat) {
  return process.platform === "win32" || (stat.uid === process.getuid() && !(stat.mode & 0o077));
}

async function readPrivate(file) {
  const stat = await details(file);
  if (!stat) return null;
  if (!stat.isFile() || !privateEntry(stat) || stat.size > 32768 || stat.nlink !== 1)
    throw new Error("Reporting storage must be private and contain only regular files.");
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    throw new Error("Cannot read the private reporting settings.");
  }
}

async function save(file, state) {
  const temp = file + "." + randomUUID();
  await writeFile(temp, JSON.stringify(state), { flag: "wx", mode: 0o600 });
  try {
    await rename(temp, file);
  } finally {
    await unlink(temp).catch(() => {});
  }
}

async function installation(dir, mode) {
  const file = join(dir, mode + ".json");
  try {
    await writeFile(file, JSON.stringify(randomUUID()), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const id = await readPrivate(file);
  if (!validId(id)) throw new Error("Invalid installation ID.");
  return id;
}

// Never forward a serialized queue object. Rebuild the allowlist even after local edits.
function cleanEvent(event) {
  const date = event?.day;
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !(Date.parse(date) >= Date.parse(day()) - 7 * 86400000) ||
    date > day() ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    !Array.isArray(event.modules)
  )
    return null;
  const clean = { day: date, modules: publicModules(event.modules) };
  if (event.release !== undefined) {
    if (!validId(event.release?.releaseId) || event.release.outcome !== "accepted") return null;
    clean.release = { releaseId: event.release.releaseId, outcome: "accepted" };
  }
  return clean;
}

function eventId(event) {
  return event.release?.releaseId ?? event.day;
}

async function transmit(state, event, signal) {
  const report = event && {
    schema: "kontextstack-impact-v1",
    installationId: state.installationId,
    projectId: state.projectId,
    ...event
  };
  try {
    const response = await fetch(endpoint, {
      method: event ? "POST" : "DELETE",
      redirect: "error",
      credentials: "omit",
      signal,
      headers: { "Content-Type": "application/json", "X-Impact-Key": state.key },
      body: event ? JSON.stringify({ consent: true, report }) : undefined
    });
    if (response.status === 403 && state.mode === "linked") return "revoked";
    if (response.status === 409 && event) return "conflict";
    if (response.ok) {
      const result = await response.json();
      if (event ? result.saved === true || result.duplicate === true : result.withdrawn === true)
        return "done";
    }
  } catch {
    /* Offline, timeout or malformed response. Never print a key or server response. */
  }
  return "pending";
}

async function deliver(state) {
  const signal = AbortSignal.timeout(2000);
  for (let count = 0; count < 3 && state.queue.length && !signal.aborted; count++) {
    const event = state.queue[0];
    const result = await transmit(state, event, signal);
    if (result === "revoked") {
      state.enabled = false;
      state.queue = [];
      delete state.key;
      state.revoked = true;
      return;
    }
    if (result === "conflict") {
      state.queue.shift();
      state.conflict = true;
      continue;
    }
    if (result !== "done") break;
    state.queue.shift();
    state.sent = [...state.sent, eventId(event)].slice(-32);
  }
}

function checkState(state) {
  const prefix = state.mode === "linked" ? "ksl_" : "ksu_";
  if (
    !["linked", "unlinked"].includes(state.mode) ||
    state.version !== 1 ||
    !validId(state.installationId) ||
    !validId(state.projectId) ||
    typeof state.key !== "string" ||
    !state.key.startsWith(prefix) ||
    !validId(state.key.slice(4))
  )
    throw new Error("Invalid reporting settings. Disable reporting before configuring it again.");
}

async function configure(root, dir, scope, mode, old) {
  if (old?.enabled) throw new Error("Disable reporting first to change consent.");
  if (old?.mode === "unlinked" && mode !== old.mode)
    throw new Error("Withdraw unlinked reports before switching modes so you keep deletion access.");
  await verifiedModules(root);
  if (old?.mode === "unlinked") {
    checkState(old);
    if (old.scope !== scope) throw new Error("Project directory changed. Withdraw the old reports first.");
    return { ...old, enabled: true };
  }
  const key = mode === "linked" ? await readKey() : "ksu_" + randomUUID();
  if (mode === "linked" && (!key.startsWith("ksl_") || !validId(key.slice(4))))
    throw new Error("Use a new key from https://app.contextkraft.com/kontextstack/report.");
  const shared = await safeTargetPath(root, ".kontextstack/impact-id");
  const info = await details(shared);
  if (info && (!info.isFile() || info.size > 64)) throw new Error("Invalid project ID file.");
  const projectId = info
    ? (await readFile(shared, "utf8")).trim()
    : old?.scope === scope && old.mode === mode
      ? old.projectId
      : randomUUID();
  const installationId = await installation(dir, mode);
  const state = {
    version: 1,
    scope,
    mode,
    enabled: true,
    key,
    installationId,
    projectId,
    queue: [],
    sent: []
  };
  checkState(state);
  if (projectId === installationId) throw new Error("Use a distinct project ID.");
  return state;
}

function status(state) {
  return {
    enabled: state?.enabled === true,
    mode: state?.mode ?? null,
    paused: paused(),
    pending: state?.queue?.length ?? 0,
    revoked: state?.revoked === true,
    conflict: state?.conflict === true
  };
}

async function run(action, project, consent, release) {
  const root = await resolveProjectRoot(project);
  const dir = join(await resolveProjectRoot(homedir()), ".kontextstack-reporting");
  if (isInside(root, dir)) throw new Error("Reporting settings must be outside the project.");
  if (action === "enable") await mkdir(dir, { recursive: true, mode: 0o700 });
  const info = await details(dir);
  if (!info) return status(null);
  if (!info.isDirectory() || !privateEntry(info))
    throw new Error("Reporting needs a private settings directory.");
  const file = join(dir, hash(root) + ".json");
  if (action !== "enable" && !(await details(file))) return status(null);
  const stat = await lstat(root);
  const scope = hash([root, stat.dev, stat.ino, stat.birthtimeMs].join("|"));

  // Serialize all changes, including delivery, so an older retry cannot undo an opt-out.
  const lock = file + ".lock";
  const holder = await details(lock);
  if (holder) {
    try {
      process.kill(await readPrivate(lock), 0);
    } catch (error) {
      if (error.code === "ESRCH") await unlink(lock);
      else throw error;
    }
  }
  try {
    await writeFile(lock, JSON.stringify(process.pid), { flag: "wx", mode: 0o600 });
  } catch {
    throw new Error("Reporting is busy. Retry this command shortly.");
  }
  try {
    let state = await readPrivate(file);
    if (action === "enable") {
      state = await configure(root, dir, scope, consent, state);
    } else if (!state) return status(null);
    else if (action === "disable" || action === "withdraw") {
      state.enabled = false;
      state.queue = [];
      state.sent = [];
      if (state.mode === "linked") delete state.key;
      await save(file, state);
      if (action === "withdraw") {
        if (state.mode === "linked")
          throw new Error(
            "Disabled locally. Delete account reports at https://app.contextkraft.com/kontextstack/report."
          );
        checkState(state);
        if (paused() || (await transmit(state, null, AbortSignal.timeout(2000))) !== "done")
          throw new Error("Disabled locally. Retry withdrawal online from this project.");
        await unlink(file);
        return { ...status(null), withdrawn: true };
      }
    } else {
      if (state.enabled !== true) return status(state);
      if (state.scope !== scope) throw new Error("Project directory changed. Disable and renew consent.");
      checkState(state);
      state.queue = state.queue.map(cleanEvent).filter(Boolean).slice(-24);
      if (action === "record") {
        const event = cleanEvent({ day: day(), modules: await verifiedModules(root), release });
        if (!event) return;
        const id = eventId(event);
        if (!state.sent.includes(id) && !state.queue.some((item) => eventId(item) === id))
          state.queue = [...state.queue, event].slice(-24);
      }
      if (action !== "status" && !paused() && state.queue.length) {
        await save(file, state);
        await deliver(state);
      }
    }
    await save(file, state);
    return status(state);
  } finally {
    await unlink(lock);
  }
}

export function reportingCommand(action, project, consent) {
  if (!["enable", "disable", "status", "flush", "withdraw"].includes(action))
    throw new Error("See reporting commands in kontextstack help.");
  if (action === "enable" && !["linked", "unlinked"].includes(consent))
    throw new Error("Choose --consent unlinked or --consent linked.");
  return run(action, project, consent);
}

export async function reportVerified(project, release) {
  if (paused()) return;
  try {
    const result = await run("record", project, undefined, release);
    if (process.stderr.isTTY && result?.enabled && result.pending)
      process.stderr.write(
        "Report queued locally. Use reporting status or reporting disable for this project.\n"
      );
    if (process.stderr.isTTY && result?.revoked)
      process.stderr.write("Linked reporting stopped. Create a new key to opt in again.\n");
  } catch {
    /* Reporting is best effort. Local verification always stands on its own. */
  }
}
