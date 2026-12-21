import { presetsForSection, SIEVE_CATALOG, type GradationPreset } from "./gradationPresets";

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
  "SOIL-CBR": { load_25: 180, load_50: 260 },
  "SOIL-FSI": { v_water: 18, v_kero: 15 },
  "SOIL-NMC": { c_wt: 20, c_dry: 120, c_wet: 132 },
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

/**
 * Fixed lab reference for demo compaction sheets.
 *
 * On a real road MDD/OMC come from the approved Proctor test for that
 * material and stay fixed — every field-density sheet is judged against
 * the same pair. The demo therefore takes ONE reference pair (entered by
 * the user from their approved Proctor result) and back-calculates the
 * sample readings around it, instead of each sheet carrying its own
 * unrelated MDD/OMC/moisture. The defaults are only a sample pair until
 * the user enters their road's approved values.
 */
export interface DemoCompactionRef {
  /** Lab MDD from approved Proctor, g/cc. */
  mdd: number;
  /** Lab OMC from approved Proctor, %. */
  omc: number;
}

export const DEFAULT_DEMO_COMPACTION_REF: DemoCompactionRef = { mdd: 1.84, omc: 12 };

export function validDemoCompactionRef(ref?: Partial<DemoCompactionRef> | null): DemoCompactionRef {
  const mdd = Number(ref?.mdd);
  const omc = Number(ref?.omc);
  return {
    mdd: mdd >= 1.2 && mdd <= 2.6 ? mdd : DEFAULT_DEMO_COMPACTION_REF.mdd,
    omc: omc >= 2 && omc <= 30 ? omc : DEFAULT_DEMO_COMPACTION_REF.omc,
  };
}

/** Per-sheet offsets so demo sheets differ, while MDD/OMC stay fixed. */
const MOISTURE_OFFSETS = [-0.6, -0.3, 0, 0.3, 0.6];
const COMPACTION_TARGETS = [98.2, 98.8, 99.1, 98.5, 98.9];

function demoCompactionInputs(
  code: string, index: number, ref: DemoCompactionRef
): Record<string, string> | null {
  const slot = ((index % 5) + 5) % 5;
  // Corrected field moisture (W8) near OMC; the sheet input is the
  // moisture-meter reading W7, so convert back: W7 = W8/(100+W8)*100.
  const correctedMoisture = Math.max(0.5, ref.omc + MOISTURE_OFFSETS[slot]);
  const meterReading = (correctedMoisture / (100 + correctedMoisture)) * 100;
  const fieldDryDensity = (ref.mdd * COMPACTION_TARGETS[slot]) / 100;
  const fieldWetDensity = fieldDryDensity * (1 + correctedMoisture / 100);

  if (code === "SOIL-SP" || code === "SOIL-MP") {
    // 5-point curve peaking exactly at the fixed MDD @ OMC.
    const mouldVol = 1000, mouldWt = 4200;
    const offsets = [-4, -2, 0, 2, 4];
    const factors = [0.93, 0.985, 1, 0.99, 0.94];
    const out: Record<string, string> = {
      mould_vol: String(mouldVol), mould_wt: String(mouldWt),
    };
    offsets.forEach((off, i) => {
      const w = Math.max(1, Math.round((ref.omc + off) * 10) / 10);
      const dryDensity = ref.mdd * factors[i];
      out[`w${i + 1}`] = String(w);
      out[`g${i + 1}`] = String(Math.round(mouldWt + mouldVol * dryDensity * (1 + w / 100)));
    });
    return out;
  }
  if (code === "SOIL-SR") {
    const sandBefore = 8000, sandAfter = 3500, sandCone = 1500, sandBd = 1.45;
    const holeVol = (sandBefore - sandAfter - sandCone) / sandBd;
    return {
      mdd_in: String(ref.mdd),
      sand_before: String(sandBefore), sand_after: String(sandAfter),
      sand_cone: String(sandCone), sand_bd: String(sandBd),
      soil_wet: String(Math.round(fieldWetDensity * holeVol)),
      moist_basis: "Moisture meter reading (W7)",
      moist: String(Math.round(meterReading * 100) / 100),
    };
  }
  if (code === "SOIL-CC") {
    const cutterVol = 1000, cutterWt = 1800;
    return {
      mdd_in: String(ref.mdd),
      cutter_vol: String(cutterVol), cutter_wt: String(cutterWt),
      cutter_soil: String(Math.round(cutterWt + fieldWetDensity * cutterVol)),
      moist_basis: "Moisture meter reading (W7)",
      moist: String(Math.round(meterReading * 100) / 100),
    };
  }
  if (code === "SOIL-MCC") {
    return {
      omc: String(ref.omc),
      mc_field: String(Math.round(correctedMoisture * 100) / 100),
    };
  }
  return null;
}

export function demoInputs(
  code: string, index: number, compactionRef?: Partial<DemoCompactionRef> | null
): Record<string, string> | null {
  if (code === "AGG-SIEVE") return demoSieveInputs(index);
  const compaction = demoCompactionInputs(code, index, validDemoCompactionRef(compactionRef));
  if (compaction) return compaction;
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

/** Retained weights giving mid-envelope % passing, realistic sample wt. */
export function demoSieveInputs(index: number): Record<string, string> | null {
  const preset = demoSievePreset();
  if (!preset) return null;
  return demoSieveInputsForPreset(preset, index);
}

export function demoSieveInputsForPreset(
  preset: GradationPreset, index: number
): Record<string, string> {
  // Realistic sample weight by top sieve size: coarse GSB/WMM layers
  // are tested on 30-80 kg samples, fine mixes on smaller samples.
  const topMm = Math.max(...preset.sieves.map((sv) => {
    const c = SIEVE_CATALOG.find((x) => x.key === sv.key);
    return c ? c.mm : 0;
  }));
  const baseKg = topMm >= 75 ? 60 : topMm >= 53 ? 50 : topMm >= 37.5 ? 40
    : topMm >= 26.5 ? 30 : topMm >= 19 ? 15 : topMm >= 13.2 ? 10 : 5;
  let total = Math.round((baseKg + ((index * 3) % 5) - 2) * 1000) + ((index * 137) % 900) - 437;
  if (total % 10 === 0 || total % 10 === 5) total += 3;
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
    // Natural weighing: last digit varies, never a round 0 or 5.
    let r = Math.round(retained);
    if (r > 0) {
      r += ((index * 7 + i * 3) % 9) - 4;
      if (r % 10 === 0 || r % 10 === 5) r += 1;
      if (r < 0) r = Math.round(retained) + 1;
    }
    out[`r_${sv.key}`] = String(r);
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
