# Tier backlog — reconciled against PORTAL.md and the current codebase

This replaces the standalone tier-list notes that had drifted out of sync with
what's actually shipped. Checked against `PORTAL.md`'s chunk/pass history and
verified directly in code (not just taken on the doc's word) on 2026-11-30.
Numbering kept identical to the original list so nothing gets re-numbered out
from under you.

## Tier 1 — Pilot polish (noticeable gaps that would embarrass in pilot)

**✅ Shipped** (commit `ca8cbd16`, "Pilot polish pass 2" — confirmed live in code, not just in the changelog):

| # | Item | Verified by |
|---|---|---|
| 6 | DocumentsPanel full reload → `router.refresh()` | `DocumentsPanel.tsx:64` calls `router.refresh()`, no `window.location.reload()` left |
| 7 | TipTap mount flash → stable skeleton frame | `immediatelyRender: false` + skeleton comment in `BriefEditor.tsx:69`, also in `AdvisoryForm.tsx`, `MessageComposer.tsx` |
| 8 | Chip strip edge-fade + horizontal scroll | `ChipStrip.tsx:25,33` — `overflow-x-auto`, `snap-x snap-mandatory`, scrollbar hidden |
| 9 | AIS honesty when free tier returns no data | `PortStatusWidget.tsx` — explicit "sparse coverage, not a port-is-empty signal" copy. Resolution chosen was "live with it + honest copy," not upgrade/remove |
| 11 | In-portal admin editor for Advisories (full CRUD) | `src/app/portal/(app)/admin/advisories/{page,new,[id]/edit}.tsx` all exist |
| 12 | Email change flow with re-verify | `src/components/portal/settings/EmailChangeForm.tsx` exists |
| 13 | New-request draft autosave | `NewRequestForm.tsx` — localStorage autosave present |
| 14 | Threaded replies via `parent_id` | `MessagesThread.tsx` — orphan handling + `childrenByParent` grouping present |
| 15 | Rich-text messages (TipTap composer) | `MessageComposer.tsx` — TipTap StarterKit wired |
| 16 | Saved origin/destination locations | `NewRequestForm.tsx` — confirmed present |
| 17 | Advisories empty-state + staleness banner | `advisories/page.tsx` — "ALL QUIET ON THE CORRIDOR" + `StalenessBanner` present |
| 10 | "Failed to fetch" on signed-URL expiry | Solved architecturally, not with a retry toast: `DocumentsPanel` links to a stable `/api/portal/documents/[id]/download` route (`route.ts`) that mints a fresh 60s signed URL and 302s on *every* click — a tab left open for hours still works, so the expiry failure mode doesn't exist to retry |

**All 12 of Tier 1's original items are confirmed shipped.** Nothing genuinely open here.

## Tier 2 — Production hardening (before public launch, not pilot)

**✅ Shipped / resolved since this list was written:**

- **22 — Sentry connected.** Confirmed directly by you; DSN now mirrored to both `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`.
- **25 — Cookie consent banner.** Fully shipped in `ca8cbd16` — banner, 3-category preference center, `consent_log` audit table, Sentry PII gating. Not a stale gap.

**⚠️ One item this list missed entirely:** `CONSENT_AUDIT_SALT` — added by the cleanup-pass commit (`e98182f9`) after this tier doc was last written. Production throws at boot without it. Not optional, not on the original list, needs to be in Vercel's prod env.

**❌ Still open** (unchanged from the original list):

- **18 — Playwright E2E suite (L).** Zero tests. Biggest single risk-closer.
- **19 — Lighthouse / axe a11y audit (M).**
- **20 / 27 — Virus scanning on uploads (M, duplicate entries merged).** MIME + size whitelist only; no scan. Decision needed on provider (see prior turn — Cloudmersive vs. self-hosted ClamAV).
- **21 — Supabase backups verified (S).** Need to decide tier + run a restore drill once live.
- **23 — Rate-limit admin visibility (M).** Low priority, can wait.
- **24 — Session rotation / sign-out everywhere (S).**
- **26 — Audit log viewer for users (M).**

## Tier 3 — V1 features (add after pilot validates demand)

Untouched — nothing in PORTAL.md or the code contradicts any of these; none have been started.

28. Dashboard widget customization UI (M)
29. Full WCO HS 2022 catalogue (M)
30. Inline PDF/image viewer modal (M)
31. Image thumbnails in Documents (S)
32. Bulk upload progress UI (M)
33. Document categorization (S)
34. Request duplication (S)
35. Bulk status change (admin, M)
36. Admin team roster + role management UI (M)
37. Email digest option (M)
38. Push notifications (L)
39. SMS notifications (L)
40. Multi-user organizations (L)
41. Payments — Stripe deposit per quote (L)
42. Tracking-to-request linking (M)
43. Request-level PDF with messages + docs manifest (S)
44. Language preference — Swahili (L)
45. Google Analytics (S)
46. Newsletter management (S)

## Tier 4 — Nice-to-haves / future

Also untouched, also unstarted.

47. Blog / Resources section on public site (M)
48. Case studies page on public site (M)
49. Careers page on public site (S)
50. Testimonials on landing page (S)
51. Shareable deep-links per tool with prefilled inputs (M)
52. CRM integration (HubSpot / Zoho) (L)
53. Per-request Gantt-style transit timeline (L)
54. Container tracking from AIS by MMSI (L)
55. Customer-facing quote comparison (M)

## Cosmetic quirks

- TipTap "Duplicate extension names: ['link']" warning — fixed already.
- Next devtools N logo in screenshots — dev-only, not a bug.
- Portal demo-mode fallback (`(app)/layout.tsx` + dashboard) no longer fires now that Supabase is configured — still present in code, safe to delete once you're confident the app never runs without env vars. Not urgent.
