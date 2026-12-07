import { presetsForSection, type GradationPreset } from "./gradationPresets";

/**
 * DEMO sample readings for QCR sheet preview / training.
 * These are illustrative values chosen inside the configured limits.
 * They are NOT test data: demo sheets are watermarked, never saved to
 * the test register, and actual PASS/FAIL always comes from verified
 * readings entered by the user.
 */
const BASE: Record<string, Record<string, number | string>> = {
  "SOIL-GSA": { wt_total: 1000, r_475: 80, r_236: 120, r_118: 150, r_600: 180, r_300: 190, r_150: 140, r_075: 90 },
  "SOIL-LL": { blows: 25, c_wt: 20, c_dry: 50, c_wet: 62 },
  "SOIL-PLPI": { ll_in: 40, p_wt: 15, p_dry: 35, p_wet: 39.4 },
  "SOIL-SP": {
    mould_vol: 1000, mould_wt: 4200,
    w1: 8, g1: 5900, w2: 10, g2: 6100, w3: 12, g3: 6250, w4: 14, g4: 6300, w5: 16, g5: 6280,
  },
  "SOIL-SR": { mdd_in: 1.84, sand_before: 8000, sand_after: 3500, sand_cone: 1500, sand_bd: 1.45, soil_wet: 4020, moist: 8 },
  "SOIL-CC": { mdd_in: 1.84, cutter_vol: 1000, cutter_soil: 3830, cutter_wt: 1800, moist: 8 },
  "SOIL-CBR": { load_25: 180, load_50: 260 },
  "SOIL-FSI": { v_water: 18, v_kero: 15 },
  "SOIL-NMC": { c_wt: 20, c_dry: 120, c_wet: 132 },
  "SOIL-MCC": { mc_field: 12.5, omc: 12 },
  "SOIL-THK": { layer: "GSB", design: 200, d1: 208, d2: 202, d3: 206, d4: 204, d5: 207 },
  "AGG-AIV": { w1: 3000, w2: 650 },
  "AGG-FI": { w1: 5000, w2: 850 },
  "AGG-EI": { w1: 5000, w2: 700 },
  "AGG-WA": { w1: 2000, w2: 2030 },
};

/** Small deterministic variation per sheet so demo sheets are not identical. */
function jitter(index: number): number {
  return 1 + (((index * 7) % 5) - 2) * 0.008;
}

export function demoInputs(code: string, index: number): Record<string, string> | null {
  if (code === "AGG-SIEVE") return demoSieveInputs(index);
  const base = BASE[code];
  if (!base) return null;
  const j = jitter(index);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(base)) {
    if (typeof v === "number") {
      // Keep reference values (container/mould/cutter weights, design) fixed;
      // jitter only measured readings.
      const fixed = ["c_wt", "p_wt", "mould_vol", "mould_wt", "cutter_vol", "cutter_wt", "design", "sand_cone", "sand_bd", "mdd_in", "omc", "wt_total", "blows", "moist", "d1", "d2", "d3", "d4", "d5"];
      out[k] = String(fixed.includes(k) ? v : Math.round(v * j * 100) / 100);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function demoSievePreset(): GradationPreset | undefined {
  return presetsForSection("PMGSY").find(
    (p) => p.label === "GSB Grading II — PMGSY Table 400.1-A"
  );
}

/** Retained weights (5000 g sample) giving mid-envelope % passing. */
export function demoSieveInputs(index: number): Record<string, string> | null {
  const preset = demoSievePreset();
  if (!preset) return null;
  const total = 5000;
  const out: Record<string, string> = {
    spec_section: "PMGSY",
    preset: preset.label,
    wt_total: String(total),
  };
  let prevPassing = 100;
  preset.sieves.forEach((sv, i) => {
    const mid = ((sv.min ?? 0) + (sv.max ?? 100)) / 2;
    // Nudge within envelope per sheet, staying inside limits.
    const span = (sv.max ?? 100) - (sv.min ?? 0);
    const passing = Math.min(
      prevPassing,
      Math.max(sv.min ?? 0, Math.min(sv.max ?? 100, mid + (((index + i) % 3) - 1) * span * 0.15))
    );
    const retained = Math.max(0, ((prevPassing - passing) / 100) * total);
    out[`r_${sv.key}`] = String(Math.round(retained));
    prevPassing = passing;
  });
  return out;
}
