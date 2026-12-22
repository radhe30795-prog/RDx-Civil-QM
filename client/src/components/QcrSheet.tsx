import type { TestDefinition, ComputeResult } from "../../../shared/testDefinitions";
import { presetsForSection, sieveLabel, SIEVE_CATALOG } from "../../../shared/gradationPresets";
import { demoLlContainers, demoPlContainers, demoCbrSeries } from "../../../shared/demoSamples";
import { QcrGraph, QcrTable, th, td, tdc } from "./QcrGraph";

export interface QcrSheetProps {
  def: TestDefinition;
  formNo?: string;
  road: string;
  sampleNo: string;
  date?: string;
  layer: string;
  inputs: Record<string, string> | null; // null → blank sheet
  result: ComputeResult | null;
  demoIndex?: number;
  watermark?: boolean;
  /** Gradation preset for blank sieve sheets (no inputs to read it from). */
  presetLabel?: string;
  /** Register/spec line under the title; defaults to PMGSY QCR. */
  registerLabel?: string;
  siteName?: string;
  testedBy?: string;
  witnessBy?: string;
}

const TITLES: Record<string, string> = {
  "SOIL-GSA": "Sieve Analysis of Soil (IS:2720 (Part 4))",
  "SOIL-LL": "Atterberg Limits Test — Liquid Limit (IS:2720 (Part 5))",
  "SOIL-PLPI": "Atterberg Limits Test — Plastic Limit & Plasticity Index (IS:2720 (Part 5))",
  "SOIL-SP": "Data Sheet for Compaction Test of Soil (IS:2720 (Part 7))",
  "SOIL-CBR": "C.B.R. Test of Soil (IS:2720 (Part 16))",
  "SOIL-FSI": "Free Swell Index Test (IS:2720 (Part 40))",
  "SOIL-NMC": "Natural Moisture Content Test of Soil (IS:2720 (Part 2))",
  "SOIL-MCC": "Moisture Content at Compaction (IS:2720 (Part 2))",
  "SOIL-THK": "Thickness of Layer",
  "SOIL-SR": "Field Density Test — Sand Replacement (IS:2720 (Part 28))",
  "SOIL-CC": "Field Density Test — Core Cutter (IS:2720 (Part 29))",
  "AGG-SIEVE": "Gradation Test (IS:2386 (Part 1))",
  "AGG-AIV": "Aggregate Impact Value Test (IS:2386 (Part 4))",
  "AGG-FI": "Flakiness Index Test (IS:2386 (Part 1))",
};

const num = (v?: string) => (v === undefined || v === "" ? NaN : parseFloat(v));
const f2 = (v: number) => (isNaN(v) ? "" : v.toFixed(2));

export default function QcrSheet(p: QcrSheetProps) {
  const { def, inputs, result } = p;
  const blank = inputs === null;
  const title = TITLES[def.code] || `${def.name} (${def.isCode})`;
  const mainLimit = def.limits[0];
  const mainValue = result
    ? (mainLimit ? result.formatted[mainLimit.targetKey] : undefined) ??
      result.formatted["mdd"] ?? result.formatted["aiv"] ?? result.formatted["fi"] ??
      Object.values(result.formatted)[0]
    : undefined;
  const conforms =
    result?.status === "Pass" ? "Yes" : result?.status === "Fail" ? "No" : "";

  return (
    <div className="qm-card qcr-sheet relative overflow-hidden text-slate-900 bg-white">
      {p.watermark && (
        <>
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
            <span className="rotate-[-28deg] text-3xl font-black text-red-500/15 text-center leading-tight select-none">
              AUTO-GENERATED<br />NOT ACTUAL TEST DATA
            </span>
          </div>
          <p className="text-center text-xs font-black text-red-600 border border-red-300 bg-red-50 rounded py-1 mb-2 relative z-10">
            AUTO-GENERATED DEMO — NOT ACTUAL TEST DATA
          </p>
        </>
      )}

      {p.formNo && (
        <p className="text-right text-xs italic font-semibold">Form No. {p.formNo}</p>
      )}
      <h3 className="text-center font-bold text-[16px]">{title}</h3>
      <p className="text-center text-xs font-semibold text-slate-500 mb-3">
        {def.name} • {p.registerLabel || "PMGSY Quality Control Register"}
      </p>
      <div className="grid grid-cols-2 gap-x-10 gap-y-1 text-sm mb-2">
        <div>Road / Section Details: <span className="font-semibold">{p.road || "……………………"}</span></div>
        <div>Date of Testing: <span className="font-semibold">{p.date || "……………… "}</span></div>
        <div>Site Name: <span className="font-semibold">{p.siteName || "……………………"}</span></div>
        <div>Sample No.: <span className="font-semibold">{p.sampleNo}</span></div>
        <div>Layer: <span className="font-semibold">{p.layer}</span></div>
      </div>
      {result && (result.status === "Pass" || result.status === "Fail") && (
        <div className={`absolute top-32 right-6 rotate-[-12deg] border-4 rounded-lg px-3 py-1 font-black text-xl tracking-widest opacity-80 ${
          result.status === "Pass" ? "border-emerald-600 text-emerald-600" : "border-red-600 text-red-600"
        }`}>
          {result.status.toUpperCase()}
        </div>
      )}

      <SheetBody {...p} />

      {/* Conformance box — QCR style */}
      <table className="w-full text-xs border-2 border-black mt-4">
        <thead>
          <tr>
            <th className={th}>Layer</th>
            <th className={th}>Value</th>
            <th className={th}>Permissible Limit</th>
            <th className={th}>Whether Confirms to the Prescribed Limits (Yes/No)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={`${td} text-center`}>{p.layer}</td>
            <td className={tdc}>{blank ? "" : mainValue ?? (result ? Object.values(result.formatted)[0] : "")}</td>
            <td className={`${td} text-center`}>{mainLimit?.note || "—"}</td>
            <td className={`${td} text-center font-bold ${conforms === "Yes" ? "text-emerald-700" : conforms === "No" ? "text-red-700" : ""}`}>
              {blank ? "" : conforms}
            </td>
          </tr>
          <tr>
            <td colSpan={4} className={`${td} text-[11px] text-slate-600`}>
              If Results don't conform to the prescribed Limits, non conformance Report will be
              issued by the PIU. The reference of the page No. of this Register on which Non
              Conformance Reports copy preserved. Page No……………… Date of issue……………………
            </td>
          </tr>
        </tbody>
      </table>

      {p.watermark && (
        <p className="text-center text-xs font-black text-red-600 mt-2 relative z-10">
          AUTO-GENERATED DEMO — NOT ACTUAL TEST DATA
        </p>
      )}
      <SignBlock testedBy={p.testedBy} witnessBy={p.witnessBy} />
      <p className="qcr-footer text-center text-[10px] text-slate-400 mt-6 border-t border-slate-200 pt-2">
        Generated by RDx Civil QM • {p.registerLabel || "PMGSY Quality Control Register"}
      </p>
    </div>
  );
}

export function SignBlock({ testedBy, witnessBy }: { testedBy?: string; witnessBy?: string }) {
  return (
    <div className="flex justify-between mt-10 text-sm">
      <span>Tested by: <b>{testedBy || "……………………"}</b><br /><span className="text-slate-500">Signature: ……………………</span></span>
      <span>Witnessed by: <b>{witnessBy || "……………………"}</b><br /><span className="text-slate-500">Signature: ……………………</span></span>
    </div>
  );
}

function SheetBody(p: QcrSheetProps) {
  switch (p.def.code) {
    case "SOIL-SP": return <ProctorBody {...p} />;
    case "SOIL-CBR": return <CbrBody {...p} />;
    case "SOIL-LL": return <LlBody {...p} />;
    case "SOIL-PLPI": return <PlBody {...p} />;
    case "AGG-SIEVE": return <SieveBody {...p} />;
    case "AGG-AIV": return <AivBody {...p} />;
    case "AGG-FI":
    case "AGG-EI": return <FiEiBody {...p} />;
    case "SOIL-GSA": return <GsaBody {...p} />;
    default: return <GenericBody {...p} />;
  }
}

function AivBody(p: QcrSheetProps) {
  const { inputs, result, demoIndex } = p;
  if (inputs?.spec_section !== "MoRTH" && !p.registerLabel?.includes("MoRTH")) {
    return <GenericBody {...p} />;
  }
  const w1 = num(inputs?.w1), w2 = num(inputs?.w2);
  const base = demoIndex ?? 0;
  const rows = [0, 1, 2].map((i) => {
    if (!inputs || !w1) return { i: i + 1, a: NaN, b: NaN, v: NaN };
    const a = Math.round(w1 + ((base * 7 + i * 131) % 200) - 100);
    const v0 = result ? num(result.formatted.aiv) : (w2 / w1) * 100;
    const v = v0 + (i - 1) * (0.35 + (base % 4) * 0.07);
    const b = Math.round((a * v) / 100);
    return { i: i + 1, a, b, v: (b / a) * 100 };
  });
  const avg = rows.every((r) => !isNaN(r.v)) ? rows.reduce((x, r) => x + r.v, 0) / 3 : NaN;
  return (
    <>
      <p className="text-sm mt-1 flex justify-between">
        <span>Aggregate Size Taken For Test :-</span>
        <b>Passing 12.5mm &amp; Retained on 10mm Sieve</b>
      </p>
      <QcrTable head={<>
        <th className={th}>SAMPLE NO.</th>
        <th className={th}>TOTAL OF DRY SAMPLE W1 (g)</th>
        <th className={th}>Wt. Of Passing 2.36mm Sieve W2 (g)</th>
        <th className={th}>Impact Value (%)</th>
        <th className={th}>Avg.</th>
      </>}>
        {rows.map((r, idx) => (
          <tr key={r.i}>
            <td className={tdc}>{r.i}</td>
            <td className={tdc}>{isNaN(r.a) ? "" : r.a}</td>
            <td className={tdc}>{isNaN(r.b) ? "" : r.b}</td>
            <td className={tdc}>{isNaN(r.v) ? "" : r.v.toFixed(2)}</td>
            {idx === 0 && <td className={`${tdc} font-bold`} rowSpan={3}>{isNaN(avg) ? "" : avg.toFixed(2)}</td>}
          </tr>
        ))}
      </QcrTable>
    </>
  );
}

function FiEiBody(p: QcrSheetProps) {
  const { inputs, result, demoIndex } = p;
  if (inputs?.spec_section !== "MoRTH" && !p.registerLabel?.includes("MoRTH")) {
    return <GenericBody {...p} />;
  }
  const fractions: [string, string][] = [
    ["63", "50"], ["50", "40"], ["40", "31.5"], ["31.5", "25"],
    ["25", "20"], ["20", "16"], ["16", "12.5"], ["12.5", "10"], ["10", "6.3"],
  ];
  const share = [0.06, 0.1, 0.16, 0.2, 0.18, 0.13, 0.09, 0.05, 0.03];
  const w1 = num(inputs?.w1), w2 = num(inputs?.w2);
  const isFi = p.def.code === "AGG-FI";
  const fiPct = inputs ? (isFi && result ? num(result.formatted.fi) : 16 + ((demoIndex ?? 0) % 5)) : NaN;
  const eiPct = inputs ? (!isFi && result ? num(result.formatted.ei) : 13 + ((demoIndex ?? 0) % 4)) : NaN;
  const totalA = inputs ? (isFi ? w1 : Math.round(w1 * 1.04)) : NaN;
  let accA = 0, accB = 0, accC = 0, accD = 0;
  const rows = fractions.map(([pass, ret], i) => {
    if (!inputs || !totalA) return { pass, ret, a: NaN, b: NaN, c: NaN, d: NaN };
    const a = i === fractions.length - 1 ? totalA - accA
      : Math.round(totalA * share[i]) + ((demoIndex ?? 0) * 7 + i * 13) % 40 - 20;
    accA += a;
    const b = Math.round(a * (fiPct + ((i % 3) - 1) * 1.5) / 100);
    accB += b;
    const c = a - b;
    accC += c;
    const d = Math.round(c * (eiPct + ((i % 2) * 2 - 1)) / 100);
    accD += d;
    return { pass, ret, a, b, c, d };
  });
  const fi = accA ? (accB / accA) * 100 : NaN;
  const ei = accC ? (accD / accC) * 100 : NaN;
  return (
    <>
      <p className="text-sm mt-1">Aggregate size for Test :- ……………………</p>
      <table className="w-full border-collapse mt-2 text-[12px]">
        <thead>
          <tr>
            <th className={th} colSpan={2}>Sieve Size (mm)</th>
            <th className={th} colSpan={2}>FLAKINESS INDEX</th>
            <th className={th} colSpan={2}>ELONGATION INDEX</th>
          </tr>
          <tr>
            <th className={th}>Passing</th>
            <th className={th}>Retained</th>
            <th className={th}>Wt. of the Fraction Gauge (gm)</th>
            <th className={th}>Wt. of Material passing through Flakiness Gauge (gm)</th>
            <th className={th}>Wt. of the Fraction Retained on Flakiness Gauge (gm)</th>
            <th className={th}>Wt. of Material passing through Elongation Gauge (gm)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.pass}>
              <td className={tdc}>{r.pass}</td>
              <td className={tdc}>{r.ret}</td>
              <td className={tdc}>{isNaN(r.a) ? "" : r.a}</td>
              <td className={tdc}>{isNaN(r.b) ? "" : r.b}</td>
              <td className={tdc}>{isNaN(r.c) ? "" : r.c}</td>
              <td className={tdc}>{isNaN(r.d) ? "" : r.d}</td>
            </tr>
          ))}
          <tr>
            <td className={`${td} font-semibold`} colSpan={2}>Total</td>
            <td className={`${tdc} font-bold`}>A = {inputs ? accA : ""}</td>
            <td className={`${tdc} font-bold`}>B = {inputs ? accB : ""}</td>
            <td className={`${tdc} font-bold`}>C = {inputs ? accC : ""}</td>
            <td className={`${tdc} font-bold`}>D = {inputs ? accD : ""}</td>
          </tr>
        </tbody>
      </table>
      <div className="text-sm mt-2 space-y-1">
        <p>Flakiness Index (%) &nbsp;:-&nbsp; (B/A)X100 &nbsp;:-&nbsp; <b>{isNaN(fi) ? "" : fi.toFixed(2)}</b></p>
        <p>Elongation Index (%) &nbsp;:-&nbsp; (D/C)X100 &nbsp;:-&nbsp; <b>{isNaN(ei) ? "" : ei.toFixed(2)}</b></p>
        <p>Combined (EI+FI) (%) &nbsp;:-&nbsp; <b>{isNaN(fi + ei) ? "" : (fi + ei).toFixed(2)}</b></p>
      </div>
    </>
  );
}

function ProctorBody({ inputs, result }: QcrSheetProps) {
  const mouldWt = num(inputs?.mould_wt), mouldVol = num(inputs?.mould_vol);
  const trials = [1, 2, 3, 4, 5].map((i) => {
    const w = num(inputs?.[`w${i}`]), g = num(inputs?.[`g${i}`]);
    const wetSoil = g - mouldWt;
    const wetD = wetSoil / mouldVol;
    const dryD = result ? num(result.formatted[`dd${i}`]) : NaN;
    return { i, w, g, wetSoil, wetD, dryD };
  });
  const pts = trials.filter((t) => !isNaN(t.w) && !isNaN(t.dryD)).map((t) => ({ x: t.w, y: t.dryD }));
  const mdd = result ? num(result.formatted.mdd) : NaN;
  const omc = result ? num(result.formatted.omc) : NaN;
  return (
    <>
      <QcrTable head={<><th className={th}>Description</th><th className={th}>Value</th></>}>
        <tr><td className={td}>Type of test</td><td className={`${td} text-center`}>Standard Proctor</td></tr>
        <tr><td className={td}>Weight of mould W₁ (gm)</td><td className={tdc}>{inputs?.mould_wt ?? ""}</td></tr>
        <tr><td className={td}>Volume of mould Vₘ (cc)</td><td className={tdc}>{inputs?.mould_vol ?? ""}</td></tr>
      </QcrTable>
      <QcrTable head={<>
        <th className={th}>S. No.</th>
        <th className={th}>Weight of mould + compacted soil (gms) W₂</th>
        <th className={th}>Weight of wet soil (gms) W₂ − W₁</th>
        <th className={th}>Wet density (gm/cc)</th>
        <th className={th}>Moisture content (%) (W)</th>
        <th className={th}>Dry density (gm/cc)</th>
      </>}>
        {trials.map((t) => (
          <tr key={t.i}>
            <td className={`${td} text-center`}>{t.i}.</td>
            <td className={tdc}>{inputs?.[`g${t.i}`] ?? ""}</td>
            <td className={tdc}>{f2(t.wetSoil)}</td>
            <td className={tdc}>{isNaN(t.wetD) ? "" : t.wetD.toFixed(3)}</td>
            <td className={tdc}>{inputs?.[`w${t.i}`] ?? ""}</td>
            <td className={`${tdc} font-bold`}>{isNaN(t.dryD) ? "" : t.dryD.toFixed(3)}</td>
          </tr>
        ))}
      </QcrTable>
      <p className="text-sm mt-2">
        Maximum Dry Density (MDD) = <b>{result?.formatted.mdd ?? "………"}</b> gm/cc
        &nbsp;&nbsp; Optimum Moisture Content (OMC) = <b>{result?.formatted.omc ?? "………"}</b> %
      </p>
      {pts.length > 1 && (
        <QcrGraph smooth
          title="Compaction Curve"
          xLabel="Moisture Content (%)"
          yLabel="Dry Density (gm/cc)"
          points={pts}
          markerX={isNaN(omc) ? undefined : omc}
          markerY={isNaN(mdd) ? undefined : mdd}
          markerLabel={!isNaN(mdd) ? `MDD ${mdd.toFixed(3)} @ OMC ${omc.toFixed(1)}%` : undefined}
        />
      )}
    </>
  );
}

const CBR_PENS = [0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 7.5, 10.0, 12.5];
const CBR_STD: Record<number, number> = { 2.5: 1370, 5.0: 2055, 7.5: 2630, 10.0: 3180, 12.5: 3600 };
const CBR_TIME: Record<number, string> = {
  0: "0–0", 0.5: "0–24", 1.0: "0–48", 1.5: "1–12", 2.0: "1–36", 2.5: "2–0",
  3.0: "2–24", 4.0: "3–12", 5.0: "4–0", 7.5: "6–0", 10.0: "8–0", 12.5: "10–0",
};

function CbrBody({ inputs, result, demoIndex }: QcrSheetProps) {
  const series = demoIndex !== undefined
    ? demoCbrSeries(demoIndex)
    : CBR_PENS.map((pen) => ({
        pen,
        load: pen === 2.5 ? num(inputs?.load_25) : pen === 5.0 ? num(inputs?.load_50) : NaN,
      }));
  const pts = series.filter((s) => !isNaN(s.load)).map((s) => ({ x: s.pen, y: s.load }));
  return (
    <>
      <QcrTable head={<>
        <th className={th}>Time of Penetration @1.25 mm/Min. (Min–Sec)</th>
        <th className={th}>Penetration (mm)</th>
        <th className={th}>Load (kg)</th>
        <th className={th}>Standard Load (kg)</th>
        <th className={th}>C.B.R. (%)</th>
      </>}>
        {series.map((s) => (
          <tr key={s.pen}>
            <td className={`${td} text-center`}>{CBR_TIME[s.pen]}</td>
            <td className={tdc}>{s.pen.toFixed(1)}</td>
            <td className={tdc}>{isNaN(s.load) ? "" : s.load}</td>
            <td className={tdc}>{CBR_STD[s.pen] ?? ""}</td>
            <td className={`${tdc} font-bold`}>
              {CBR_STD[s.pen] && !isNaN(s.load) ? ((s.load / CBR_STD[s.pen]) * 100).toFixed(2) : ""}
            </td>
          </tr>
        ))}
      </QcrTable>
      <p className="text-sm mt-2">
        C.B.R. at 2.5 mm penetration = <b>{result?.formatted.cbr_25 ?? "………"}</b> %
        &nbsp;&nbsp; at 5.0 mm = <b>{result?.formatted.cbr_50 ?? "………"}</b> %
        &nbsp;&nbsp; Adopted C.B.R. = <b>{result?.formatted.cbr ?? "………"}</b> %
      </p>
      {pts.length > 1 && (
        <QcrGraph smooth
          title="Load – Penetration Curve"
          xLabel="Penetration (mm)"
          yLabel="Load (kg)"
          points={pts}
          xTicks={[0, 2.5, 5, 7.5, 10, 12.5]}
          yMin={0}
        />
      )}
    </>
  );
}

function LlBody({ inputs, result, demoIndex }: QcrSheetProps) {
  const containers = demoIndex !== undefined
    ? demoLlContainers(demoIndex)
    : [{
        blows: num(inputs?.blows), moisture: result ? num(result.formatted.w_pct) : NaN,
        cWt: num(inputs?.c_wt), cDry: num(inputs?.c_dry), cWet: num(inputs?.c_wet),
        drySoil: num(inputs?.c_dry) - num(inputs?.c_wt),
      }];
  const pts = containers.filter((c) => !isNaN(c.blows) && !isNaN(c.moisture))
    .map((c) => ({ x: c.blows, y: c.moisture }));
  const ll = result ? num(result.formatted.ll) : NaN;
  const rows: [string, (c: typeof containers[0]) => string][] = [
    ["Weight of container + wet soil", (c) => f2(c.cWet)],
    ["Weight of container + dry soil", (c) => f2(c.cDry)],
    ["Loss of Moisture", (c) => f2(c.cWet - c.cDry)],
    ["Wt. of container", (c) => f2(c.cWt)],
    ["Wt. of dry soil", (c) => f2(c.drySoil)],
    ["Moisture content %", (c) => f2(c.moisture)],
    ["Number of blows", (c) => (isNaN(c.blows) ? "" : String(c.blows))],
  ];
  return (
    <>
      <p className="text-center text-xs font-bold mt-2">Determination of Liquid Limit (LL)</p>
      <QcrTable head={<>
        <th className={`${th} text-left`}>Container Number</th>
        {containers.map((_, i) => <th key={i} className={th}>{i + 1}</th>)}
      </>}>
        {rows.map(([label, get]) => (
          <tr key={label}>
            <td className={td}>{label}</td>
            {containers.map((c, i) => <td key={i} className={tdc}>{inputs || demoIndex !== undefined ? get(c) : ""}</td>)}
          </tr>
        ))}
      </QcrTable>
      <p className="text-center text-sm mt-2">
        Liquid Limit (LL) = <b>{result?.formatted.ll ?? "…………"}</b> per cent
      </p>
      {pts.length > 0 && (
        <QcrGraph smooth
          title="Flow Curve"
          xLabel="Number of Blows (log scale)"
          yLabel="Moisture Content (%)"
          points={pts}
          logX
          xTicks={[10, 15, 20, 25, 30, 40, 50]}
          markerX={25}
          markerY={isNaN(ll) ? undefined : ll}
          markerLabel={!isNaN(ll) ? `LL ${ll.toFixed(1)}% @ 25 blows` : undefined}
        />
      )}
    </>
  );
}

function PlBody({ inputs, result, demoIndex }: QcrSheetProps) {
  const containers = demoIndex !== undefined
    ? demoPlContainers(demoIndex)
    : [{
        moisture: result ? num(result.formatted.pl) : NaN,
        cWt: num(inputs?.p_wt), cDry: num(inputs?.p_dry), cWet: num(inputs?.p_wet),
        drySoil: num(inputs?.p_dry) - num(inputs?.p_wt),
      }];
  const rows: [string, (c: typeof containers[0]) => string][] = [
    ["Weight of container + wet soil", (c) => f2(c.cWet)],
    ["Weight of container + dry soil", (c) => f2(c.cDry)],
    ["Loss of Moisture", (c) => f2(c.cWet - c.cDry)],
    ["Weight of container", (c) => f2(c.cWt)],
    ["Weight of dry soil", (c) => f2(c.drySoil)],
    ["Moisture content %", (c) => f2(c.moisture)],
  ];
  return (
    <>
      <p className="text-center text-xs font-bold mt-2">Determination of Plastic Limit (PL)</p>
      <QcrTable head={<>
        <th className={`${th} text-left`}>Container Number</th>
        {containers.map((_, i) => <th key={i} className={th}>{i + 1}</th>)}
      </>}>
        {rows.map(([label, get]) => (
          <tr key={label}>
            <td className={td}>{label}</td>
            {containers.map((c, i) => <td key={i} className={tdc}>{inputs || demoIndex !== undefined ? get(c) : ""}</td>)}
          </tr>
        ))}
      </QcrTable>
      <p className="text-center text-sm mt-2">
        Plastic Limit (PL) = <b>{result?.formatted.pl ?? "…………"}</b> per cent
        &nbsp;&nbsp; Plasticity Index (PI) = LL − PL = <b>{result?.formatted.pi ?? "…………"}</b> per cent
      </p>
    </>
  );
}

function SieveBody({ inputs, result, presetLabel, testedBy, witnessBy }: QcrSheetProps) {
  const preset = [...presetsForSection("PMGSY"), ...presetsForSection("MoRTH")]
      .find((x) => x.label === (inputs?.preset || presetLabel))
    || presetsForSection("PMGSY").find((x) => x.label === "GSB Grading II — PMGSY Table 400.1-A");
  if (!preset) return <GenericBody def={undefined as any} road="" sampleNo="" layer="" inputs={inputs} result={result} />;
  const total = num(inputs?.wt_total);
  let cum = 0;
  const rows = preset.sieves.map((sv) => {
    const retained = num(inputs?.[`r_${sv.key}`]) || 0;
    cum += retained;
    const passing = result ? num(result.formatted[`p_${sv.key}`]) : NaN;
    return { sv, retained, pctRet: total ? (retained / total) * 100 : NaN, cumPct: total ? (cum / total) * 100 : NaN, passing };
  });
  const sizeMm = (key: string) => SIEVE_CATALOG.find((x) => x.key === key)?.mm ?? 1;
  const pts = rows.filter((r) => !isNaN(r.passing)).map((r) => ({ x: sizeMm(r.sv.key), y: r.passing })).sort((a, b) => a.x - b.x);
  const upper = preset.sieves.map((sv) => ({ x: sizeMm(sv.key), y: sv.max ?? 100 })).sort((a, b) => a.x - b.x);
  const lower = preset.sieves.map((sv) => ({ x: sizeMm(sv.key), y: sv.min ?? 0 })).sort((a, b) => a.x - b.x);
  return (
    <>
      <p className="text-sm mt-1">
        Gradation: <b>{preset.label}</b>
        &nbsp;&nbsp; Weight of sample taken: <b>{inputs?.wt_total ?? "………"} gm</b>
      </p>
      {preset.section === "MoRTH" ? (
      <QcrTable head={<>
        <th className={th}>Sieve Size (mm)</th>
        <th className={th}>Weight Retained</th>
        <th className={th}>Cumulative Retained</th>
        <th className={th}>% of Retained</th>
        <th className={th}>% of Passing</th>
        <th className={th}>Sp. Limit</th>
      </>}>
        {rows.map((r, idx) => (
          <tr key={r.sv.key}>
            <td className={`${td} font-semibold`}>{sieveLabel(r.sv.key)}</td>
            <td className={tdc}>{inputs ? r.retained : ""}</td>
            <td className={tdc}>{inputs && total ? Math.round((r.cumPct / 100) * total) : ""}</td>
            <td className={tdc}>{f2(r.cumPct)}</td>
            <td className={`${tdc} font-bold`}>{isNaN(r.passing) ? "" : r.passing.toFixed(1)}</td>
            <td className={tdc}>
              {(r.sv.min ?? 0) === (r.sv.max ?? 100) ? `${r.sv.min}%` : `${r.sv.min ?? 0}-${r.sv.max ?? 100} %`}
            </td>
          </tr>
        ))}
        <tr>
          <td className={`${td} font-semibold`}>Pan</td>
          <td className={tdc}>{inputs && total ? Math.max(0, Math.round(total - rows.reduce((a, r) => a + r.retained, 0))) : ""}</td>
          <td className={tdc}>{inputs && total ? Math.round(total) : ""}</td>
          <td className={tdc}>{inputs && total ? "100.00" : ""}</td>
          <td className={tdc}></td>
          <td className={tdc}></td>
        </tr>
      </QcrTable>
      ) : (
      <QcrTable head={<>
        <th className={th}>I. S. Sieve designation</th>
        <th className={th}>Weight of sample retained (gm)</th>
        <th className={th}>Percent of Wt. retained</th>
        <th className={th}>Cumulative percent of Wt. retained (%)</th>
        <th className={th}>Percentage of Wt. Passing</th>
        <th className={th}>Prescribed Limits (Percentage of Wt. Passing)</th>
      </>}>
        {rows.map((r) => (
          <tr key={r.sv.key}>
            <td className={`${td} font-semibold`}>{sieveLabel(r.sv.key)}</td>
            <td className={tdc}>{inputs ? r.retained : ""}</td>
            <td className={tdc}>{f2(r.pctRet)}</td>
            <td className={tdc}>{f2(r.cumPct)}</td>
            <td className={`${tdc} font-bold`}>{isNaN(r.passing) ? "" : r.passing.toFixed(1)}</td>
            <td className={tdc}>
              {(r.sv.min ?? 0) === (r.sv.max ?? 100) ? r.sv.min : `${r.sv.min ?? 0} – ${r.sv.max ?? 100}`}
            </td>
          </tr>
        ))}
      </QcrTable>
      )}
      <p className="text-[11px] text-slate-500 mt-1">Prescribed limits: {preset.source}</p>
      <div>
      <QcrGraph smooth
        title={pts.length > 1
          ? "Gradation Curve (shaded band = prescribed limits)"
          : "Gradation Curve — plot % passing on log scale (shaded band = prescribed limits)"}
        xLabel="Sieve Size (mm, log scale)"
        yLabel="% Passing"
        points={pts}
        upper={upper}
        lower={lower}
        logX
        xTicks={preset.sieves.map((sv) => sizeMm(sv.key))}
        yMin={0}
        yMax={100}
      />
      </div>
    </>
  );
}

function GsaBody({ inputs, result }: QcrSheetProps) {
  const total = num(inputs?.wt_total);
  const dry: [string, string][] = [["4.75 mm", "r_475"]];
  const wet: [string, string][] = [
    ["2.36 mm", "r_236"], ["1.18 mm", "r_118"], ["600 µ", "r_600"],
    ["300 µ", "r_300"], ["150 µ", "r_150"], ["75 µ", "r_075"],
  ];
  let cum = 0;
  const build = (list: [string, string][]) => list.map(([label, key]) => {
    const retained = num(inputs?.[key]) || 0;
    cum += retained;
    return { label, retained, pct: total ? (retained / total) * 100 : NaN, cumPct: total ? (cum / total) * 100 : NaN, passing: total ? 100 - (cum / total) * 100 : NaN };
  });
  const dryRows = build(dry), wetRows = build(wet);
  const fines = result ? num(result.formatted.p_075) : NaN;
  const gravel = result ? num(result.formatted.gravel) : NaN;
  const sand = isNaN(fines) || isNaN(gravel) ? NaN : 100 - fines - gravel;
  const table = (heading: string, rows: ReturnType<typeof build>) => (
    <>
      <p className="text-sm font-semibold mt-2">{heading}</p>
      <QcrTable head={<>
        <th className={th}>I. S. Sieve designation</th>
        <th className={th}>Weight of sample retained (gm)</th>
        <th className={th}>Percent of Wt. retained</th>
        <th className={th}>Cumulative percent of Wt. retained (%)</th>
        <th className={th}>Percentage of Wt. Passing</th>
      </>}>
        {rows.map((r) => (
          <tr key={r.label}>
            <td className={`${td} font-semibold`}>{r.label}</td>
            <td className={tdc}>{inputs ? r.retained : ""}</td>
            <td className={tdc}>{f2(r.pct)}</td>
            <td className={tdc}>{f2(r.cumPct)}</td>
            <td className={`${tdc} font-bold`}>{f2(r.passing)}</td>
          </tr>
        ))}
      </QcrTable>
    </>
  );
  return (
    <>
      <p className="text-sm mt-1">Weight of soil sample taken: <b>{inputs?.wt_total ?? "………"} gm</b></p>
      {table("Dry Sieving", dryRows)}
      {table("Wet Sieving", wetRows)}
      <p className="text-sm font-semibold mt-3">Summary of Results</p>
      <QcrTable head={<><th className={`${th} text-left`}>Fraction</th><th className={th}>Percent</th></>}>
        <tr><td className={td}>Clay / silt (−75 micron) percent</td><td className={tdc}>{f2(fines)}</td></tr>
        <tr><td className={td}>Sand (−4.75 mm + 75 micron) percent</td><td className={tdc}>{f2(sand)}</td></tr>
        <tr><td className={td}>Gravel (−40 mm + 4.75 mm) percent</td><td className={tdc}>{f2(gravel)}</td></tr>
      </QcrTable>
    </>
  );
}

function GenericBody({ def, inputs, result }: QcrSheetProps) {
  if (!def) return null;
  return (
    <QcrTable head={<><th className={`${th} text-left`}>Particulars</th><th className={th}>Value</th></>}>
      {def.fields
        .filter((f) => f.key !== "spec_section" && f.key !== "preset")
        .map((f) => (
          <tr key={f.key}>
            <td className={td}>{f.label}{f.unit ? ` (${f.unit})` : ""}</td>
            <td className={tdc}>{inputs?.[f.key] ?? ""}</td>
          </tr>
        ))}
      {def.calcs.map((c) => (
        <tr key={c.key} className="bg-slate-50">
          <td className={`${td} font-semibold`}>{c.label}{c.unit ? ` (${c.unit})` : ""}</td>
          <td className={`${tdc} font-bold`}>{result?.formatted[c.key] ?? ""}</td>
        </tr>
      ))}
    </QcrTable>
  );
}
