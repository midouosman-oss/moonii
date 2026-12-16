import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const locales = ["en", "ar", "hi", "bn", "ms", "vi", "th", "id", "zh", "ru", "uk", "es", "fr", "de", "pt", "ja", "ko"];
const library = read("../data/tipLibrary.ts");
const localized = read("../data/localizedTips.ts");
const mandeepLocalized = read("../data/mandeepLocalizedTips.ts");
const mandeepLocalizedExtra = read("../data/mandeepLocalizedTipsExtra.ts");
const mandeepLocalizedBatch3 = read("../data/mandeepLocalizedTipsBatch3.ts");
const mandeepLocalizedBatch4 = read("../data/mandeepLocalizedTipsBatch4.ts");
const mandeepLocalizedBatch5 = read("../data/mandeepLocalizedTipsBatch5.ts");
const mandeepLocalizedBatch6 = read("../data/mandeepLocalizedTipsBatch6.ts");
const mandeepLocalizedBatch7 = read("../data/mandeepLocalizedTipsBatch7.ts");
const mandeepLocalizedBatch8 = read("../data/mandeepLocalizedTipsBatch8.ts");
const mandeepLocalizedBatch9 = read("../data/mandeepLocalizedTipsBatch9.ts");
const mandeepLocalizedBatch10 = read("../data/mandeepLocalizedTipsBatch10.ts");
const mandeepLocalizedBatch11 = read("../data/mandeepLocalizedTipsBatch11.ts");
const mandeepLocalizedBatch12 = read("../data/mandeepLocalizedTipsBatch12.ts");
const mandeepLocalizedBatch13 = read("../data/mandeepLocalizedTipsBatch13.ts");
const mandeepLocalizedBatch14 = read("../data/mandeepLocalizedTipsBatch14.ts");
const mandeepLocalizedBatch15 = read("../data/mandeepLocalizedTipsBatch15.ts");
const mandeepLocalizedBatch16 = read("../data/mandeepLocalizedTipsBatch16.ts");
const mandeepLocalizedBatch17 = read("../data/mandeepLocalizedTipsBatch17.ts");
const mandeepLocalizedBatch18 = read("../data/mandeepLocalizedTipsBatch18.ts");
const mandeepLocalizedBatch19 = read("../data/mandeepLocalizedTipsBatch19.ts");
const mandeepLocalizedBatch20 = read("../data/mandeepLocalizedTipsBatch20.ts");
const mandeepLocalizedBatch21 = read("../data/mandeepLocalizedTipsBatch21.ts");
const mandeepLocalizedBatch22 = read("../data/mandeepLocalizedTipsBatch22.ts");
const mandeepLocalizedBatch23 = read("../data/mandeepLocalizedTipsBatch23.ts");
const mandeepLocalizedBatch24 = read("../data/mandeepLocalizedTipsBatch24.ts");
const mandeepLocalizedBatch25 = read("../data/mandeepLocalizedTipsBatch25.ts");
const mandeepLocalizedBatch26 = read("../data/mandeepLocalizedTipsBatch26.ts");
const mandeepLocalizedBatch27 = read("../data/mandeepLocalizedTipsBatch27.ts");
const mandeepLocalizedBatch28 = read("../data/mandeepLocalizedTipsBatch28.ts");
const mandeepLocalizedBatch29 = read("../data/mandeepLocalizedTipsBatch29.ts");
const mandeepLocalizedBatch30 = read("../data/mandeepLocalizedTipsBatch30.ts");
const mandeepLocalizedBatch31 = read("../data/mandeepLocalizedTipsBatch31.ts");
const mandeepLocalizedBatch32 = read("../data/mandeepLocalizedTipsBatch32.ts");
const mandeepLocalizedBatch33 = read("../data/mandeepLocalizedTipsBatch33.ts");
const mandeepLocalizedBatch34 = read("../data/mandeepLocalizedTipsBatch34.ts");
const mandeepLocalizedBatch35 = read("../data/mandeepLocalizedTipsBatch35.ts");
const mandeepLocalizedBatch36 = read("../data/mandeepLocalizedTipsBatch36.ts");
const mandeepLocalizedBatch37 = read("../data/mandeepLocalizedTipsBatch37.ts");
const mandeepLocalizedBatch38 = read("../data/mandeepLocalizedTipsBatch38.ts");
const mandeepLocalizedBatch39 = read("../data/mandeepLocalizedTipsBatch39.ts");
const mandeepLocalizedBatch40 = read("../data/mandeepLocalizedTipsBatch40.ts");
const mandeepLocalizedBatch41 = read("../data/mandeepLocalizedTipsBatch41.ts");
const mandeepLocalizedBatch42 = read("../data/mandeepLocalizedTipsBatch42.ts");
const mandeepLocalizedBatch43 = read("../data/mandeepLocalizedTipsBatch43.ts");
const tipComponent = read("../components/TipLibrary.tsx");
const onboarding = read("../lib/onboardingI18n.ts");

const tipIds = [...library.matchAll(/"id":\s*"([A-Z]{2}-[A-Z]-\d{3})"/g)].map((m) => m[1]);
const uniqueTipIds = [...new Set(tipIds)];

function localeBlock(source, locale, startAt = 0) {
  const marker = new RegExp(`^\\s{0,2}${locale}:\\s*\\{`, "m");
  const tail = source.slice(startAt);
  const match = marker.exec(tail);
  if (!match) return "";
  const start = startAt + match.index + match[0].length;
  const rest = source.slice(start);
  const next = /^\s{0,2}[a-z]{2}:\s*\{/m.exec(rest);
  const end = next ? start + next.index : source.indexOf("\n};", start);
  return source.slice(start, end < 0 ? source.length : end);
}

function idsIn(source) {
  return [...new Set([...source.matchAll(/"([A-Z]{2}-[A-Z]-\d{3})"\s*:/g)].map((m) => m[1]))];
}

function keysIn(source) {
  return [...new Set([...source.matchAll(/"([A-Za-z][A-Za-z0-9]*)"\s*:/g)].map((m) => m[1]))];
}

const tipStart = localized.indexOf("export const LOCALIZED_TIPS");
const mandeepTipStart = mandeepLocalized.indexOf("export const MANDEEP_LOCALIZED_TIPS");
const mandeepExtraTipStart = mandeepLocalizedExtra.indexOf("export const MANDEEP_LOCALIZED_TIPS_EXTRA");
const mandeepBatch3Start = mandeepLocalizedBatch3.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH3");
const mandeepBatch4Start = mandeepLocalizedBatch4.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH4");
const mandeepBatch5Start = mandeepLocalizedBatch5.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH5");
const mandeepBatch6Start = mandeepLocalizedBatch6.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH6");
const mandeepBatch7Start = mandeepLocalizedBatch7.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH7");
const mandeepBatch8Start = mandeepLocalizedBatch8.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH8");
const mandeepBatch9Start = mandeepLocalizedBatch9.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH9");
const mandeepBatch10Start = mandeepLocalizedBatch10.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH10");
const mandeepBatch11Start = mandeepLocalizedBatch11.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH11");
const mandeepBatch12Start = mandeepLocalizedBatch12.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH12");
const mandeepBatch13Start = mandeepLocalizedBatch13.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH13");
const mandeepBatch14Start = mandeepLocalizedBatch14.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH14");
const mandeepBatch15Start = mandeepLocalizedBatch15.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH15");
const mandeepBatch16Start = mandeepLocalizedBatch16.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH16");
const mandeepBatch17Start = mandeepLocalizedBatch17.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH17");
const mandeepBatch18Start = mandeepLocalizedBatch18.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH18");
const mandeepBatch19Start = mandeepLocalizedBatch19.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH19");
const mandeepBatch20Start = mandeepLocalizedBatch20.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH20");
const mandeepBatch21Start = mandeepLocalizedBatch21.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH21");
const mandeepBatch22Start = mandeepLocalizedBatch22.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH22");
const mandeepBatch23Start = mandeepLocalizedBatch23.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH23");
const mandeepBatch24Start = mandeepLocalizedBatch24.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH24");
const mandeepBatch25Start = mandeepLocalizedBatch25.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH25");
const mandeepBatch26Start = mandeepLocalizedBatch26.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH26");
const mandeepBatch27Start = mandeepLocalizedBatch27.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH27");
const mandeepBatch28Start = mandeepLocalizedBatch28.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH28");
const mandeepBatch29Start = mandeepLocalizedBatch29.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH29");
const mandeepBatch30Start = mandeepLocalizedBatch30.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH30");
const mandeepBatch31Start = mandeepLocalizedBatch31.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH31");
const mandeepBatch32Start = mandeepLocalizedBatch32.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH32");
const mandeepBatch33Start = mandeepLocalizedBatch33.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH33");
const mandeepBatch34Start = mandeepLocalizedBatch34.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH34");
const mandeepBatch35Start = mandeepLocalizedBatch35.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH35");
const mandeepBatch36Start = mandeepLocalizedBatch36.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH36");
const mandeepBatch37Start = mandeepLocalizedBatch37.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH37");
const mandeepBatch38Start = mandeepLocalizedBatch38.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH38");
const mandeepBatch39Start = mandeepLocalizedBatch39.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH39");
const mandeepBatch40Start = mandeepLocalizedBatch40.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH40");
const mandeepBatch41Start = mandeepLocalizedBatch41.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH41");
const mandeepBatch42Start = mandeepLocalizedBatch42.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH42");
const mandeepBatch43Start = mandeepLocalizedBatch43.indexOf("export const MANDEEP_LOCALIZED_TIPS_BATCH43");
const onStart = onboarding.indexOf("export const ONBOARDING_TRANSLATIONS");
const ruStart = tipComponent.indexOf("const RU_TIPS");
const onboardingEnglish = keysIn(localeBlock(onboarding, "en", onStart));

console.log("MOONII LOCALIZATION COVERAGE");
console.log(`Supported locales: ${locales.length}`);
console.log(`Mandeep library: ${uniqueTipIds.length} unique tip IDs`);
console.log(`Onboarding English keys: ${onboardingEnglish.length}`);

for (const locale of locales) {
  const tipBlock = locale === "en"
    ? uniqueTipIds
    : [...new Set([
        // Legacy LOCALIZED_TIPS and the removed RU_TIPS overrides are no
        // longer served (B3), so they no longer count as coverage.
        ...idsIn(localeBlock(mandeepLocalized, locale, mandeepTipStart)),
        ...idsIn(localeBlock(mandeepLocalizedExtra, locale, mandeepExtraTipStart)),
        ...idsIn(localeBlock(mandeepLocalizedBatch3, locale, mandeepBatch3Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch4, locale, mandeepBatch4Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch5, locale, mandeepBatch5Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch6, locale, mandeepBatch6Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch7, locale, mandeepBatch7Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch8, locale, mandeepBatch8Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch9, locale, mandeepBatch9Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch10, locale, mandeepBatch10Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch11, locale, mandeepBatch11Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch12, locale, mandeepBatch12Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch13, locale, mandeepBatch13Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch14, locale, mandeepBatch14Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch15, locale, mandeepBatch15Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch16, locale, mandeepBatch16Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch17, locale, mandeepBatch17Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch18, locale, mandeepBatch18Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch19, locale, mandeepBatch19Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch20, locale, mandeepBatch20Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch21, locale, mandeepBatch21Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch22, locale, mandeepBatch22Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch23, locale, mandeepBatch23Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch24, locale, mandeepBatch24Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch25, locale, mandeepBatch25Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch26, locale, mandeepBatch26Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch27, locale, mandeepBatch27Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch28, locale, mandeepBatch28Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch29, locale, mandeepBatch29Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch30, locale, mandeepBatch30Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch31, locale, mandeepBatch31Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch32, locale, mandeepBatch32Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch33, locale, mandeepBatch33Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch34, locale, mandeepBatch34Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch35, locale, mandeepBatch35Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch36, locale, mandeepBatch36Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch37, locale, mandeepBatch37Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch38, locale, mandeepBatch38Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch39, locale, mandeepBatch39Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch40, locale, mandeepBatch40Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch41, locale, mandeepBatch41Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch42, locale, mandeepBatch42Start)),
        ...idsIn(localeBlock(mandeepLocalizedBatch43, locale, mandeepBatch43Start))
      ])];
  const covered = locale === "en" ? uniqueTipIds : tipBlock;
  const missing = uniqueTipIds.filter((id) => !covered.includes(id));
  const onKeys = keysIn(localeBlock(onboarding, locale, onStart));
  const missingOnboarding = onboardingEnglish.filter((key) => !onKeys.includes(key));
  console.log(`${locale}: tips ${uniqueTipIds.length - missing.length}/${uniqueTipIds.length}; onboarding ${onboardingEnglish.length - missingOnboarding.length}/${onboardingEnglish.length}; missing tips ${missing.length}`);
}

const failures = [];
const fail = (msg) => { failures.push(msg); console.log("FAIL: " + msg); };
const LATIN_ALLOW = new Set(["Moonii", "moonii", "Google", "Apple", "Email", "email", "PCOS", "Gym", "Yoga", "Pilates", "OK", "DD", "MM", "YYYY", "Supabase", "PMS"]);
const REPORT_KEYS = [...Array(12)].map((_, i) => "month_" + i).concat(["weekday_mon", "weekday_tue", "weekday_wed", "weekday_thu", "weekday_fri", "weekday_sat", "weekday_sun", "logged_days", "no_mood_data", "phase_colours", "mood_map"]);
const APP_NEW_KEYS = ["delete_log_title", "delete_log_message", "cancel", "delete", "articles_coming_soon"];

function extractObject(text, openIdx) {
  let depth = 0, inStr = false, esc = false, i = openIdx;
  for (; i < text.length; i++) {
    const c = text[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') { inStr = true; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return text.slice(openIdx, i + 1); }
  }
  return null;
}
function parseFlatKeys(objText) {
  const keys = new Set();
  let i = 1;
  const n = objText.length;
  while (i < n) {
    while (i < n && /[\s,}]/.test(objText[i])) i++;
    if (i >= n || objText[i] === "}") break;
    let key;
    if (objText[i] === '"') { const end = objText.indexOf('"', i + 1); key = objText.slice(i + 1, end); i = end + 1; }
    else { const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(objText.slice(i)); if (!m) { i++; continue; } key = m[0]; i += m[0].length; }
    while (i < n && /\s/.test(objText[i])) i++;
    if (objText[i] !== ":") continue;
    i++;
    while (i < n && /\s/.test(objText[i])) i++;
    if (objText[i] === '"') {
      let j = i + 1;
      while (j < n) { if (objText[j] === "\\") { j += 2; continue; } if (objText[j] === '"') break; j++; }
      keys.add(key); i = j + 1;
    } else if (objText[i] === "{") {
      const sub = extractObject(objText, i);
      keys.add(key); i += sub.length;
    } else {
      const m = /^[^,}]*/.exec(objText.slice(i));
      keys.add(key); i += (m ? m[0] : "").length;
    }
  }
  return keys;
}
function tableLocaleKeys(srcText, tableName, locale) {
  const re = new RegExp("const " + tableName + "[^=]*=\\s*\\{");
  const m = re.exec(srcText);
  if (!m) return null;
  const objText = extractObject(srcText, srcText.indexOf("{", m.index));
  if (!objText) return null;
  if (tableName === "en") return parseFlatKeys(objText);
  const lm = new RegExp("^  " + locale + ": \\{", "m").exec(objText);
  if (!lm) return new Set();
  const block = extractObject(objText, objText.indexOf("{", lm.index));
  return block ? parseFlatKeys(block) : new Set();
}

console.log("--- lib/i18n.ts screen-key coverage (translate() lookup) ---");
const i18nSrc = read("../lib/i18n.ts");
const appLabelsSrc = read("../lib/i18nAppLabels.ts");
const baseEnKeys = tableLocaleKeys(i18nSrc, "en", "en");
for (const locale of locales) {
  if (locale === "en") continue;
  const dictKeys = tableLocaleKeys(i18nSrc, "dictionaries", locale) || new Set();
  const sharedKeys = tableLocaleKeys(i18nSrc, "sharedLabels", locale) || new Set();
  const extKeys = tableLocaleKeys(i18nSrc, "extendedTranslations", locale) || new Set();
  const navKeys = tableLocaleKeys(i18nSrc, "navigationLabels", locale) || new Set();
  const scrKeys = tableLocaleKeys(i18nSrc, "screenLabels", locale) || new Set();
  const appKeys = tableLocaleKeys(appLabelsSrc, "appLabels", locale) || new Set();
  const have = new Set([...dictKeys, ...sharedKeys, ...extKeys, ...navKeys, ...scrKeys, ...appKeys]);
  const missingLive = [...baseEnKeys].filter((k) => !have.has(k));
  const missingReport = REPORT_KEYS.filter((k) => !extKeys.has(k));
  const missingAppNew = APP_NEW_KEYS.filter((k) => !appKeys.has(k));
  const enNav = tableLocaleKeys(i18nSrc, "navigationLabels", "en") || new Set();
  const enScr = tableLocaleKeys(i18nSrc, "screenLabels", "en") || new Set();
  const enApp = tableLocaleKeys(appLabelsSrc, "appLabels", "en") || new Set();
  const missingNav = [...enNav].filter((k) => !navKeys.has(k));
  const missingScr = [...enScr].filter((k) => !scrKeys.has(k));
  const missingApp = [...enApp].filter((k) => !appKeys.has(k));
  const problems = [];
  if (missingLive.length) problems.push("base keys missing: " + missingLive.join(", "));
  if (missingReport.length) problems.push("Report keys missing: " + missingReport.join(", "));
  if (missingAppNew.length) problems.push("new app keys missing: " + missingAppNew.join(", "));
  if (missingNav.length) problems.push("nav keys missing: " + missingNav.join(", "));
  if (missingScr.length) problems.push("screen keys missing: " + missingScr.join(", "));
  if (missingApp.length) problems.push("app keys missing: " + missingApp.join(", "));
  if (problems.length) fail(locale + " lib/i18n.ts — " + problems.join(" | "));
  else console.log(locale + ": lib/i18n.ts OK");
}

console.log("--- localized countries (26 countries x 17 locales) ---");
const countriesSrc = read("../data/localizedCountries.ts");
const countriesMatch = i18nSrc.match(/export const COUNTRIES = \[([\s\S]*?)\];/);
const countryNames = [...countriesMatch[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
for (const locale of locales) {
  if (locale === "en") continue;
  const block = localeBlock(countriesSrc, locale, countriesSrc.indexOf("COUNTRY_NAMES"));
  const missing = countryNames.filter((c) => !block.includes("'" + c + "':"));
  if (missing.length) fail(locale + " countries missing: " + missing.join(", "));
  else console.log(locale + ": countries OK (" + countryNames.length + "/" + countryNames.length + ")");
}

console.log("--- tip field completeness (topic/nudge/explanation non-empty) ---");
const tipSources = [localized, mandeepLocalized, mandeepLocalizedExtra, mandeepLocalizedBatch3, mandeepLocalizedBatch4, mandeepLocalizedBatch5, mandeepLocalizedBatch6, mandeepLocalizedBatch7, mandeepLocalizedBatch8, mandeepLocalizedBatch9, mandeepLocalizedBatch10, mandeepLocalizedBatch11, mandeepLocalizedBatch12, mandeepLocalizedBatch13, mandeepLocalizedBatch14, mandeepLocalizedBatch15, mandeepLocalizedBatch16, mandeepLocalizedBatch17, mandeepLocalizedBatch18, mandeepLocalizedBatch19, mandeepLocalizedBatch20, mandeepLocalizedBatch21, mandeepLocalizedBatch22, mandeepLocalizedBatch23, mandeepLocalizedBatch24, mandeepLocalizedBatch25, mandeepLocalizedBatch26, mandeepLocalizedBatch27, mandeepLocalizedBatch28, mandeepLocalizedBatch29, mandeepLocalizedBatch30, mandeepLocalizedBatch31, mandeepLocalizedBatch32, mandeepLocalizedBatch33, mandeepLocalizedBatch34, mandeepLocalizedBatch35, mandeepLocalizedBatch36, mandeepLocalizedBatch37, mandeepLocalizedBatch38, mandeepLocalizedBatch39, mandeepLocalizedBatch40, mandeepLocalizedBatch41, mandeepLocalizedBatch42];
for (const locale of locales) {
  if (locale === "en") continue;
  const incomplete = [];
  for (const srcText of tipSources) {
    const block = localeBlock(srcText, locale, 0);
    if (!block) continue;
    const entryRe = /"([A-Z]{2}-[A-Z]-\d{3})"\s*:\s*\{([^}]*)\}/g;
    let em;
    while ((em = entryRe.exec(block))) {
      const body = em[2];
      const bad = [];
      for (const field of ["topic", "nudge", "explanation"]) {
        const fm = body.match(new RegExp(field + ':\\s*"((?:[^"\\\\]|\\\\.)*)"'));
        if (!fm || !fm[1].trim()) bad.push(field);
      }
      if (bad.length) incomplete.push(em[1] + ":" + bad.join(","));
    }
  }
  if (incomplete.length) fail(locale + " tips with empty fields: " + incomplete.join("; "));
  else console.log(locale + ": tip fields OK");
}

console.log("--- onboarding EXTRA keys (language/google/apple) ---");
const extraStart = onboarding.indexOf("const EXTRA");
for (const locale of locales) {
  const block = localeBlock(onboarding, locale, extraStart);
  const missing = ["language", "google", "apple"].filter((k) => !new RegExp("\\b" + k + "\\s*:").test(block));
  if (missing.length) fail(locale + " onboarding EXTRA missing: " + missing.join(", "));
  else console.log(locale + ": onboarding EXTRA OK");
}

console.log("--- stray Latin fragments in non-Latin locales (lib/i18n.ts, lib/onboardingI18n.ts) ---");
const nonLatin = ["ar", "hi", "bn", "th", "zh", "ja", "ko", "ru", "uk"];
for (const [fileName, fileSrc] of [["lib/i18n.ts", i18nSrc], ["lib/i18nAppLabels.ts", appLabelsSrc], ["lib/onboardingI18n.ts", onboarding]]) {
  const perLocaleWords = {};
  let currentLocale = null;
  for (const line of fileSrc.split("\n")) {
    const lm = line.match(/^  ([a-z]{2}): \{/);
    if (lm) currentLocale = lm[1];
    if (/^};/.test(line) || /^const /.test(line) || /^export /.test(line)) currentLocale = null;
    if (!currentLocale || !nonLatin.includes(currentLocale)) continue;
    // Scan only value strings: a "..." string followed by `:` is a key.
    const strRe = /"([^"]*)"/g;
    let sm;
    while ((sm = strRe.exec(line))) {
      const after = line.slice(sm.index + sm[0].length).trimStart();
      if (after.startsWith(":")) continue;
      const noPlaceholders = sm[1].replace(/\{[^}]+\}/g, "");
      const words = noPlaceholders.match(/[A-Za-z][A-Za-z]+/g) || [];
      for (const w of words) {
        if (LATIN_ALLOW.has(w)) continue;
        (perLocaleWords[currentLocale] = perLocaleWords[currentLocale] || new Set()).add(w);
      }
    }
  }
  for (const locale of nonLatin) {
    const bad = perLocaleWords[locale] ? [...perLocaleWords[locale]] : [];
    if (bad.length) fail(fileName + " " + locale + " stray Latin words: " + bad.join(", "));
  }
}
console.log("Latin-fragment scan done (placeholders and brand/acronym allowlist excluded).");

console.log("This audit reports coverage; missing translations remain visible and are not silently counted as complete.");
// ─── Release labels (lib/i18nReleaseLabels.ts): same keys, non-empty, 17 locales ─
{
  const release = read("../lib/i18nReleaseLabels.ts");
  const blocks = [...release.matchAll(/^  ([a-z]{2}): \{([\s\S]*?)^  \},/gm)];
  const keyed = Object.fromEntries(blocks.map((m) => [m[1], Object.fromEntries([...m[2].matchAll(/^    (\w+): "((?:[^"\\]|\\.)*)",?$/gm)].map((k) => [k[1], k[2]]))]));
  const enKeys = Object.keys(keyed.en ?? {});
  if (blocks.length !== 17) fail(`lib/i18nReleaseLabels.ts has ${blocks.length} locales, expected 17`);
  for (const [locale, entries] of Object.entries(keyed)) {
    const missing = enKeys.filter((k) => !(k in entries) || !entries[k].trim());
    if (missing.length) fail(`lib/i18nReleaseLabels.ts ${locale} missing: ${missing.join(", ")}`);
  }
  console.log(`--- release labels: ${blocks.length} locales x ${enKeys.length} keys checked ---`);
}

if (failures.length) {
  console.log(`LOCALIZATION AUDIT: ${failures.length} FAILURE(S)`);
  process.exitCode = 1;
} else {
  console.log("LOCALIZATION AUDIT: PASS");
}
