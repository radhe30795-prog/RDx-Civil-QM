// ============================================================
// RDx Civil QM — Gradation Presets (MoRTH / PMGSY / IS 383 envelopes)
// Original RDx data file. Envelopes are the PUBLISHED MoRTH
// Specifications (5th Revision, 2013) / IS 383 grading tables — public
// standards, not copied from any app.
//
// VERIFIED 29 Nov 2026 against published reproductions of the
// MoRTH 5th Rev tables (see REBUILD-DIGIQM-PATTERN.md, section
// "Gradation verification — 29 Nov 2026"). Corrections made:
// GSB I–VI rewritten to Table 400-1 (the file previously carried
// the 4th-Rev close-graded table for II/III and copies of I/II
// for IV–VI); WBM II/III and screenings rewritten to Tables
// 400-7/400-8; BC/DBM/BM/SDBC rewritten to Tables 500-9/500-10/
// 500-11/500-13; WMM 75-micron limit corrected to 0–5.
// OGPC and seal-coat presets are NOT verified — MoRTH 5th Rev
// specifies those by stone fractions / Clause 511, with no
// combined gradation envelope; they stay flagged and must not
// be used for acceptance until the project spec confirms them.
// Every envelope must still be checked against the project
// specification / contract document before it is used for
// acceptance (the UI and report say so).
// To correct an envelope, edit it here — client + server agree,
// because testDefinitions.ts reads this file on both sides.
// ============================================================

export interface GradationSieve {
  /** key used in field/calc names, e.g. "53" -> field "r_53", calc "p_53" */
  key: string;
  /** sieve size label shown in the form */
  label: string;
  /** size in mm, for ordering (largest first) */
  mm: number;
}

/** Union of every sieve used by any preset, largest first. */
export const SIEVE_CATALOG: GradationSieve[] = [
  { key: "125", label: "125 mm", mm: 125 },
  { key: "90", label: "90 mm", mm: 90 },
  { key: "80", label: "80 mm", mm: 80 },
  { key: "75", label: "75 mm", mm: 75 },
  { key: "63", label: "63 mm", mm: 63 },
  { key: "53", label: "53 mm", mm: 53 },
  { key: "45", label: "45 mm", mm: 45 },
  { key: "40", label: "40 mm", mm: 40 },
  { key: "375", label: "37.5 mm", mm: 37.5 },
  { key: "265", label: "26.5 mm", mm: 26.5 },
  { key: "224", label: "22.4 mm", mm: 22.4 },
  { key: "20", label: "20 mm", mm: 20 },
  { key: "19", label: "19 mm", mm: 19 },
  { key: "132", label: "13.2 mm", mm: 13.2 },
  { key: "112", label: "11.2 mm", mm: 11.2 },
  { key: "10", label: "10 mm", mm: 10 },
  { key: "95", label: "9.5 mm", mm: 9.5 },
  { key: "56", label: "5.6 mm", mm: 5.6 },
  { key: "475", label: "4.75 mm", mm: 4.75 },
  { key: "28", label: "2.8 mm", mm: 2.8 },
  { key: "236", label: "2.36 mm", mm: 2.36 },
  { key: "118", label: "1.18 mm", mm: 1.18 },
  { key: "085", label: "850 micron", mm: 0.85 },
  { key: "06", label: "600 micron", mm: 0.6 },
  { key: "0425", label: "425 micron", mm: 0.425 },
  { key: "03", label: "300 micron", mm: 0.3 },
  { key: "018", label: "180 micron", mm: 0.18 },
  { key: "015", label: "150 micron", mm: 0.15 },
  { key: "009", label: "90 micron", mm: 0.09 },
  { key: "075", label: "75 micron", mm: 0.075 },
];

export interface PresetSieve {
  key: string;
  /** % passing lower limit (undefined = no lower limit, e.g. 100 only has max) */
  min?: number;
  /** % passing upper limit */
  max?: number;
}

export type GradationSection = "MoRTH" | "PMGSY" | "Both";

export interface GradationPreset {
  id: string;
  label: string;
  /** specification section this preset belongs to (form toggle) */
  section: GradationSection;
  /** published source of the envelope */
  source: string;
  /** sieves in this preset, largest first */
  sieves: PresetSieve[];
}

const s = (key: string, min?: number, max?: number): PresetSieve => ({ key, min, max });

export const GRADATION_PRESETS: GradationPreset[] = [
  {
    id: "generic",
    label: "Generic — no envelope (coarse agg.)",
    section: "Both",
    source: "No envelope — % passing only (legacy RDx behaviour)",
    sieves: [s("40"), s("20"), s("10"), s("475"), s("236"), s("075")],
  },
  // --- GSB, MoRTH Table 400-1, Gradings I–VI (5th Rev) ---
  // Verified 29 Nov 2026. I/II close-graded, III/IV coarse-graded,
  // V/VI open-graded (drainage). Blank = no limit in the table.
  {
    id: "gsb1",
    label: "GSB Grading I — MoRTH Table 400-1",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-1, Grading I",
    sieves: [s("75", 100, 100), s("53", 80, 100), s("265", 55, 90), s("95", 35, 65), s("475", 25, 55), s("236", 20, 40), s("0425", 10, 15), s("075", 0, 5)],
  },
  {
    id: "gsb2",
    label: "GSB Grading II — MoRTH Table 400-1",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-1, Grading II",
    sieves: [s("53", 100, 100), s("265", 70, 100), s("95", 50, 80), s("475", 40, 65), s("236", 30, 50), s("0425", 10, 15), s("075", 0, 5)],
  },
  {
    id: "gsb3",
    label: "GSB Grading III — MoRTH Table 400-1",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-1, Grading III",
    sieves: [s("53", 100, 100), s("265", 55, 75), s("475", 10, 30), s("075", 0, 5)],
  },
  {
    id: "gsb4",
    label: "GSB Grading IV — MoRTH Table 400-1",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-1, Grading IV",
    sieves: [s("53", 100, 100), s("265", 50, 80), s("475", 15, 35), s("075", 0, 5)],
  },
  {
    id: "gsb5",
    label: "GSB Grading V — MoRTH Table 400-1",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-1, Grading V",
    sieves: [s("75", 100, 100), s("53", 80, 100), s("265", 55, 90), s("95", 35, 65), s("475", 25, 50), s("236", 10, 20), s("085", 2, 10), s("0425", 0, 5)],
  },
  {
    id: "gsb6",
    label: "GSB Grading VI — MoRTH Table 400-1",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-1, Grading VI",
    sieves: [s("53", 100, 100), s("265", 75, 100), s("95", 55, 75), s("475", 30, 55), s("236", 10, 25), s("0425", 0, 8), s("075", 0, 3)],
  },
  // --- WMM, MoRTH Table 400-11 (5th Rev; also cited as Table 400-13) ---
  // Verified 29 Nov 2026. 75-micron limit is 0–5 in 5th-Rev
  // reproductions (some older docs say 0–8).
  {
    id: "wmm",
    label: "WMM — MoRTH Table 400-11",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-11 (Wet Mix Macadam)",
    sieves: [s("53", 100, 100), s("45", 95, 100), s("224", 60, 80), s("112", 40, 60), s("475", 25, 40), s("236", 15, 30), s("06", 8, 22), s("075", 0, 5)],
  },
  // --- WBM, MoRTH Table 400-7 (coarse aggregate) ---
  // Verified 29 Nov 2026. Grading 2 = 63–45 mm, Grading 3 = 53–22.4 mm.
  {
    id: "wbm2",
    label: "WBM Grading II (63–45 mm) — MoRTH Table 400-7",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-7, Grading 2",
    sieves: [s("90", 100, 100), s("63", 90, 100), s("53", 25, 75), s("45", 0, 15), s("224", 0, 5)],
  },
  {
    id: "wbm3",
    label: "WBM Grading III (53–22.4 mm) — MoRTH Table 400-7",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-7, Grading 3",
    sieves: [s("63", 100, 100), s("53", 95, 100), s("45", 65, 90), s("224", 0, 10), s("112", 0, 5)],
  },
  // --- WBM screening, MoRTH Table 400-8 ---
  // Verified 29 Nov 2026. Limits are on the 180-micron sieve, not 75-micron.
  {
    id: "screen-a",
    label: "WBM Screening Type A (13.2 mm)",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-8, Screening Type A",
    sieves: [s("132", 100, 100), s("112", 95, 100), s("56", 15, 35), s("018", 0, 10)],
  },
  {
    id: "screen-b",
    label: "WBM Screening Type B (11.2 mm)",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 400-8, Screening Type B",
    sieves: [s("112", 100, 100), s("56", 90, 100), s("018", 15, 35)],
  },
  // --- BC, MoRTH Table 500-10 (5th Rev) ---
  // Verified 29 Nov 2026. Note 5th-Rev values differ from 4th Rev
  // (e.g. BC-1 19 mm is 90–100, not 79–100).
  {
    id: "bc1",
    label: "BC Grading 1 (19 mm) — MoRTH Table 500-10",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-10, BC Grading 1",
    sieves: [s("265", 100, 100), s("19", 90, 100), s("132", 59, 79), s("95", 52, 72), s("475", 35, 55), s("236", 28, 44), s("118", 20, 34), s("06", 15, 27), s("03", 10, 20), s("015", 5, 13), s("075", 2, 8)],
  },
  {
    id: "bc2",
    label: "BC Grading 2 (13.2 mm) — MoRTH Table 500-10",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-10, BC Grading 2",
    sieves: [s("19", 100, 100), s("132", 90, 100), s("95", 70, 88), s("475", 53, 71), s("236", 42, 58), s("118", 34, 48), s("06", 26, 38), s("03", 18, 28), s("015", 12, 20), s("075", 4, 10)],
  },
  // --- DBM, MoRTH Table 500-11 (composition; also cited as Table 500-10 in some docs) ---
  // Verified 29 Nov 2026.
  {
    id: "dbm1",
    label: "DBM Grading 1 (37.5 mm) — MoRTH Table 500-11",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-11, DBM Grading 1",
    sieves: [s("45", 100, 100), s("375", 95, 100), s("265", 63, 93), s("132", 55, 75), s("475", 38, 54), s("236", 28, 42), s("03", 7, 21), s("075", 2, 8)],
  },
  {
    id: "dbm2",
    label: "DBM Grading 2 (26.5 mm) — MoRTH Table 500-11",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-11, DBM Grading 2",
    sieves: [s("375", 100, 100), s("265", 90, 100), s("19", 71, 95), s("132", 56, 80), s("475", 38, 54), s("236", 28, 42), s("03", 7, 21), s("075", 2, 8)],
  },
  // --- BM, MoRTH Table 500-9 ---
  // Verified 29 Nov 2026 as Grading 2 (26.5 mm NMAS, 50–75 mm layer —
  // the usual PMGSY case). Grading 1 (40 mm NMAS) also exists in the
  // table but is not a preset here.
  {
    id: "bm",
    label: "BM Grading 2 (26.5 mm) — MoRTH Table 500-9",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-9, BM Grading 2",
    sieves: [s("265", 100, 100), s("19", 90, 100), s("132", 56, 88), s("475", 16, 36), s("236", 4, 19), s("03", 2, 10), s("075", 0, 8)],
  },
  // --- SDBC, MoRTH Table 500-13 (composition; also cited as Table 500-15 in job-mix docs) ---
  // Verified 29 Nov 2026.
  {
    id: "sdbc1",
    label: "SDBC Grading 1 (13.2 mm) — MoRTH Table 500-13",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-13, SDBC Grading 1",
    sieves: [s("19", 100, 100), s("132", 90, 100), s("95", 70, 90), s("475", 35, 51), s("236", 24, 39), s("118", 15, 30), s("03", 9, 19), s("075", 3, 8)],
  },
  {
    id: "sdbc2",
    label: "SDBC Grading 2 (9.5 mm) — MoRTH Table 500-13",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Table 500-13, SDBC Grading 2",
    sieves: [s("132", 100, 100), s("95", 90, 100), s("475", 35, 51), s("236", 24, 39), s("118", 15, 30), s("03", 9, 19), s("075", 3, 8)],
  },
  {
    id: "morth-mss-a",
    label: "MSS Type A — MoRTH Clause 513",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Clause 513, Mix Seal Surfacing Type A",
    sieves: [s("112", 100, 100), s("56", 52, 88), s("28", 14, 38), s("009", 0, 5)],
  },
  {
    id: "morth-mss-b",
    label: "MSS Type B — MoRTH Clause 513",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Clause 513, Mix Seal Surfacing Type B",
    sieves: [s("132", 100, 100), s("112", 88, 100), s("56", 31, 52), s("28", 5, 25), s("009", 0, 5)],
  },
  // --- Fine aggregate, IS 383 Zone II ---
  // Verified 29 Nov 2026 — matches IS 383 Table 4, Zone II exactly.
  {
    id: "fineagg",
    label: "Fine Aggregate — IS 383 Zone II",
    section: "MoRTH",
    source: "IS 383, Table 4, Grading Zone II",
    sieves: [s("10", 100, 100), s("475", 90, 100), s("236", 75, 100), s("118", 55, 90), s("06", 35, 59), s("03", 8, 30), s("015", 0, 10)],
  },
  // --- OGPC, MoRTH Clause 510 (Open Graded Premix Carpet) ---
  // NOT VERIFIED 29 Nov 2026: MoRTH 5th Rev specifies OGPC by stone
  // fractions (13.2 mm @ 0.18 m³ + 11.2 mm @ 0.09 m³ per 10 m²),
  // not by a combined gradation envelope — no Table 500-15 combined
  // envelope was found in published sources (Table 500-15 in job-mix
  // docs is the SDBC composition table). Do NOT use for acceptance
  // until the project spec confirms an envelope.
  {
    id: "ogpc",
    label: "OGPC (Open Graded Premix Carpet)",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Clause 510 — NOT VERIFIED: no combined envelope in MoRTH; verify against project spec",
    sieves: [s("19", 100, 100), s("132", 85, 100), s("95", 55, 75), s("475", 10, 30), s("236", 5, 15), s("075", 0, 3)],
  },
  // --- Seal coat, MoRTH Clause 511 ---
  // NOT VERIFIED 29 Nov 2026: Clause 511 specifies seal coat by
  // stone chips (Type A liquid seal coat: 6.7 mm chips, 100% passing
  // 11.2 mm, retained on 2.36 mm) / premixed fine aggregate (Type B),
  // not by a combined gradation envelope. Do NOT use for acceptance
  // until the project spec confirms an envelope.
  {
    id: "seal-a",
    label: "Seal Coat Type A (11.2 mm)",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Clause 511, Type A — NOT VERIFIED: no combined envelope in MoRTH; verify against project spec",
    sieves: [s("112", 100, 100), s("56", 85, 100), s("236", 0, 30), s("075", 0, 5)],
  },
  {
    id: "seal-b",
    label: "Seal Coat Type B (13.2 mm)",
    section: "MoRTH",
    source: "MoRTH Specifications (5th Rev), Clause 511, Type B — NOT VERIFIED: no combined envelope in MoRTH; verify against project spec",
    sieves: [s("132", 100, 100), s("112", 85, 100), s("56", 0, 40), s("236", 0, 15), s("075", 0, 5)],
  },
  // ==========================================================
  // PMGSY section — MoRD "Specifications for Rural Roads"
  // (First Revision, IRC/MoRD 2014), the governing spec for
  // PMGSY works. Every envelope below was read directly from
  // the published book (Section 400/500 tables) on
  // 2026-12-07. "<15" fines limits are stored as max 15.
  // GSB Close Graded I/II/III are MoRTH 4th-Rev Table 400-1 —
  // not in the 2014 rural-roads book, but still specified in
  // many PMGSY DPRs / QAH formats, so they live here with
  // their true source named. OGPC / seal coat have no
  // combined envelope in the rural-roads book either
  // (stone fractions only) — flagged NOT VERIFIED.
  // ==========================================================
  {
    id: "pmgsy-gsb1",
    label: "GSB Grading I — PMGSY Table 400.1-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.1-A, Grading I (75 micron <15; not over 5 on clayey subgrade / drainage condition)",
    sieves: [s("75", 100, 100), s("265", 55, 75), s("475", 10, 30), s("075", 0, 15)],
  },
  {
    id: "pmgsy-gsb2",
    label: "GSB Grading II — PMGSY Table 400.1-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.1-A, Grading II (75 micron <15; not over 5 on clayey subgrade / drainage condition)",
    sieves: [s("53", 100, 100), s("265", 50, 80), s("475", 15, 35), s("075", 0, 15)],
  },
  {
    id: "pmgsy-gsb3",
    label: "GSB Grading III — PMGSY Table 400.1-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.1-A, Grading III (75 micron <15; not over 5 on clayey subgrade / drainage condition)",
    sieves: [s("265", 100, 100), s("475", 25, 45), s("075", 0, 15)],
  },
  {
    id: "pmgsy-gravel-sb1",
    label: "Gravel Sub-base Grading I — PMGSY Table 400.1-B",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.1-B, Grading I (natural gravel sub-base, 75 micron <15)",
    sieves: [s("53", 100, 100), s("265", 75, 95), s("95", 40, 75), s("475", 30, 60), s("0425", 15, 30), s("075", 0, 15)],
  },
  {
    id: "pmgsy-gravel-sb2",
    label: "Gravel Sub-base Grading II — PMGSY Table 400.1-B",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.1-B, Grading II (natural gravel sub-base, 75 micron <15)",
    sieves: [s("375", 100, 100), s("19", 80, 100), s("95", 55, 80), s("475", 40, 60), s("0425", 15, 30), s("075", 0, 15)],
  },
  {
    id: "pmgsy-gsb-close1",
    label: "GSB Close Graded I — PMGSY (MoRTH 4th Rev Table 400-1)",
    section: "PMGSY",
    source: "MoRTH Specifications (4th Rev), Table 400-1, Close Graded Grading I — as specified in PMGSY DPRs / QAH formats",
    sieves: [s("75", 100, 100), s("53", 80, 100), s("265", 55, 90), s("95", 35, 65), s("475", 25, 55), s("236", 20, 40), s("0425", 10, 25), s("075", 3, 10)],
  },
  {
    id: "pmgsy-gsb-close2",
    label: "GSB Close Graded II — PMGSY (MoRTH 4th Rev Table 400-1)",
    section: "PMGSY",
    source: "MoRTH Specifications (4th Rev), Table 400-1, Close Graded Grading II — as specified in PMGSY DPRs / QAH formats",
    sieves: [s("53", 100, 100), s("265", 70, 100), s("95", 50, 80), s("475", 40, 65), s("236", 30, 50), s("0425", 15, 25), s("075", 3, 10)],
  },
  {
    id: "pmgsy-gsb-close3",
    label: "GSB Close Graded III — PMGSY (MoRTH 4th Rev Table 400-1)",
    section: "PMGSY",
    source: "MoRTH Specifications (4th Rev), Table 400-1, Close Graded Grading III — as specified in PMGSY DPRs / QAH formats",
    sieves: [s("265", 100, 100), s("95", 65, 95), s("475", 50, 80), s("236", 40, 65), s("0425", 20, 35), s("075", 3, 10)],
  },
  {
    id: "pmgsy-soilagg-base-a",
    label: "Gravel Base Grading A — PMGSY Table 400.2-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.2-A, Grading A (gravel sub-base/base course)",
    sieves: [s("53", 100, 100), s("375", 97, 100), s("19", 67, 81), s("475", 33, 47), s("0425", 10, 19), s("075", 4, 15)],
  },
  {
    id: "pmgsy-soilagg-base-b",
    label: "Gravel Base Grading B — PMGSY Table 400.2-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.2-A, Grading B (gravel sub-base/base course)",
    sieves: [s("375", 100, 100), s("265", 97, 100), s("95", 56, 70), s("475", 39, 53), s("0425", 12, 21), s("075", 4, 15)],
  },
  {
    id: "pmgsy-soilagg-base-c",
    label: "Gravel Base Grading C — PMGSY Table 400.2-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.2-A, Grading C (gravel sub-base/base course)",
    sieves: [s("265", 100, 100), s("19", 97, 100), s("95", 67, 79), s("475", 47, 59), s("0425", 12, 21), s("075", 4, 15)],
  },
  {
    id: "pmgsy-soilagg-80",
    label: "Soil-Aggregate 80 mm — PMGSY Table 400.2-B",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.2-B, Nominal Maximum Size 80 mm (soil-aggregate sub-base/base)",
    sieves: [s("80", 100, 100), s("40", 80, 100), s("20", 60, 80), s("10", 45, 65), s("475", 30, 50), s("06", 10, 30), s("075", 5, 15)],
  },
  {
    id: "pmgsy-soilagg-40",
    label: "Soil-Aggregate 40 mm — PMGSY Table 400.2-B",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.2-B, Nominal Maximum Size 40 mm (soil-aggregate sub-base/base)",
    sieves: [s("40", 100, 100), s("20", 80, 100), s("10", 55, 80), s("475", 40, 60), s("236", 30, 50), s("06", 15, 30), s("075", 5, 15)],
  },
  {
    id: "pmgsy-soilagg-20",
    label: "Soil-Aggregate 20 mm — PMGSY Table 400.2-B",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.2-B, Nominal Maximum Size 20 mm (soil-aggregate sub-base/base)",
    sieves: [s("20", 100, 100), s("10", 80, 100), s("475", 50, 75), s("236", 35, 60), s("06", 15, 35), s("075", 5, 15)],
  },
  {
    id: "pmgsy-gravel-surface",
    label: "Gravel Surface Course — PMGSY Table 400.3-A",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.3-A (gravel for surface course)",
    sieves: [s("265", 100, 100), s("19", 97, 100), s("475", 41, 71), s("0425", 12, 28), s("075", 9, 16)],
  },
  {
    id: "pmgsy-soilagg-surface",
    label: "Soil-Aggregate Surface 10 mm — PMGSY Table 400.3-B",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.3-B, Nominal Maximum Size 10 mm (soil-aggregate surface course)",
    sieves: [s("10", 100, 100), s("475", 80, 100), s("236", 50, 80), s("118", 40, 65), s("03", 20, 40), s("075", 10, 25)],
  },
  {
    id: "pmgsy-wbm1",
    label: "WBM Grading 1 (90–45 mm) — PMGSY Table 400.8",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.8, WBM Grading 1 (sub-base only)",
    sieves: [s("125", 100, 100), s("90", 90, 100), s("63", 25, 60), s("45", 0, 15), s("224", 0, 5)],
  },
  {
    id: "pmgsy-wbm2",
    label: "WBM Grading 2 (63–45 mm) — PMGSY Table 400.8",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.8, WBM Grading 2",
    sieves: [s("75", 100, 100), s("63", 90, 100), s("53", 25, 75), s("45", 0, 15), s("224", 0, 5)],
  },
  {
    id: "pmgsy-wbm3",
    label: "WBM Grading 3 (53–22.4 mm) — PMGSY Table 400.8",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.8, WBM Grading 3",
    sieves: [s("63", 100, 100), s("53", 95, 100), s("45", 65, 90), s("224", 0, 10), s("112", 0, 5)],
  },
  {
    id: "pmgsy-screen-a",
    label: "WBM Screening A (13.2 mm) — PMGSY Table 400.9",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.9, Screening Type A",
    sieves: [s("132", 100, 100), s("112", 95, 100), s("56", 15, 35), s("018", 0, 10)],
  },
  {
    id: "pmgsy-screen-b",
    label: "WBM Screening B (11.2 mm) — PMGSY Table 400.9",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.9, Screening Type B",
    sieves: [s("112", 100, 100), s("95", 80, 100), s("56", 50, 70), s("018", 15, 35)],
  },
  {
    id: "pmgsy-wmm",
    label: "WMM — PMGSY Table 400.12",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 400.12 (Wet Mix Macadam)",
    sieves: [s("53", 100, 100), s("45", 95, 100), s("224", 60, 80), s("112", 40, 60), s("475", 25, 40), s("236", 15, 30), s("06", 8, 22), s("075", 0, 5)],
  },
  {
    id: "pmgsy-bm",
    label: "BM (26.5 mm) — PMGSY Table 500.4",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 500.4 (Bituminous Macadam composition)",
    sieves: [s("265", 100, 100), s("19", 90, 100), s("132", 56, 88), s("475", 16, 36), s("236", 4, 19), s("03", 2, 10), s("075", 0, 5)],
  },
  {
    id: "pmgsy-mss-a",
    label: "MSS Type A — PMGSY Table 500.11",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 500.11, Mix Seal Surfacing Type A",
    sieves: [s("112", 100, 100), s("56", 52, 88), s("28", 14, 38), s("009", 0, 5)],
  },
  {
    id: "pmgsy-mss-b",
    label: "MSS Type B — PMGSY Table 500.11",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Table 500.11, Mix Seal Surfacing Type B",
    sieves: [s("132", 100, 100), s("112", 88, 100), s("56", 31, 52), s("28", 5, 25), s("009", 0, 5)],
  },
  {
    id: "pmgsy-ogpc",
    label: "OGPC — PMGSY Clause 506 (NOT VERIFIED)",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Clause 506 — NOT VERIFIED: specified by stone fractions (13.2 mm + 11.2 mm), no combined envelope; verify against project spec",
    sieves: [s("19", 100, 100), s("132", 85, 100), s("95", 55, 75), s("475", 10, 30), s("236", 5, 15), s("075", 0, 3)],
  },
  {
    id: "pmgsy-seal-a",
    label: "Seal Coat Type A — PMGSY Clause 508 (NOT VERIFIED)",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Clause 508, Type A — NOT VERIFIED: specified by stone chips, no combined envelope; verify against project spec",
    sieves: [s("112", 100, 100), s("56", 85, 100), s("236", 0, 30), s("075", 0, 5)],
  },
  {
    id: "pmgsy-seal-b",
    label: "Seal Coat Type B — PMGSY Clause 508 (NOT VERIFIED)",
    section: "PMGSY",
    source: "MoRD Specifications for Rural Roads (2014), Clause 508, Type B — NOT VERIFIED: specified by stone chips, no combined envelope; verify against project spec",
    sieves: [s("132", 100, 100), s("112", 85, 100), s("56", 0, 40), s("236", 0, 15), s("075", 0, 5)],
  },
];

export function getGradationPreset(id: string | undefined | null): GradationPreset {
  return GRADATION_PRESETS.find((p) => p.id === id) ?? GRADATION_PRESETS[0];
}

/** Presets shown under a specification section (generic shows in both). */
export function presetsForSection(section: "MoRTH" | "PMGSY"): GradationPreset[] {
  return GRADATION_PRESETS.filter((p) => p.section === section || p.section === "Both");
}

export function sieveLabel(key: string): string {
  return SIEVE_CATALOG.find((x) => x.key === key)?.label ?? key;
}
