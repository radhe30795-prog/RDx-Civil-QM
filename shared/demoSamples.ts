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
  "BIT-PRIME": { binder: "MC-30", area: 0.5, wt: 0.375 },
  "BIT-TACK": { surface: "Primed granular base", area: 0.5, wt: 0.125 },
  "MIX-CORE": { w_air: 1180, w_water: 695, gmm_lab: 2.45 },
  "MIX-BINDER": { jmf_bc: 4.5, w_mix: 1200, w_agg: 1142, f_before: 12.5, f_after: 16.5 },
  "CONC-CUBE": { grade: "M25", age: "28 days", load1: 620, load2: 605, load3: 635 },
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
      const fixed = ["c_wt", "p_wt", "mould_vol", "mould_wt", "cutter_vol", "cutter_wt", "design", "sand_cone", "sand_bd", "mdd_in", "omc", "wt_total", "blows", "moist", "area", "jmf_bc", "gmm_lab", "d1", "d2", "d3", "d4", "d5"];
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
  return demoSieveInputsForPreset(preset, index);
}

export function demoSieveInputsForPreset(
  preset: GradationPreset, index: number
): Record<string, string> {
  const total0 = 5000; void total0;
  const total = 5000;
  const out: Record<string, string> = {
    spec_section: preset.section === "MoRTH" ? "MoRTH" : "PMGSY",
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
      Math.max(sv.min ?? 0, Math.min(sv.max ?? 100, mid + ((((index * 7 + i * 3) % 9) - 4) / 4) * span * 0.32))
    );
    const retained = Math.max(0, ((prevPassing - passing) / 100) * total);
    out[`r_${sv.key}`] = String(Math.round(retained));
    prevPassing = passing;
  });
  return out;
}

/** Demo LL determination: 4 containers, moisture falls as blows rise (flow curve). */
export function demoLlContainers(index: number) {
  // Match the LL that demoInputs/computeTest reports for this sheet.
  const inp = demoInputs("SOIL-LL", index)!;
  const w = ((parseFloat(inp.c_wet) - parseFloat(inp.c_dry)) /
    (parseFloat(inp.c_dry) - parseFloat(inp.c_wt))) * 100;
  const ll = w * Math.pow(parseFloat(inp.blows) / 25, 0.121);
  return [15, 20, 28, 35].map((blows, i) => {
    const moisture = ll * Math.pow(25 / blows, 0.121);
    const cWt = 18 + i * 2, drySoil = 28 + i * 3;
    const cDry = cWt + drySoil;
    const cWet = cDry + (drySoil * moisture) / 100;
    return { blows, moisture, cWt, cDry: round2(cDry), cWet: round2(cWet), drySoil };
  });
}

/** Demo PL determination: 3 containers. */
export function demoPlContainers(index: number) {
  const pl = 22 + ((index % 3) - 1) * 0.6;
  return [0, 1, 2].map((i) => {
    const moisture = pl + (i - 1) * 0.4;
    const cWt = 14 + i * 2, drySoil = 18 + i * 2;
    const cDry = cWt + drySoil;
    const cWet = cDry + (drySoil * moisture) / 100;
    return { moisture, cWt, cDry: round2(cDry), cWet: round2(cWet), drySoil };
  });
}

/** Demo CBR load–penetration series (kg) through the 2.5/5.0 mm loads. */
export function demoCbrSeries(index: number) {
  const inp = demoInputs("SOIL-CBR", index)!;
  const l25 = parseFloat(inp.load_25), l50 = parseFloat(inp.load_50);
  const shape: [number, number][] = [
    [0, 0], [0.5, 0.34], [1.0, 0.55], [1.5, 0.72], [2.0, 0.87], [2.5, 1],
    [3.0, 1.08], [4.0, 1.24], [5.0, l50 / l25], [7.5, (l50 / l25) * 1.22],
    [10.0, (l50 / l25) * 1.38], [12.5, (l50 / l25) * 1.5],
  ];
  return shape.map(([pen, f]) => ({ pen, load: Math.round(l25 * f) }));
}

function round2(v: number) { return Math.round(v * 100) / 100; }
