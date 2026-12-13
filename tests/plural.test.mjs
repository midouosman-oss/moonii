// Unit tests for the count-aware day labels in lib/plural.ts.
//
// Run with: node --test tests/plural.test.mjs
// (from the repo root). Same harness as tests/date-validation.test.mjs:
// compiles the real lib/plural.ts with the repo's own TypeScript into a
// temp dir and asserts against the compiled code. No test-runner
// dependency needed; fails loudly if TypeScript is not installed.
//
// Note: .github/workflows/moonii-checks.yml currently runs only the date
// suite; add this file there when workflow edits are possible.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const tscBin = join(repoRoot, "node_modules", "typescript", "bin", "tsc");
const sourceFile = join(repoRoot, "lib", "plural.ts");

if (!existsSync(tscBin)) {
  throw new Error(
    "TypeScript not found at " + tscBin + ". Run `npm ci` first; " +
    "these tests compile lib/plural.ts with the repo's tsc."
  );
}
if (!existsSync(sourceFile)) {
  throw new Error("Missing source file: " + sourceFile);
}

const outDir = mkdtempSync(join(tmpdir(), "moonii-plural-"));
const compiled = spawnSync(
  process.execPath,
  [tscBin, sourceFile, "--outDir", outDir, "--module", "commonjs",
   "--target", "es2020", "--skipLibCheck"],
  { encoding: "utf8" }
);
if (compiled.status !== 0) {
  throw new Error("tsc failed to compile lib/plural.ts:\n" + compiled.stderr + compiled.stdout);
}

const require = createRequire(import.meta.url);
const { slavicPluralForm, daysUnit, loggedDaysLabel } = require(join(outDir, "plural.js"));

test("slavicPluralForm: one / few / many boundaries", () => {
  for (const n of [1, 21, 31, 41, 101, 121]) assert.equal(slavicPluralForm(n), "one", `n=${n}`);
  for (const n of [2, 3, 4, 22, 23, 24, 102, 122]) assert.equal(slavicPluralForm(n), "few", `n=${n}`);
  for (const n of [0, 5, 9, 10, 11, 12, 13, 14, 20, 25, 28, 111, 112, 114]) {
    assert.equal(slavicPluralForm(n), "many", `n=${n}`);
  }
});

test("daysUnit: Russian forms", () => {
  assert.equal(daysUnit("ru", 1, "дней"), "день");
  assert.equal(daysUnit("ru", 3, "дней"), "дня");
  assert.equal(daysUnit("ru", 5, "дней"), "дней");
  assert.equal(daysUnit("ru", 21, "дней"), "день");
  assert.equal(daysUnit("ru", 28, "дней"), "дней");
});

test("daysUnit: Ukrainian forms", () => {
  assert.equal(daysUnit("uk", 1, "днів"), "день");
  assert.equal(daysUnit("uk", 3, "днів"), "дні");
  assert.equal(daysUnit("uk", 5, "днів"), "днів");
  assert.equal(daysUnit("uk", 22, "днів"), "дні");
});

test("daysUnit: English singular/plural, other languages keep dictionary value", () => {
  assert.equal(daysUnit("en", 1, "days"), "day");
  assert.equal(daysUnit("en", 28, "days"), "days");
  assert.equal(daysUnit("de", 1, "Tage"), "Tage");
  assert.equal(daysUnit("ar", 3, "أيام"), "أيام");
  assert.equal(daysUnit(undefined, 3, "days"), "days");
});

test("loggedDaysLabel: Russian agreement", () => {
  assert.equal(loggedDaysLabel("ru", 0, "записанных дней"), "записанных дней");
  assert.equal(loggedDaysLabel("ru", 1, "записанных дней"), "записанный день");
  assert.equal(loggedDaysLabel("ru", 2, "записанных дней"), "записанных дня");
  assert.equal(loggedDaysLabel("ru", 5, "записанных дней"), "записанных дней");
  assert.equal(loggedDaysLabel("ru", 21, "записанных дней"), "записанный день");
});

test("loggedDaysLabel: Ukrainian agreement", () => {
  assert.equal(loggedDaysLabel("uk", 1, "записаних днів"), "записаний день");
  assert.equal(loggedDaysLabel("uk", 3, "записаних днів"), "записані дні");
  assert.equal(loggedDaysLabel("uk", 7, "записаних днів"), "записаних днів");
});

test("loggedDaysLabel: English singular/plural, fallback elsewhere", () => {
  assert.equal(loggedDaysLabel("en", 1, "logged days"), "logged day");
  assert.equal(loggedDaysLabel("en", 4, "logged days"), "logged days");
  assert.equal(loggedDaysLabel("fr", 1, "jours enregistrés"), "jours enregistrés");
});
