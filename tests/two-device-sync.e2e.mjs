// Two-device synchronisation test against the REAL app build (B1/B2).
//
// Runs the production web export twice in two isolated browser contexts
// ("phone" and "laptop" — separate localStorage, same account) against an
// in-memory fake Supabase (tests/support/fake-supabase.mjs).
//
// Usage:
//   EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:9999 EXPO_PUBLIC_SUPABASE_ANON_KEY=test-anon \
//     npx expo export -p web --output-dir /tmp/moonii-sync-build
//   node tests/two-device-sync.e2e.mjs /tmp/moonii-sync-build
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { startFakeSupabase } from "./support/fake-supabase.mjs";

const buildDir = process.argv[2] ?? "/tmp/moonii-sync-build";
const APP = "http://127.0.0.1:8790";
const API = "http://127.0.0.1:9999";
const UID = "user-a";
const types = { ".html": "text/html", ".js": "text/javascript", ".ttf": "font/ttf", ".png": "image/png", ".json": "application/json" };

const app = http.createServer((req, res) => {
  let p = join(buildDir, decodeURIComponent(new URL(req.url, APP).pathname));
  if (!existsSync(p) || statSync(p).isDirectory()) p = join(buildDir, "index.html");
  res.writeHead(200, { "Content-Type": types[extname(p)] ?? "application/octet-stream" });
  res.end(readFileSync(p));
}).listen(8790, "127.0.0.1");

const fake = await startFakeSupabase(9999);
const control = (body) => fetch(`${API}/__control`, { method: "POST", body: JSON.stringify(body) });
const dump = async () => (await (await fetch(`${API}/__dump`)).json())[UID]?.responses ?? {};
const log = (...a) => console.log("  ·", ...a);

const settings = { name: "Test", region: "", language: "en", country: "TH", cycleLength: 28, periodLength: 5, lastPeriodStart: "2026-12-06", notificationsEnabled: false };
const session = {
  access_token: `token-${UID}`, refresh_token: "r", token_type: "bearer", expires_in: 86400,
  expires_at: Math.floor(Date.now() / 1000) + 86400,
  user: { id: UID, aud: "authenticated", role: "authenticated", email: "a@test.local" },
};

async function device(browser, name, seedLogs) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`  [${name}] pageerror`, e.message));
  await page.goto(`${APP}/discover`);
  await page.evaluate(([s, sess, uid, logs]) => {
    localStorage.setItem("sb-127-auth-token", JSON.stringify(sess));
    localStorage.setItem(`moonii:settings:${uid}`, JSON.stringify(s));
    if (logs) localStorage.setItem(`moonii:logs:${uid}`, JSON.stringify(logs));
  }, [settings, session, UID, seedLogs]);
  return { ctx, page, name };
}
const localLogs = (d) => d.page.evaluate((uid) => JSON.parse(localStorage.getItem(`moonii:logs:${uid}`) || "{}"), UID);
const pending = (d) => d.page.evaluate((uid) => localStorage.getItem(`moonii:sync-pending:${uid}`), UID);
const open = async (d) => { await d.page.goto(`${APP}/log`); await d.page.waitForTimeout(2500); };
const visible = (m) => Object.keys(m).filter((k) => !m[k].deleted).sort();

async function saveToday(d, mood, note) {
  await open(d);
  await d.page.getByText("Today's Log").first().click();
  await d.page.waitForTimeout(600);
  await d.page.getByText(mood, { exact: true }).first().click();
  await d.page.getByPlaceholder("Write freely. This is just for you.").fill(note);
  await d.page.getByText("Save today's log").first().click();
  await d.page.waitForTimeout(2000);
}

const browser = await chromium.launch();
let failures = 0;
async function step(title, fn) {
  try { await fn(); console.log(`ok   ${title}`); } catch (e) { failures++; console.log(`FAIL ${title}\n     ${e.message}`); }
}

try {
  // Legacy data: the phone already has two old (unstamped) days on device,
  // the server has a different old day written by the previous app version.
  await fetch(`${API}/__control`, { method: "POST", body: "{}" });
  fake.rows.set(UID, { user_id: UID, responses: { cycleSettings: settings, dailyLogs: { "2026-12-01": { moods: ["tired"], notes: "from laptop (old app)" } } } });
  const phone = await device(browser, "phone", { "2026-12-02": { moods: ["calm"] }, "2026-12-03": { moods: ["happy"] } });
  const laptop = await device(browser, "laptop", null);

  await step("A. launch on phone merges server days with device days (nothing hidden or overwritten)", async () => {
    await open(phone);
    const l = await localLogs(phone); const r = (await dump()).dailyLogs;
    log("phone local:", visible(l).join(", ")); log("server     :", visible(r).join(", "));
    assert.deepEqual(visible(l), ["2026-12-01", "2026-12-02", "2026-12-03"]);
    assert.deepEqual(visible(r), ["2026-12-01", "2026-12-02", "2026-12-03"]);
  });

  await step("B. laptop (empty device) receives all three days", async () => {
    await open(laptop);
    assert.deepEqual(visible(await localLogs(laptop)), ["2026-12-01", "2026-12-02", "2026-12-03"]);
  });

  await step("C. phone saves today; laptop sees it and its own days are untouched", async () => {
    await saveToday(phone, "Calm", "phone entry");
    await open(laptop);
    const today = new Date(); const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const l = await localLogs(laptop);
    log("laptop today:", JSON.stringify({ moods: l[key]?.moods, notes: l[key]?.notes }));
    assert.equal(l[key].notes, "phone entry");
    assert.equal(visible(l).length, 4);
  });

  await step("D. same day edited later on laptop wins; phone's version is archived, not lost", async () => {
    await saveToday(laptop, "Tired", "laptop edit");
    await open(phone);
    const r = await dump(); const key = Object.keys(r.dailyLogs).sort().pop();
    log("server winner:", r.dailyLogs[key].notes, "| archived:", (r.dailyLogConflicts?.[key] ?? []).map((c) => c.notes).join(", "));
    assert.equal(r.dailyLogs[key].notes, "laptop edit");
    assert.ok((r.dailyLogConflicts?.[key] ?? []).some((c) => c.notes === "phone entry"));
    assert.equal((await localLogs(phone))[key].notes, "laptop edit");
  });

  await step("E. offline save is kept on device, flagged pending, and delivered after reconnection", async () => {
    await control({ offline: true });
    await open(phone);
    await phone.page.getByText("Delete", { exact: true }).last().click();
    await phone.page.getByTestId("confirm-delete-2026-12-01").click();
    await phone.page.waitForTimeout(1500);
    log("pending flag while offline:", await pending(phone));
    assert.equal(await pending(phone), "1");
    assert.equal((await localLogs(phone))["2026-12-01"].deleted, true);
    await control({ offline: false });
    await phone.page.evaluate(() => window.dispatchEvent(new Event("online")));
    await phone.page.waitForTimeout(2000);
    log("pending flag after reconnect:", await pending(phone));
    assert.equal(await pending(phone), null);
    assert.equal((await dump()).dailyLogs["2026-12-01"].deleted, true);
  });

  await step("F. deletion reaches the laptop and the day is not resurrected", async () => {
    await open(laptop);
    assert.ok(!visible(await localLogs(laptop)).includes("2026-12-01"));
    await open(phone);
    assert.ok(!visible(await localLogs(phone)).includes("2026-12-01"));
  });

  await step("G. repeated launches are idempotent (no further server writes)", async () => {
    const before = fake.state.writes;
    await open(phone); await open(laptop); await open(phone);
    log("server writes before/after three relaunches:", before, fake.state.writes);
    assert.equal(fake.state.writes, before);
  });

  await step("H. pending flag survives an app restart and is retried on next launch", async () => {
    await control({ offline: true });
    await saveToday(phone, "Happy", "written offline");
    assert.equal(await pending(phone), "1");
    await control({ offline: false });
    await open(phone); // relaunch
    await phone.page.waitForTimeout(1500);
    assert.equal(await pending(phone), null);
    const key = Object.keys((await dump()).dailyLogs).sort().pop();
    assert.equal((await dump()).dailyLogs[key].notes, "written offline");
  });

  await step("I. account deletion removes only this user's server row and this device's data", async () => {
    fake.rows.set("user-b", { user_id: "user-b", responses: { dailyLogs: { "2026-12-01": { moods: ["calm"] } } } });
    await phone.page.goto(`${APP}/profile`); await phone.page.waitForTimeout(2500);
    await phone.page.getByTestId("delete-account").click();
    await phone.page.getByTestId("delete-confirm-input").fill("DELETE");
    await phone.page.getByTestId("delete-confirm").click();
    await phone.page.waitForTimeout(2500);
    const keys = await phone.page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("moonii:") && k.includes("user-a")));
    log("server rows after delete:", [...fake.rows.keys()].join(", ") || "(none)", "| phone moonii keys for user-a:", keys.length);
    assert.equal(fake.rows.has(UID), false);
    assert.equal(fake.rows.has("user-b"), true);
    assert.deepEqual(keys, []);
  });
} finally {
  await browser.close(); app.close(); fake.server.close();
}
console.log(failures ? `\n${failures} step(s) failed` : "\nall two-device steps passed");
process.exit(failures ? 1 : 0);
