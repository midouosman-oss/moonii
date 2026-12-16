// Unit tests for lib/logSync.ts — the per-date merge used for cross-device
// daily-log synchronisation (B1). Run: node --test tests/log-sync.test.mjs
// Same harness as the other unit suites: compiles the real module with the
// repo's TypeScript into a temp dir and asserts against the compiled code.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const out = mkdtempSync(join(tmpdir(), "moonii-logsync-"));
execFileSync(process.execPath, [
  require.resolve("typescript/bin/tsc", { paths: [root] }),
  join(root, "lib/logSync.ts"),
  "--outDir", out, "--module", "commonjs", "--target", "es2020", "--strict", "--skipLibCheck",
]);
writeFileSync(join(out, "package.json"), '{"type":"commonjs"}');
const s = require(join(out, "logSync.js"));
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

const T = (min) => new Date(Date.UTC(2026, 11, 14, 10, min)).toISOString();

// A tiny simulation of the production flow in context/CycleContext.tsx:
// each device keeps its own map; sync() reads the shared server copy,
// merges, writes back only when something changed, and adopts the result.
function makeServer() { return { logs: {}, conflicts: {}, writes: 0 }; }
function makeDevice(server) {
  const d = {
    local: {},
    online: true,
    pending: false,
    save(date, data, min) { d.local = { ...d.local, [date]: s.stampLog(data, new Date(T(min))) }; return d.sync(); },
    remove(date, min) { d.local = { ...d.local, [date]: s.tombstone(new Date(T(min))) }; return d.sync(); },
    sync() {
      if (!d.online) { d.pending = true; return false; }
      const { merged, conflicts } = s.mergeLogs(d.local, server.logs, server.conflicts);
      if (JSON.stringify(merged) !== JSON.stringify(server.logs) || JSON.stringify(conflicts) !== JSON.stringify(server.conflicts)) {
        server.logs = merged; server.conflicts = conflicts; server.writes += 1;
      }
      d.local = s.mergeLogs(d.local, merged).merged;
      d.pending = false;
      return true;
    },
    visible() { return s.visibleLogs(d.local); },
  };
  return d;
}

test("1. different dates on two devices are both kept", () => {
  const server = makeServer(); const phone = makeDevice(server); const laptop = makeDevice(server);
  phone.save("2026-12-12", { moods: ["calm"] }, 1);
  laptop.save("2026-12-13", { moods: ["tired"] }, 2);
  phone.sync();
  assert.deepEqual(Object.keys(server.logs).sort(), ["2026-12-12", "2026-12-13"]);
  assert.deepEqual(Object.keys(phone.visible()).sort(), ["2026-12-12", "2026-12-13"]);
  assert.deepEqual(Object.keys(laptop.visible()).sort(), ["2026-12-12", "2026-12-13"]);
});

test("2. same date edited on both devices: newer edit wins, older is archived", () => {
  const server = makeServer(); const phone = makeDevice(server); const laptop = makeDevice(server);
  phone.save("2026-12-14", { moods: ["happy"], notes: "phone" }, 1);
  laptop.save("2026-12-14", { moods: ["anxious"], notes: "laptop" }, 5);
  phone.sync();
  assert.equal(server.logs["2026-12-14"].notes, "laptop");
  assert.equal(phone.visible()["2026-12-14"].notes, "laptop");
  assert.equal(server.conflicts["2026-12-14"].length, 1);
  assert.equal(server.conflicts["2026-12-14"][0].notes, "phone");
});

test("3. a deletion reaches the other device and is not resurrected", () => {
  const server = makeServer(); const phone = makeDevice(server); const laptop = makeDevice(server);
  phone.save("2026-12-10", { moods: ["calm"] }, 1);
  laptop.sync();
  laptop.remove("2026-12-10", 3);
  phone.sync();
  assert.equal(phone.visible()["2026-12-10"], undefined);
  assert.equal(laptop.visible()["2026-12-10"], undefined);
  assert.equal(server.logs["2026-12-10"].deleted, true);
});

test("4. edit after delete on another device wins over the older deletion", () => {
  const server = makeServer(); const phone = makeDevice(server); const laptop = makeDevice(server);
  phone.save("2026-12-09", { moods: ["calm"] }, 1); laptop.sync();
  laptop.remove("2026-12-09", 2);
  phone.save("2026-12-09", { moods: ["happy"] }, 4);
  laptop.sync();
  assert.deepEqual(laptop.visible()["2026-12-09"].moods, ["happy"]);
});

test("5. offline save is queued, then delivered on reconnection without loss", () => {
  const server = makeServer(); const phone = makeDevice(server); const laptop = makeDevice(server);
  phone.online = false;
  phone.save("2026-12-08", { sleep: "good" }, 1);
  assert.equal(phone.pending, true);
  assert.equal(server.logs["2026-12-08"], undefined);
  laptop.save("2026-12-07", { sleep: "ok" }, 2);
  phone.online = true; phone.sync();
  assert.equal(phone.pending, false);
  assert.deepEqual(Object.keys(server.logs).sort(), ["2026-12-07", "2026-12-08"]);
});

test("6. repeated synchronisation is idempotent (no extra writes, same data)", () => {
  const server = makeServer(); const phone = makeDevice(server); const laptop = makeDevice(server);
  phone.save("2026-12-01", { moods: ["calm"] }, 1);
  laptop.save("2026-12-02", { moods: ["happy"] }, 2);
  phone.sync(); laptop.sync();
  const snapshot = JSON.stringify(server); const writes = server.writes;
  phone.sync(); laptop.sync(); phone.sync();
  assert.equal(server.writes, writes);
  assert.equal(JSON.stringify(server), snapshot);
  const once = s.mergeLogs(phone.local, server.logs);
  const twice = s.mergeLogs(once.merged, server.logs);
  assert.deepEqual(twice.merged, once.merged);
});

test("7. legacy unstamped logs on both sides are combined, nothing dropped", () => {
  const local = { "2026-11-30": { moods: ["calm"], symptoms: ["cramps"], notes: "a" } };
  const remote = { "2026-11-30": { moods: ["tired"], sleep: "ok", notes: "b" } };
  const { merged, conflicts } = s.mergeLogs(local, remote);
  const day = merged["2026-11-30"];
  assert.deepEqual(day.moods.sort(), ["calm", "tired"]);
  assert.deepEqual(day.symptoms, ["cramps"]);
  assert.equal(day.sleep, "ok");
  assert.ok(day.notes.includes("a") && day.notes.includes("b"));
  assert.equal(conflicts["2026-11-30"].length, 2);
});

test("8. a stamped edit beats an unstamped legacy entry, which is archived", () => {
  const local = { "2026-11-29": s.stampLog({ moods: ["happy"] }, new Date(T(9))) };
  const remote = { "2026-11-29": { moods: ["withdrawn"] } };
  const { merged, conflicts } = s.mergeLogs(local, remote);
  assert.deepEqual(merged["2026-11-29"].moods, ["happy"]);
  assert.deepEqual(conflicts["2026-11-29"][0].moods, ["withdrawn"]);
});

test("9. equal timestamps resolve the same way on every device", () => {
  const a = { "2026-11-28": { moods: ["calm"], updatedAt: T(1) } };
  const b = { "2026-11-28": { moods: ["happy"], updatedAt: T(1) } };
  assert.deepEqual(s.mergeLogs(a, b).merged, s.mergeLogs(b, a).merged);
});

test("10. malformed server data is ignored instead of crashing or leaking", () => {
  const { merged } = s.mergeLogs({ "2026-12-01": { moods: ["calm"] } }, { "not-a-date": { x: 1 }, "2026-12-02": "bad", "2026-12-03": [1] });
  assert.deepEqual(Object.keys(merged), ["2026-12-01"]);
  assert.deepEqual(s.mergeLogs({}, null).merged, {});
});

test("11. conflict archive is bounded per date", () => {
  let conflicts = {};
  for (let i = 0; i < 9; i++) {
    conflicts = s.mergeLogs({ "2026-12-05": { notes: "x" + i, updatedAt: T(i) } }, { "2026-12-05": { notes: "y" + i, updatedAt: T(i + 1) } }, conflicts).conflicts;
  }
  assert.equal(conflicts["2026-12-05"].length, s.CONFLICT_LIMIT);
});

test("12. visibleLogs hides tombstones and internal fields", () => {
  const v = s.visibleLogs({ "2026-12-01": s.stampLog({ moods: ["calm"] }), "2026-12-02": s.tombstone() });
  assert.deepEqual(Object.keys(v), ["2026-12-01"]);
  assert.equal(v["2026-12-01"].updatedAt, undefined);
});
