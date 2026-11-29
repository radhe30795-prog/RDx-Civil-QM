# RDx Civil QM v1.1 — Rebuild on the DigiQM Pattern (P0)

Date: 29 Nov 2026. Authorized by the user ("Haan, RDx QM ko DigiQM pattern pe rebuild karo" + "usse BETTER banana hai aur Play Store pe upload karna hai").
Scope: local work only. **No GitHub push, no Render deploy, no Play upload in this phase** — those are separate user decisions.

Source of truth for the pattern: `~/workspace/your_files/digiqm-full-analysis/SUMMARY.md` + `DigiQM-92-Full-Analysis.pdf`
(DigiQM v92.0, native Kotlin, ~44 test screens, mostly gradation). Pattern only — **no DigiQM code, strings, images, PDFs or assets were copied**. All implementation is original RDx code. Formulas are public IS/MoRTH standards. No 417 MB handbook bundled — reference docs are on-demand links only.

## What changed — P0

### 1. Inspection workflow (DigiQM's core, RDx's biggest gap) — NEW
Project → Road Segment → Crust provision vs progress → layer-wise photo checklist.
- New page `client/src/pages/InspectionPage.tsx` (`/inspection`, "Inspect" tab in bottom nav).
- Crust layers: Subgrade / GSB / WMM / WBM / DBM / BC / CC. Per layer: design thickness (mm, pre-filled with typical values) + design width (m), with a provision-vs-progress summary (checks, pass, fail counts).
- Layer-wise checklist items per layer (camber, width, thickness, gradation, compaction, surface, joints, curing… — see `shared/inspection.ts`).
- Each check: item, Pass/Fail/N/A, measured value + unit, remarks, checked-by, date, **up to 3 photos** (client-downscaled to max 900px JPEG 0.72 before upload).
- Reference docs card: on-demand links to MoRTH / PMGSY / BIS / IRC homepages — nothing downloaded or bundled.
- **Online-first** (segments/provisions/checks live in the server DB). The offline IndexedDB queue still covers lab test entries only — the Inspection page says so.

### 2. Gradation presets — Sieve Analysis (AGG-SIEVE), no duplicate tests
- New `shared/gradationPresets.ts`: 23 presets, one file both client + server read.
  - Generic (no envelope — legacy behaviour, keeps the old p_075 ≤ 2% fines check)
  - GSB Grading I–VI — MoRTH Table 400-1
  - WMM — MoRTH Table 400-11
  - WBM Grading II / III, Screening Type A / B — MoRTH Table 400-7
  - BC Grading 1 / 2 — Table 500-10; DBM Grading 1 / 2 — Table 500-11; BM — Table 500-9
  - SDBC Grading 1 / 2 — Table 500-13; Fine Aggregate IS 383 Zone II; OGPC — Table 500-15; Seal Coat Type A / B — Table 500-16
- The form shows only the sieves in the chosen preset; per-sieve % passing + envelope pass/fail are computed in `computeTest` (client live + server authoritative, same code). Overall status = Fail if any sieve is out of envelope; incomplete preset = Pending.
- **Envelopes must be verified against the project specification / contract MoRTH tables before acceptance use.** The UI, the preset file header and this doc all say so. Presets whose source I could not fully verify from the published tables are marked "— verify against project spec" in their `source` field (WBM II/III, screening, BM, SDBC-2, OGPC, seal coat). If the user finds a wrong envelope, fix it in `shared/gradationPresets.ts` — one place, both sides agree.

### 3. Rebound Hammer grids (CONC-RH)
- Grid select: 3×3 (9) / 4×4 (16) / 5×5 (25 readings), 25 reading fields.
- New calcs: readings used, mean, min, max, outliers discarded (±20% of mean, IS 13311-2 guidance), corrected mean, estimated strength (indicative), indicative strength for lowest/highest reading.
- Correlation curve unchanged (existing generic Schmidt curve). UI + report both label it **"Indicative only — not for acceptance; calibrate against cubes for the project mix."**
- Backward compat: old entries without a grid stored use all readings given (legacy 12-reading entries compute as before).

### 4. Per-test PDF + SQM/NQM photo sheet
- No heavy PDF library added — the existing print flow **is** the per-test PDF (Print → Save as PDF). ReportPage now links to the photo sheet and notes the indicative status on NDT reports.
- New `client/src/pages/PhotoSheetPage.tsx` (`/photos/:projectId`): SQM/NQM photo sheet — filter by segment/layer, photos-only toggle, printable with per-check photos, project header, inspector + SQM/NQM signature lines.
- New tRPC `inspection.photoSheet` query backing it.

### Other changes in this pass
- `client/src/pages/PrivacyPage.tsx` (`/privacy`, public route — reachable without login, linked from the login screen). Written from the app's **actual** data flow.
- Bottom nav: "Inspect" tab added; nav grid is now dynamic (was fixed 6/7 columns).
- `client/public/sw.js`: cache `rdx-qm-v1` → `rdx-qm-v2` (new pages must not serve stale shell).
- `package.json`: version 1.0.0 → **1.1.0**.
- `README.md`: test count corrected 36 → 54, v1.1 section added.

## File-by-file

| File | Change |
|---|---|
| `shared/gradationPresets.ts` | NEW — 23 gradation presets + sieve catalog |
| `shared/inspection.ts` | NEW — crust layers, typical thickness, checklist items, reference links |
| `shared/testDefinitions.ts` | AGG-SIEVE preset-driven (fields/calcs/limits), CONC-RH grids, `sieveKey` on fields/calcs, preset-aware `computeTest`, `resolveGradationPreset` / `visibleFields` / `visibleCalcs` helpers |
| `drizzle/schema.ts` | NEW tables `road_segments`, `crust_provisions`, `inspection_checks` |
| `drizzle/0005_inspection_workflow.sql` | NEW migration (3 tables + 3 indexes). NOTE: drizzle-kit first generated a full re-CREATE of every table (repo meta/ only has the 0000 snapshot); it was hand-trimmed to only the new tables — see "Not verified" |
| `drizzle/meta/_journal.json`, `drizzle/meta/0005_snapshot.json` | Updated by drizzle-kit generate |
| `server/routers.ts` | NEW `inspection` router: listSegments, createSegment, deleteSegment, getSegment, setProvisions, addCheck, deleteCheck, photoSheet (+ `getOwnedSegment` ownership check) |
| `client/src/pages/InspectionPage.tsx` | NEW — inspection workflow page |
| `client/src/pages/PhotoSheetPage.tsx` | NEW — SQM/NQM photo sheet |
| `client/src/pages/PrivacyPage.tsx` | NEW — privacy policy (public) |
| `client/src/pages/ReportPage.tsx` | Preset-filtered fields/calcs, photo-sheet link, indicative note |
| `client/src/components/TestForm.tsx` | Preset-filtered fields/calcs, envelope source note |
| `client/src/components/Layout.tsx` | "Inspect" tab, dynamic nav grid |
| `client/src/App.tsx` | Routes `/inspection`, `/photos/:projectId`; `/privacy` public |
| `client/src/pages/LoginPage.tsx` | Privacy Policy link |
| `client/public/sw.js` | Cache v2 |
| `package.json` | 1.1.0 |
| `README.md` | 54 tests, v1.1 section, Play Store note |

## Better than DigiQM — explicit comparison

| | DigiQM v92.0 | RDx Civil QM v1.1 |
|---|---|---|
| Lab-test breadth | ~44 screens, mostly gradation. **No** cement, steel, cube/slump, Proctor, CBR, bitumen lab, Marshall, mix design | **54 tests** incl. cement, steel, Proctor, CBR, Marshall, penetration/softening/ductility, cubes, slump, UPV — advantage kept |
| Inspection workflow | Project → segment → crust → layer photo checklist | ✅ Same pattern, rebuilt (P0-1) |
| Gradation presets | 31 gradation screens | ✅ 23 presets in ONE sieve test (no duplicate tests) |
| Rebound hammer | 3×3/4×4/5×5 grids, per-reading strength | ✅ Same grids + min/max indicative strength |
| Per-test PDF / photo PDF | Per-test PDF + SQM/NQM photo PDF | ✅ Print-flow per-test PDF + SQM/NQM photo sheet |
| Reference docs | 417 MB handbook bundled (87% of the 478 MB download) | ✅ On-demand links only — app stays light |
| App size | **478 MB** download | Web app; built JS 460 KB (gzip 134 KB) + no bundled docs |
| Access | Gated — new users need admin approval | ✅ Open — existing own-auth flow unchanged (register first admin, admin creates users) |
| Backend | Firebase (Auth/RTDB/Firestore/Storage/FCM) | Own Node + TiDB (user's own DB), no third-party SDKs |
| Test-frequency planner | Required vs conducted per layer/test | Partial — MoRTH frequency planner exists (per work item/qty); layer-wise required-vs-conducted is P1 |

## How to run / verify (done locally)

```bash
cd ~/workspace/qm-app
./node_modules/.bin/tsc --noEmit        # clean (exit 0)
./node_modules/.bin/vite build && ./node_modules/.bin/esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist
# build clean; dist/public/index.html + assets, dist/index.js
PORT=3101 NODE_ENV=production node dist/index.js
curl localhost:3101/api/health          # {"ok":true,"app":"rdx-civil-qm"}
curl localhost:3101/privacy             # 200 (SPA route, renders client-side)
curl localhost:3101/api/trpc/testMasters.categories?batch=1   # 7 categories
curl localhost:3101/api/trpc/testMasters.list?batch=1         # 54 definitions served (DB-less fallback)
```
(pnpm is not installed in this VM — local `.bin` binaries were used instead of `pnpm run build` / `pnpm check`. Same tools, same result.)

Compute smoke tests (via tsx, `shared/testDefinitions.ts`):
- GSB Grading I in-envelope sample → **Pass**, all 8 sieves pass.
- Same sample with excess fines → **Fail** (75µ below min).
- Generic preset (legacy): p_20/p_10/p_475/p_075 match old behaviour; fines > 2% → Fail.
- BC Grading 1 out-of-envelope → Fail (correct).
- Rebound 3×3 (9 readings, mean 33.1) → Indicative, est. 29.7 N/mm²; 5×5 with one 55 outlier → 1 discarded, corrected mean 33.0; legacy 12-reading entry (no grid) → uses all 12, unchanged.
- Incomplete preset → Pending (not Fail). `computeTest` on all 54 tests with empty inputs → 0 crashes.

## What was NOT verified
- **Live TiDB write** — no `DATABASE_URL` in this VM, so the migration was never applied to a real database and no inspection segment/check was saved end-to-end. The server was smoke-tested DB-less only. Migration SQL is MySQL syntax generated by drizzle-kit and hand-trimmed; run `drizzle-kit migrate` against a staging TiDB database first, and check the drizzle journal table picks up 0005 before production.
- **Real-device / mobile checks** — new pages were verified by build + server smoke test only, not in a phone browser. Photo capture (`capture="environment"`) and PWA install need a device check after deploy.
- **Gradation envelopes** — verified 29 Nov 2026 against published MoRTH 5th-Rev tables (see "Gradation verification — 29 Nov 2026" below). 19 of 23 presets corrected/passed; OGPC + seal coat A/B remain NOT verified (no combined envelope in MoRTH) and stay flagged in the app. Still check against the contract document before acceptance — the contract may name a different edition.
- **TWA/AAB build** — not done (needs deployed HTTPS URL + user decisions below).

## Play Store readiness

### Ready now
- [x] PWA manifest (`client/public/manifest.json`): name, short_name, standalone, theme/background `#1e3a5f`, start_url `/`, scope `/`, portrait
- [x] Icons: `icon-192.png` (192×192), `icon-512.png` (512×512, incl. maskable purpose), `apple-touch-icon.png` (180×180) — verified with `file`
- [x] Service worker (`sw.js`, cache v2, registered in PROD only) + offline IndexedDB queue
- [x] `assetlinks.json` already present for `com.rdx.civilqm` (`client/public/.well-known/`) — fingerprint `04:64:9D:…:CB:AC` (verify this matches the release keystore before TWA build)
- [x] Privacy Policy in-app at `/privacy` + linked from login — Play Store listing can link the deployed URL + `/privacy`
- [x] Version 1.1.0; no ads, no third-party SDKs, no data sharing (see Privacy page)
- [x] App size: web build ~460 KB JS — no large bundles

### Pending — user action needed
- [ ] **Deploy v1.1 to Render** (push to GitHub → Render auto-deploy; user decision — not done here)
- [ ] **Play Console account** ($25 one-time fee, user creates) + app listing
- [ ] **TWA/AAB build** with Bubblewrap (or PWABuilder) against the deployed HTTPS URL: `bubblewrap init --manifest https://<deployed-domain>/manifest.json`, then `bubblewrap build` (needs Java + Android SDK; signing keystore — create/keep the upload keystore safe, it cannot be recovered)
- [ ] Verify `assetlinks.json` fingerprint matches the TWA signing key; verify Digital Asset Links after deploy
- [ ] Screenshots for the listing (phone 1080×1920 + 7-inch tablet recommended): Dashboard, Tests list, Sieve preset, Rebound grid, Inspection checklist, Photo sheet — checklist, not yet captured
- [ ] Feature graphic 1024×500 + app icon 512×512 (icon exists; feature graphic to be made)
- [ ] Data safety form in Play Console: no data shared with third parties, no ads; account data + test data stored in user's own TiDB (declare per the Privacy page)
- [ ] Target API / versioning: TWA wraps the PWA, so no Android targetSdk in the web code; keep the PWA itself evergreen. Version plan: **1.1.0** (this rebuild) → 1.2.0 (P1: box-culvert BBS, layer-wise frequency planner, camber calculator) → 1.2.x patches.

### Play Store listing drafts (edit before submitting)
- **Short description (80 chars):** "Road QC lab tests, inspection checklists & photo reports — offline-first."
- **Full description (draft):** "RDx Civil QM is the quality-control app for road construction. 54 lab tests — soil, aggregate, bitumen, bituminous mix, concrete, cement and steel — with auto calculations and MoRTH/IS pass-fail checks. Gradation presets for GSB, WMM, WBM, BC, DBM and more. Rebound hammer grids (3×3/4×4/5×5). Inspection workflow: project → road segment → crust provision → layer-wise photo checklist, with a printable SQM/NQM photo sheet. Works offline on site and syncs when back online. No ads, no data sharing — your data stays in your own database."
- **Feature list:** 54 MoRTH/IS tests • gradation presets • rebound grids • inspection checklists with photos • SQM/NQM photo sheet • test-frequency planner • offline-first • per-test PDF reports.

## Correction note (for the record)
The follow-up brief said RDx uses "Firebase auth" — it does not. The code has **no Firebase anywhere** (grep verified): auth is own bcrypt + session tokens in TiDB, data in TiDB, server on Render. The Privacy Policy was written from the actual data flow. DigiQM is the Firebase one.

## What still needs the user
1. ~~Verify gradation envelopes against the project MoRTH tables (or tell me which table edition the project follows).~~ — DONE 29 Nov 2026, see below (OGPC/seal still unverified; contract edition still worth confirming).
2. Deploy decision: push to GitHub + Render (v1.1) — then device test (inspection photos, PWA install).
3. Play Console account + $25 fee + keystore decisions for the TWA/AAB build.
4. Screenshots + feature graphic, or ask for them to be made.

## Gradation verification — 29 Nov 2026

Checked every preset in `shared/gradationPresets.ts` against published reproductions of the MoRTH Specifications (5th Revision, 2013) tables and IS 383 Table 4. Sources were cross-checked across multiple independent reproductions (GeM tender docs, Scribd MoRTH Section 400/500 extracts, academic mix-design notes); where they disagreed, the majority 5th-Rev reading was used and the conflict noted. MoRTH tables win over DigiQM — DigiQM's dex strings list gradation screens but no envelope values, so it could not settle any number.

**Headline: the file as built was mostly wrong.** GSB II/III and IV–VI carried the 4th-Revision close-graded table (and IV–VI were exact copies of I/II); WBM II/III, screenings, BC, DBM, BM and SDBC envelopes were invented or copied from the wrong mix. All of those are now rewritten to the 5th-Rev tables. 19 of 23 presets are now verified; 3 (OGPC, seal A, seal B) stay NOT verified; generic has no envelope by design.

| Preset | Source | Verdict | What changed |
|---|---|---|---|
| Generic | — (no envelope) | Pass (N/A) | None |
| GSB Grading I | MoRTH Table 400-1 | Corrected | 0.425 mm 10–25 → **10–15**; 75µ 3–10 → **0–5** |
| GSB Grading II | MoRTH Table 400-1 | Corrected | 26.5 mm 80–100 → **70–100**; 9.5 mm 55–80 → **50–80**; 0.425 mm 15–30 → **10–15**; 75µ 3–10 → **0–5** |
| GSB Grading III | MoRTH Table 400-1 | Corrected (rewritten) | Was 4th-Rev close-graded (26.5 mm 100, 9.5 mm 70–95, 4.75 mm 50–80…). Now coarse-graded: 53 mm 100, 26.5 mm **55–75**, 4.75 mm **10–30**, 75µ **0–5** only |
| GSB Grading IV | MoRTH Table 400-1 | Corrected (rewritten) | Was an exact copy of Grading I. Now: 53 mm 100, 26.5 mm **50–80**, 4.75 mm **15–35**, 75µ **0–5** only |
| GSB Grading V | MoRTH Table 400-1 | Corrected (rewritten) | Was an exact copy of Grading II. Now open-graded: 75 mm 100, 53 mm 80–100, 26.5 mm 55–90, 9.5 mm 35–65, 4.75 mm **25–50**, 2.36 mm **10–20**, **0.85 mm 2–10**, 0.425 mm **0–5** (no 75µ limit) |
| GSB Grading VI | MoRTH Table 400-1 | Corrected (rewritten) | Was an exact copy of Grading III. Now: 53 mm 100, 26.5 mm **75–100**, 9.5 mm **55–75**, 4.75 mm **30–55**, 2.36 mm **10–25**, 0.425 mm **0–8**, 75µ **0–3** |
| WMM | MoRTH Table 400-11 | Corrected | 75µ 0–8 → **0–5** (5th-Rev reproductions; some older docs say 0–8). Rest matches |
| WBM Grading II | MoRTH Table 400-7, Gr. 2 | Corrected (rewritten) | Was invented (63 mm 100, 45 mm 85–100…). Now 63–45 mm: 90 mm 100, 63 mm **90–100**, 53 mm **25–75**, 45 mm **0–15**, 22.4 mm **0–5** |
| WBM Grading III | MoRTH Table 400-7, Gr. 3 | Corrected (rewritten) | Was invented. Now 53–22.4 mm: 63 mm 100, 53 mm **95–100**, 45 mm **65–90**, 22.4 mm **0–10**, 11.2 mm **0–5** |
| WBM Screening A | MoRTH Table 400-8, Type A | Corrected (rewritten) | Was 11.2 mm 90–100, 5.6 mm 30–70, 75µ 0–5. Now: 13.2 mm 100, 11.2 mm **95–100**, 5.6 mm **15–35**, **180µ 0–10** (limit is on 180µ, not 75µ) |
| WBM Screening B | MoRTH Table 400-8, Type B | Corrected (rewritten) | Was 5.6 mm 85–100, 75µ 0–5. Now: 11.2 mm 100, 5.6 mm **90–100**, **180µ 15–35** |
| BC Grading 1 | MoRTH Table 500-10 | Corrected (rewritten) | Was SDBC-like (13.2 mm 90–100…). Now: 26.5 mm 100, 19 mm **90–100**, 13.2 mm **59–79**, 9.5 mm **52–72**, 4.75 mm 35–55, 2.36 mm **28–44**, 1.18 mm **20–34**, 0.6 mm **15–27**, 0.3 mm **10–20**, 0.15 mm **5–13**, 75µ **2–8** |
| BC Grading 2 | MoRTH Table 500-10 | Corrected (rewritten) | Was 13.2 mm 100, 4.75 mm 70–90…. Now: 19 mm 100, 13.2 mm **90–100**, 9.5 mm **70–88**, 4.75 mm **53–71**, 2.36 mm **42–58**, 1.18 mm **34–48**, 0.6 mm **26–38**, 0.3 mm **18–28**, 0.15 mm **12–20**, 75µ 4–10 |
| DBM Grading 1 | MoRTH Table 500-11 | Corrected | 26.5 mm 65–90 → **63–93**; 13.2 mm 45–70 → **55–75**; 4.75 mm 25–55 → **38–54**; 2.36 mm 20–40 → **28–42**; 0.3 mm 5–15 → **7–21**; removed invented 0.6 mm sieve |
| DBM Grading 2 | MoRTH Table 500-11 | Corrected | Added 19 mm **71–95**; 13.2 mm 60–80 → **56–80**; 4.75 mm 35–55 → **38–54**; 2.36 mm 25–40 → **28–42**; 0.3 mm 7–15 → **7–21**; removed invented 0.6 mm sieve |
| BM Grading 2 | MoRTH Table 500-9 | Corrected (rewritten, relabelled) | Was an invented mix. Now BM Grading 2 (26.5 mm NMAS): 26.5 mm 100, 19 mm 90–100, 13.2 mm **56–88**, 4.75 mm **16–36**, 2.36 mm **4–19**, 0.3 mm **2–10**, 75µ **0–8**. BM Grading 1 (40 mm) exists in the table but is not a preset |
| SDBC Grading 1 | MoRTH Table 500-13 | Corrected (rewritten) | Was identical to the old BC-1. Now: 19 mm 100, 13.2 mm 90–100, 9.5 mm 70–90, 4.75 mm **35–51**, 2.36 mm **24–39**, 1.18 mm **15–30**, 0.3 mm **9–19**, 75µ **3–8** |
| SDBC Grading 2 | MoRTH Table 500-13 | Corrected (rewritten) | Was invented (9.5 mm 100, 4.75 mm 90–100…). Now: 13.2 mm 100, 9.5 mm 90–100, 4.75 mm **35–51**, 2.36 mm **24–39**, 1.18 mm **15–30**, 0.3 mm **9–19**, 75µ **3–8** |
| Fine Agg. IS 383 Zone II | IS 383 Table 4 | Pass | No change — matched exactly |
| OGPC | MoRTH Clause 510 | **NOT VERIFIED** | No combined envelope found in MoRTH 5th Rev — OGPC is specified by stone fractions (13.2 mm @ 0.18 m³ + 11.2 mm @ 0.09 m³ per 10 m²). Values kept as-is, source now says NOT VERIFIED; do not use for acceptance until the project spec confirms an envelope |
| Seal Coat Type A | MoRTH Clause 511 | **NOT VERIFIED** | No combined envelope in MoRTH — Type A liquid seal coat is 6.7 mm chips (100% passing 11.2 mm, retained on 2.36 mm). Values kept, flagged NOT VERIFIED |
| Seal Coat Type B | MoRTH Clause 511 | **NOT VERIFIED** | No combined envelope in MoRTH — Type B is premixed fine aggregate. Values kept, flagged NOT VERIFIED |

Notes:
- New sieves added to the catalog for the corrected tables: 90 mm, 850 micron, 180 micron. The 850-micron entry was initially missed in the catalog (preset referenced it, no field/calc existed) — the smoke test caught it (GSB-V mid-envelope failed) and it is fixed; all smoke tests now pass.
- Table-number note: WMM is Table 400-11 in the 5th-Rev numbering used here (some documents cite it as Table 400-13); DBM composition is Table 500-11 (some documents cite Table 500-10); SDBC composition is Table 500-13 (some job-mix documents cite Table 500-15). The numbers in the file follow the brief's numbering; the values are the 5th-Rev values either way.
- Re-verified after the fix: `tsc --noEmit` clean; production build clean (vite + esbuild); smoke test (`/tmp/smoke-gradation.mts`, kept outside the repo) — all 54 tests compute with empty inputs, every preset passes mid-envelope and fails below-minimum.

