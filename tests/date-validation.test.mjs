// Unit tests for the pure DD/MM/YYYY helpers in lib/dateValidation.ts.
//
// Run with: node --test tests/date-validation.test.mjs
// (from the repo root). No test runner dependency is needed: the file
// compiles lib/dateValidation.ts with the repo's own TypeScript
// (node_modules/typescript) into a temp dir and asserts against the real
// compiled code. If TypeScript is not installed the suite fails loudly
// instead of silently passing.
//
// These assertions are the executable form of the manual cases in
// tests/date-input.spec.js (Playwright): valid dates, 31/02/2026 invalid,
// 29/02/2024 valid, 29/02/2025 invalid, future dates invalid, and
// deletion/editing behaviour of the auto-formatter.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const tscBin = join(repoRoot, "node_modules", "typescript", "bin", "tsc");
const sourceFile = join(repoRoot, "lib", "dateValidation.ts");

if (!existsSync(tscBin)) {
  throw new Error(
    "TypeScript not found at " + tscBin + ". Run `npm ci` first; " +
    "these tests compile lib/dateValidation.ts with the repo's tsc."
  );
}
if (!existsSync(sourceFile)) {
  throw new Error("Missing source file: " + sourceFile);
}

const outDir = mkdtempSync(join(tmpdir(), "moonii-date-validation-"));
const compiled = spawnSync(
  process.execPath,
  [tscBin, sourceFile, "--outDir", outDir, "--module", "commonjs",
   "--target", "es2020", "--skipLibCheck"],
  { encoding: "utf8" }
);
if (compiled.status !== 0) {
  throw new Error("tsc failed to compile lib/dateValidation.ts:\n" + compiled.stderr + compiled.stdout);
}

const require = createRequire(import.meta.url);
const {
  formatDateInput,
  formatISODateInput,
  parseDateInput,
  validateDateInput,
} = require(join(outDir, "dateValidation.js"));

const pad2 = (n) => String(n).padStart(2, "0");
function ddmmyyyy(date) {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

test("formatDateInput auto-formats digits as DD/MM/YYYY while typing", () => {
  // Keystroke-by-keystroke: the value after each typed digit.
  const typed = [];
  let current = "";
  for (const digit of "07122026") {
    current = formatDateInput(current + digit);
    typed.push(current);
  }
  assert.deepEqual(typed, [
    "0", "07", "07/1", "07/12", "07/12/2", "07/12/20", "07/12/202", "07/12/2026",
  ]);
  assert.equal(formatDateInput("07122026"), "07/12/2026");
});

test("formatDateInput strips non-digits, caps at 8 digits, handles partial input", () => {
  assert.equal(formatDateInput(""), "");
  assert.equal(formatDateInput("0"), "0");
  assert.equal(formatDateInput("07"), "07");
  assert.equal(formatDateInput("071"), "07/1");
  assert.equal(formatDateInput("0712"), "07/12");
  assert.equal(formatDateInput("07-12-2026"), "07/12/2026");
  assert.equal(formatDateInput("  07/12/2026  "), "07/12/2026");
  assert.equal(formatDateInput("ab07cd12ef2026"), "07/12/2026");
  assert.equal(formatDateInput("071220261234"), "07/12/2026");
});

test("formatDateInput handles deletion and mid-string edits", () => {
  // Backspacing from a complete date, one character at a time.
  let value = "07/12/2026";
  const afterDeletes = [];
  for (let i = 0; i < 4; i++) {
    value = formatDateInput(value.slice(0, -1));
    afterDeletes.push(value);
  }
  assert.deepEqual(afterDeletes, ["07/12/202", "07/12/20", "07/12/2", "07/12"]);
  assert.equal(formatDateInput("07/12/"), "07/12");
  assert.equal(formatDateInput("07/"), "07");
  // Deleting the digit after a slash removes the slash too (digits reformat).
  assert.equal(formatDateInput("07/12/026"), "07/12/026");
  assert.equal(formatDateInput("07/1"), "07/1");
  // Clearing the field.
  assert.equal(formatDateInput(""), "");
  // Pasting a complete date formats it in one step.
  assert.equal(formatDateInput("29022024"), "29/02/2024");
});

test("parseDateInput accepts valid calendar dates", () => {
  assert.equal(parseDateInput("07/12/2026"), "2026-12-07");
  assert.equal(parseDateInput("01/01/2020"), "2020-01-01");
  assert.equal(parseDateInput("31/01/2026"), "2026-01-31");
  assert.equal(parseDateInput("30/04/2026"), "2026-04-30");
  assert.equal(parseDateInput("01/01/1900"), "1900-01-01");
  // Today is valid (not in the future).
  const today = new Date();
  assert.equal(parseDateInput(ddmmyyyy(today)), `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(today.getDate())}`);
});

test("parseDateInput accepts leap days only in leap years", () => {
  assert.equal(parseDateInput("29/02/2024"), "2024-02-29");
  assert.equal(parseDateInput("29/02/2000"), "2000-02-29");
  assert.equal(parseDateInput("29/02/2020"), "2020-02-29");
  assert.equal(parseDateInput("29/02/2025"), null);
  assert.equal(parseDateInput("29/02/2026"), null);
  assert.equal(parseDateInput("29/02/1900"), null); // 1900 is not a leap year
  assert.equal(parseDateInput("29/02/2100"), null); // 2100 is not a leap year
});

test("parseDateInput rejects impossible dates", () => {
  assert.equal(parseDateInput("31/02/2026"), null);
  assert.equal(parseDateInput("30/02/2024"), null);
  assert.equal(parseDateInput("31/04/2026"), null);
  assert.equal(parseDateInput("31/06/2026"), null);
  assert.equal(parseDateInput("00/12/2026"), null);
  assert.equal(parseDateInput("32/01/2026"), null);
  assert.equal(parseDateInput("13/13/2026"), null);
  assert.equal(parseDateInput("07/00/2026"), null);
  assert.equal(parseDateInput("00/00/0000"), null);
});

test("parseDateInput rejects malformed input and out-of-range years", () => {
  assert.equal(parseDateInput(""), null);
  assert.equal(parseDateInput("7/12/2026"), null);
  assert.equal(parseDateInput("07/12/26"), null);
  assert.equal(parseDateInput("07-12-2026"), null);
  assert.equal(parseDateInput("07/12/2026 "), null);
  assert.equal(parseDateInput(" 07/12/2026"), null);
  assert.equal(parseDateInput("2026-12-07"), null);
  assert.equal(parseDateInput("07/12/1899"), null);
  assert.equal(parseDateInput("07/12/2101"), null);
});

test("parseDateInput rejects future dates", () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  assert.equal(parseDateInput(ddmmyyyy(tomorrow)), null);

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  assert.equal(parseDateInput(ddmmyyyy(nextYear)), null);

  assert.equal(parseDateInput("31/12/2999"), null);
});

test("validateDateInput reports the right failure reason", () => {
  assert.deepEqual(validateDateInput(""), { ok: false, iso: null, reason: "required" });
  assert.deepEqual(validateDateInput("31/02/2026"), { ok: false, iso: null, reason: "invalid" });
  assert.deepEqual(validateDateInput("29/02/2025"), { ok: false, iso: null, reason: "invalid" });
  assert.deepEqual(validateDateInput("7/12/2026"), { ok: false, iso: null, reason: "invalid" });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  assert.deepEqual(validateDateInput(ddmmyyyy(tomorrow)), { ok: false, iso: null, reason: "future" });

  assert.deepEqual(validateDateInput("29/02/2024"), { ok: true, iso: "2024-02-29", reason: null });
  assert.deepEqual(validateDateInput("07/12/2026"), { ok: true, iso: "2026-12-07", reason: null });
});

test("validateDateInput honours an injected reference day (deterministic future check)", () => {
  const refDay = new Date(2026, 11, 9); // 9 Dec 2026
  assert.deepEqual(validateDateInput("09/12/2026", refDay), { ok: true, iso: "2026-12-09", reason: null });
  assert.deepEqual(validateDateInput("10/12/2026", refDay), { ok: false, iso: null, reason: "future" });
  assert.deepEqual(validateDateInput("07/12/2026", refDay), { ok: true, iso: "2026-12-07", reason: null });
  assert.deepEqual(validateDateInput("29/02/2024", refDay), { ok: true, iso: "2024-02-29", reason: null });
});

test("formatISODateInput converts YYYY-MM-DD to DD/MM/YYYY", () => {
  assert.equal(formatISODateInput("2026-12-07"), "07/12/2026");
  assert.equal(formatISODateInput("2024-02-29"), "29/02/2024");
  assert.equal(formatISODateInput("garbage"), "");
  assert.equal(formatISODateInput("07/12/2026"), "");
  assert.equal(formatISODateInput(""), "");
});

test("parse + format round-trip preserves the date", () => {
  assert.equal(formatISODateInput(parseDateInput("29/02/2024")), "29/02/2024");
  assert.equal(formatISODateInput(parseDateInput("07/12/2026")), "07/12/2026");
});

test("Onboarding imports the shared helpers instead of defining its own", () => {
  const component = readFileSync(join(repoRoot, "components", "Onboarding.tsx"), "utf8");
  assert.match(component, /from "@\/lib\/dateValidation"/);
  assert.match(component, /validateDateInput\(dateInput\)/);
  assert.doesNotMatch(component, /function formatDateInput\(/);
  assert.doesNotMatch(component, /function parseDateInput\(/);
  assert.doesNotMatch(component, /function formatISODateInput\(/);
});

// Run cycle arithmetic and localization coverage in existing CI unit-test step.
import "./cycle-calendar.test.cjs";
