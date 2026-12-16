// F11: article publication approval. Run: node --test tests/articles-approval.test.mjs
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
const out = mkdtempSync(join(tmpdir(), "moonii-articles-"));
execFileSync(process.execPath, [require.resolve("typescript/bin/tsc", { paths: [root] }), join(root, "data/articles.ts"), "--outDir", out, "--module", "commonjs", "--target", "es2020", "--skipLibCheck"]);
writeFileSync(join(out, "package.json"), '{"type":"commonjs"}');
const a = require(join(out, "articles.js"));
process.on("exit", () => rmSync(out, { recursive: true, force: true }));

test("all 10 draft articles are preserved", () => {
  assert.equal(a.ARTICLES.length, 10);
});
test("nothing is published until approved", () => {
  assert.deepEqual([...a.APPROVED_ARTICLE_SLUGS], []);
  assert.equal(a.publishedArticles().length, 0);
  assert.equal(a.isArticlePublished("when-to-see-a-doctor"), false);
});
test("approving a slug publishes exactly that article; unknown slugs are ignored", () => {
  const approved = ["when-to-see-a-doctor", "not-a-real-slug"];
  assert.deepEqual(a.publishedArticles(approved).map((x) => x.slug), ["when-to-see-a-doctor"]);
  assert.equal(a.isArticlePublished("when-to-see-a-doctor", approved), true);
  assert.equal(a.isArticlePublished("not-a-real-slug", approved), false);
});
