// ============================================================
// RDx Civil QM — Inspection workflow constants (original RDx)
// Project → Road Segment → Crust provision vs progress →
// layer-wise photo checklist. Pattern inspired by the DigiQM
// inspection workflow (public concept), all content original.
// ============================================================

export const CRUST_LAYERS = [
  "Subgrade",
  "GSB",
  "WMM",
  "WBM",
  "DBM",
  "BC",
  "CC",
] as const;
export type CrustLayer = (typeof CRUST_LAYERS)[number];

/** Typical design thickness (mm) pre-filled when a provision is added. */
export const TYPICAL_THICKNESS_MM: Record<CrustLayer, number> = {
  Subgrade: 500,
  GSB: 200,
  WMM: 250,
  WBM: 75,
  DBM: 50,
  BC: 40,
  CC: 300,
};

/** Photo-checklist items per layer. */
export const LAYER_CHECK_ITEMS: Record<CrustLayer, string[]> = {
  Subgrade: ["Camber / cross-fall", "Width", "Thickness", "Compaction (FDD)", "Surface finish", "Moisture content"],
  GSB: ["Camber / cross-fall", "Width", "Thickness", "Gradation", "Compaction (FDD)", "Surface finish"],
  WMM: ["Camber / cross-fall", "Width", "Thickness", "Gradation", "Compaction (FDD)", "Surface finish"],
  WBM: ["Camber / cross-fall", "Width", "Thickness", "Gradation", "Rolling / compaction", "Surface finish"],
  DBM: ["Camber / cross-fall", "Width", "Thickness", "Surface (segregation)", "Temperature at laying", "Compaction (core)"],
  BC: ["Camber / cross-fall", "Width", "Thickness", "Surface (segregation)", "Temperature at laying", "Compaction (core)", "Riding quality"],
  CC: ["Camber / cross-fall", "Width", "Thickness", "Surface finish", "Joints (contraction/expansion)", "Curing"],
};

export const CHECK_RESULTS = ["Pass", "Fail", "N/A"] as const;
export type CheckResult = (typeof CHECK_RESULTS)[number];

/** Reference documents — on-demand links only, nothing bundled. */
export const REFERENCE_DOCS: { label: string; source: string; url: string }[] = [
  { label: "MoRTH Specifications for Road & Bridge Works (5th Rev.)", source: "MoRTH", url: "https://morth.nic.in" },
  { label: "PMGSY Quality Assurance Handbook", source: "NRIDA / PMGSY", url: "https://pmgsy.nic.in" },
  { label: "IS 2720 — Methods of Test for Soils", source: "BIS", url: "https://www.bis.gov.in" },
  { label: "IS 2386 — Methods of Test for Aggregates", source: "BIS", url: "https://www.bis.gov.in" },
  { label: "IS 13311 — NDT of Concrete (UPV / Rebound Hammer)", source: "BIS", url: "https://www.bis.gov.in" },
  { label: "IRC 81 — Benkelman Beam Deflection", source: "IRC", url: "https://www.irc.nic.in" },
];
