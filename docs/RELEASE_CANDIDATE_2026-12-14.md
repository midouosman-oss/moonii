# Moonii — release candidate `fix/moonii-production-readiness` (14 Dec 2026)

Base: `main` @ 66d6040. Not merged, not deployed. Owner (Mandeep) approves merge and release.

## What changed (one commit per item)
| Item | Commit | Summary |
|---|---|---|
| B1+B2 | 8eddb58 | Daily logs merged per date across devices (newer edit wins, loser archived, deletions as tombstones); failed log/settings uploads queued and retried (launch, sign-in restore, reconnection, next save; capped). No schema change. |
| B3 | 5d15418 | Removed Russian overrides that replaced 8 tips with other advice; NO-M-001 / NO-F-001 were wrong in all 16 languages — faithful translations added (pending native review). 121/121 tips in every language. |
| B12+B13 | 26e91ef | No account IDs or raw error objects in logs; test output untracked. |
| F2 | 6b8d949 | Reminder step kept (7 steps); wording says in-app reminder, not phone notification, in 17 languages. |
| B7 | bd7f9af | Ages 18–24, 25–34, 35–44, 45–54, 55+ (no under-18). |
| Design + D1 | f8126d9 | Palette and Cormorant Garamond Italic per `docs/MANDEEP_DESIGN_SPEC.md`; derived tints/ink (`scripts/derive-theme.py`); Title Case pillars in 17 languages. |
| F11 | 4b196a9 | Community shows "Articles coming soon"; 10 drafts kept; `APPROVED_ARTICLE_SLUGS` publishes one by one. |
| D4 D5 D6 D7 D8 F5 F7 | 97b0dc0, 891e91e | Phase card, tip rationale line, single Daily Log card + status, accessible button/text colours, phase-themed log sheet + unset sliders, "My period started", tip swap synced Home/Pillars and persisted for the day. |
| B4 B5 B6 | 1850e8a | Report dots only from tracking start to today; "Days with mood or sleep logged"; loading states. |
| B8 | 0a1bed3 | Download my data (JSON); delete account (type DELETE; server RPC first, nothing removed on failure). |
| B9 | 286b2ec | Tip translations loaded per language and cached offline. JS bundle 4.88 MB → 2.61 MB raw (1.25 MB → 0.69 MB gzip). |
| l10n audit | bfba585 | Audit no longer counts the unserved legacy copy; checks new labels in 17 locales. |
| B11 | 7a5293a | Removed unused packages/hook and the dangling `app_backup` layout entry. |

## Test results (local, this branch)
- `npx tsc --noEmit`: pass
- Unit: 43 + 8 pass (`node --test tests/*.test.mjs`, `node tests/cycle-calendar.test.cjs`)
- `npm run audit:localization`: PASS; `node scripts/build-tip-locales.mjs --check`: up to date
- Playwright: 28/28 pass (`npx playwright test`, local-only mode)
- Two-device sync against the real build + in-memory fake Supabase: 9/9 steps pass (`tests/two-device-sync.e2e.mjs`). Same test on unmodified `main`: 7 of 8 fail (data hidden/overwritten).
- `npx expo export -p web`: pass
- Layout QA: 17 languages × 8 screens at 390 px + 320/820/1280 px: no horizontal overflow, no blank screens, no raw keys, no page errors.
- Expo Doctor: 15/17 pass; 2 checks need exp.host / api.expo.dev (unreachable from the test environment) — unverified, not failures.

## Not verified (needs real services)
- Live Supabase: sign-in (email, Google), sync, RLS, account deletion RPC.
- Cloudflare Pages settings and production deployment.

## Required before release
1. Run `supabase/migrations/20261214_account_deletion.sql` in Supabase (additive) — otherwise "Delete my account" shows an error and deletes nothing.
2. Native-speaker review of the two newly translated tips (NO-M-001, NO-F-001) in 16 languages.
3. Owner review of the visual changes (palette, typeface) against the original Ethos Deck.

## Rollback
Revert the merge commit; no data migration is involved. Logs written by this version carry an `updatedAt` field and tombstones (`deleted: true`), which the old version ignores (a deleted day could reappear in the old version only).
