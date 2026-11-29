# RDx Civil QM — Quality Control & Lab Testing

Standalone mobile-first PWA for road-construction quality control & lab testing.
Separate app from the RDx ERP. Play Store bound (via TWA/Bubblewrap).

## Stack
- Frontend: React 19 + Vite + Tailwind CSS v4, mobile-first, PWA (manifest + service worker + offline IndexedDB queue)
- Backend: Node.js + Express + tRPC 11 + superjson
- ORM: Drizzle + mysql2 (TiDB Cloud Serverless, MySQL-compatible)
- Deploy: Docker + render.yaml (free tier)

## Quick start (local dev)
```bash
cp .env.example .env        # set DATABASE_URL to your TiDB `qm` database
pnpm install
pnpm exec drizzle-kit migrate   # or: pnpm db:migrate
pnpm dev                    # server on :3000, vite proxy for /api
```

## Test masters (54 tests, 7 categories)
All definitions live in `shared/testDefinitions.ts` — single source of truth used by
both client (live form calc) and server (authoritative compute on save).

| Category | Tests |
|---|---|
| Soil (15) | Grain Size, Liquid Limit, Plastic Limit & PI, Std Proctor, Mod Proctor, Sand Replacement, Core Cutter, Lab CBR, Free Swell Index, Field CBR, Plate Load, Benkelman Beam, Natural Moisture, Moisture at Compaction, Layer Thickness |
| Aggregate (9) | Sieve Analysis (23 gradation presets — GSB 1–6, WMM, WBM II/III, BC 1/2, DBM 1/2, BM, SDBC 1/2, fine agg., OGPC, screening, seal coat), Impact Value, Crushing Value, LA Abrasion, Flakiness, Elongation, Water Absorption, Specific Gravity, Sand Equivalent |
| Bitumen (12) | Penetration, Softening Point, Ductility, Viscosity, Flash & Fire Point, Specific Gravity, Stripping, Elastic Recovery, Emulsion Residue, Emulsion Viscosity, Prime Coat, Tack Coat |
| Bituminous Mix (4) | Marshall Stability & Flow, Binder Content, Air Voids/VMA/VFB, Field Core Density |
| Concrete (6) | Cube Strength 7/28d, Slump, Beam Flexural, Rebound Hammer (3×3/4×4/5×5 grids), UPV, Water Quality |
| Cement (5) | Fineness, Consistency, Setting Time, Soundness, Compressive Strength |
| Steel (3) | Tensile/Yield/Elongation, Bend Test, Weight per metre |

Each test: typed input fields → auto calculations → MoRTH/IS pass/fail limits
(grade-aware where applicable, e.g. bitumen VG grades, concrete grades, steel grades).

## v1.1 — DigiQM-pattern rebuild (Nov 2026)
- **Inspection workflow** (`/inspection`): Project → road segment → crust provision
  vs progress (Subgrade/GSB/WMM/WBM/DBM/BC/CC) → layer-wise photo checklist.
  New tables: `road_segments`, `crust_provisions`, `inspection_checks`
  (migration `drizzle/0005_inspection_workflow.sql`). Online-first.
- **Gradation presets** on Sieve Analysis: 23 MoRTH/IS envelopes with per-sieve
  pass/fail (`shared/gradationPresets.ts`).
- **Rebound Hammer grids**: 3×3 / 4×4 / 5×5, per-reading indicative strength
  (IS 13311-2, outlier rule ±20% of mean).
- **Per-test PDF**: existing print flow + SQM/NQM photo sheet (`/photos/:projectId`).
- **Privacy Policy** in-app at `/privacy` (public route, linked from login).
- See `REBUILD-DIGIQM-PATTERN.md` for the full change list, the
  Better-than-DigiQM comparison and the Play Store checklist.

## Key files
- `shared/testDefinitions.ts` — all test definitions + compute engine
- `shared/gradationPresets.ts` — gradation envelopes (MoRTH/IS tables)
- `shared/inspection.ts` — crust layers, checklist items, reference links
- `drizzle/schema.ts` — projects, test_masters, test_entries + inspection tables
- `drizzle/0001_seed_masters.sql` — seeds test masters (idempotent; `testMasters.ensureSeeded` also seeds any missing codes from the definitions)
- `server/routers.ts` — tRPC: projects, testMasters, entries, dashboard, inspection
- `client/src/components/TestForm.tsx` — dynamic form renderer (fields → live calcs → limits)
- `client/src/pages/` — Dashboard, Projects, Tests, Entry, Register, Report (print), Inspection, PhotoSheet, Privacy

## Deploy (Render free tier)
1. Push to GitHub, Render → New → Blueprint → select repo
2. Set `DATABASE_URL` (TiDB Cloud, database `qm`) and `DB_SSL=true`
3. Migrations run automatically at boot via `entrypoint.sh`

## Play Store (TWA)
PWA is installable (manifest + SW + 192/512 icons + `assetlinks.json` for
`com.rdx.civilqm` already in `client/public/.well-known/`).
AAB via Bubblewrap against the deployed HTTPS URL — after deploy, with the
user's Play Console account ($25 one-time fee) and the upload keystore.
See `REBUILD-DIGIQM-PATTERN.md` → "Play Store checklist" for the full
ready / pending-user-action list. Version: 1.1.0.
