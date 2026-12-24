import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Printer, FileStack, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { trpc } from "../lib/trpc";
import { getPlannerRows, getTestDef, computeTest, type PlannerRow } from "../../../shared/testDefinitions";
import {
  demoInputs, demoSieveInputsForPreset, validDemoCompactionRef,
  DEFAULT_DEMO_COMPACTION_REF,
} from "../../../shared/demoSamples";
import { presetsForSection } from "../../../shared/gradationPresets";
import QcrSheet from "../components/QcrSheet";
import { downloadSheetsPdf } from "../lib/downloadPdf";

interface Sheet {
  row: PlannerRow;
  workItem: string;
  sampleNo: string;
  index: number;
  formNo?: string;
}

/**
 * QCR form for a work item: Earthwork → EW-*, GSB → SB-*.
 * WMM follows MoRTH (GSB-like layout, per user 2026-12-07) and has no
 * PMGSY QCR form number, so its sheets carry no Form No. and are
 * numbered WMM-<test code>/NN instead of borrowing SB/GB numbers.
 */
/**
 * Layer name printed on the sheet — the layer actually being tested
 * (user rule 2026-12-07), taken from the work item the quantity was
 * entered under, never inferred from the form number: an MSS/PMC/Seal
 * Coat gradation sheet must not print "GSB" just because the sieve
 * test also has an SB-1 form, and a GSB flakiness sheet (GB-3 form)
 * must still print "GSB".
 */
function layerFor(workItem: string): string {
  return workItem === "BT" ? "Bituminous" : workItem;
}

/**
 * QCR form for the work item: Earthwork → EW-*, GSB → SB-* (GB-* form
 * kept where that is the test's only granular form, e.g. flakiness
 * GB-3), bituminous work (BT/MSS/PMC/Seal Coat) → BL-*. WMM follows
 * MoRTH and Concrete has no QCR Part-1 form, so those sheets carry
 * no Form No. instead of borrowing another section's number or
 * printing the internal test code as a form number.
 */
function formFor(workItem: string, row: PlannerRow): string | undefined {
  if (workItem === "WMM" || workItem === "Concrete") return undefined;
  const prefix =
    workItem === "Earthwork" ? "EW"
    : workItem === "GSB" ? "SB"
    : "BL";
  return (
    row.qcrForms?.find((f) => f.startsWith(prefix)) ||
    (workItem === "GSB" ? row.qcrForms?.find((f) => f.startsWith("GB")) : undefined)
  );
}

/**
 * Blank QCR sheet generator: enter road quantities → required tests per
 * PMGSY QCR frequency → printable blank QCR-format sheets with sample
 * numbering and prescribed limits pre-filled. Readings stay blank —
 * they are filled from actual lab/field results.
 */
export default function QcrSheetsPage() {
  const { data: projects } = trpc.projects.list.useQuery();
  const [projectId, setProjectId] = useState("");
  const [road, setRoad] = useState("");
  const [siteName, setSiteName] = useState("");
  const [ewQty, setEwQty] = useState("");
  const [ewArea, setEwArea] = useState("");
  const [gsbQty, setGsbQty] = useState("");
  const [gsbGrade, setGsbGrade] = useState("pmgsy-gsb2");
  const [mssType, setMssType] = useState("pmgsy-mss-a");
  const [pmcType, setPmcType] = useState("pmgsy-ogpc");
  const [sealType, setSealType] = useState("pmgsy-seal-a");
  const [gsbArea, setGsbArea] = useState("");
  const [wmmQty, setWmmQty] = useState("");
  const [wmmArea, setWmmArea] = useState("");
  const [btArea, setBtArea] = useState("");
  const [concQty, setConcQty] = useState("");
  const [mssArea, setMssArea] = useState("");
  const [pmcArea, setPmcArea] = useState("");
  const [sealArea, setSealArea] = useState("");
  const [generated, setGenerated] = useState(false);
  const [mode, setMode] = useState<"blank" | "demo">("blank");
  // Fixed lab MDD/OMC for demo compaction sheets — from the approved
  // Proctor test for this road/material. Remembered in this browser only;
  // demo readings are back-calculated around this one pair.
  const [demoMdd, setDemoMdd] = useState(
    () => localStorage.getItem("rdx-qm-demo-mdd") || String(DEFAULT_DEMO_COMPACTION_REF.mdd)
  );
  const [demoOmc, setDemoOmc] = useState(
    () => localStorage.getItem("rdx-qm-demo-omc") || String(DEFAULT_DEMO_COMPACTION_REF.omc)
  );
  const demoCompactionRef = validDemoCompactionRef({
    mdd: parseFloat(demoMdd), omc: parseFloat(demoOmc),
  });
  const [freqOverride, setFreqOverride] = useState<Record<string, string>>({});
  const [current, setCurrent] = useState(0);
  const [selectedTest, setSelectedTest] = useState("ALL");
  const [step, setStep] = useState(1);
  const [bitLayers, setBitLayers] = useState<Record<string, boolean>>({});
  const [bitQty, setBitQty] = useState<Record<string, string>>({});
  const [bitArea, setBitArea] = useState<Record<string, string>>({});
  const [reportMode, setReportMode] = useState<"combined" | "individual">("combined");
  const [selectedLayer, setSelectedLayer] = useState("ALL");
  const [demoSeed, setDemoSeed] = useState(() => Math.floor(Math.random() * 100000));
  const [shareHint, setShareHint] = useState("");

  const projectName =
    (projects || []).find((p: any) => String(p.id) === projectId)?.name || road;

  const sheets = useMemo<Sheet[]>(() => {
    if (!generated) return [];
    const qtyOf = (w: string, u: string) =>
      w === "Earthwork" ? (u === "sqm" ? parseFloat(ewArea) || 0 : parseFloat(ewQty) || 0)
      : w === "WMM" ? (u === "sqm" ? parseFloat(wmmArea) || 0 : parseFloat(wmmQty) || 0)
      : w === "BT" ? parseFloat(btArea) || 0
      : w.startsWith("BM") || w.startsWith("DBM") || w.startsWith("BC") ? parseFloat(bitArea[Object.keys(bitArea).find((k) => k.startsWith(w)) || ""] || "") || 0
      : w === "Concrete" ? parseFloat(concQty) || 0
      : w === "MSS" ? parseFloat(mssArea) || 0
      : w === "PMC" ? parseFloat(pmcArea) || 0
      : w === "Seal Coat" ? parseFloat(sealArea) || 0
      : u === "sqm" ? parseFloat(gsbArea) || 0 : parseFloat(gsbQty) || 0;
    const adjust = (workItem: string, rows: PlannerRow[]) =>
      rows.map((r) => {
        const key = `${workItem}|${r.code}|${r.freqUnit}`;
        const f = parseFloat(freqOverride[key] ?? "");
        const freq = f > 0 ? f : r.freqQty;
        return { ...r, freqQty: freq, required: Math.ceil(qtyOf(workItem, r.freqUnit) / freq) };
      }).filter((r) => r.required > 0);
    const groups: { workItem: string; rows: PlannerRow[] }[] = [
      { workItem: "Earthwork", rows: adjust("Earthwork", getPlannerRows("Earthwork", parseFloat(ewQty) || 0, "cum")) },
      { workItem: "Earthwork", rows: adjust("Earthwork", getPlannerRows("Earthwork", parseFloat(ewArea) || 0, "sqm")) },
      { workItem: "GSB", rows: adjust("GSB", getPlannerRows("GSB", parseFloat(gsbQty) || 0, "cum")) },
      { workItem: "GSB", rows: adjust("GSB", getPlannerRows("GSB", parseFloat(gsbArea) || 0, "sqm")) },
      { workItem: "WMM", rows: adjust("WMM", getPlannerRows("WMM", parseFloat(wmmQty) || 0, "cum")) },
      { workItem: "WMM", rows: adjust("WMM", getPlannerRows("WMM", parseFloat(wmmArea) || 0, "sqm")) },
      { workItem: "BT", rows: adjust("BT", getPlannerRows("BT", parseFloat(btArea) || 0, "sqm")) },
      ...["BM", "DBM", "BC"].filter((l) => Object.keys(bitLayers).some((k) => k.startsWith(l) && bitLayers[k]))
        .map((l) => ({ workItem: l, rows: adjust(l, getPlannerRows("BT", parseFloat(bitArea[Object.keys(bitArea).find((k) => k.startsWith(l)) || ""] || "") || 0, "sqm")) })),
      { workItem: "Concrete", rows: adjust("Concrete", getPlannerRows("Concrete", parseFloat(concQty) || 0, "cum")) },
      { workItem: "MSS", rows: adjust("MSS", getPlannerRows("MSS", parseFloat(mssArea) || 0, "sqm")) },
      { workItem: "PMC", rows: adjust("PMC", getPlannerRows("PMC", parseFloat(pmcArea) || 0, "sqm")) },
      { workItem: "Seal Coat", rows: adjust("Seal Coat", getPlannerRows("Seal Coat", parseFloat(sealArea) || 0, "sqm")) },
    ];
    const out: Sheet[] = [];
    const counters: Record<string, number> = {};
    for (const g of groups) {
      for (const row of g.rows) {
        const formNo = formFor(g.workItem, row);
        const prefix = formNo || `${g.workItem}-${row.code}`;
        for (let i = 0; i < row.required; i++) {
          counters[prefix] = (counters[prefix] || 0) + 1;
          out.push({
            row,
            workItem: g.workItem,
            sampleNo: `${prefix}/${String(counters[prefix]).padStart(2, "0")}`,
            index: counters[prefix] - 1,
            formNo,
          });
        }
      }
    }
    return out;
  }, [generated, ewQty, ewArea, gsbQty, gsbArea, wmmQty, wmmArea, btArea, concQty, mssArea, pmcArea, sealArea, freqOverride, bitLayers, bitArea]);

  const summary = useMemo(() => {
    const m = new Map<string, { row: PlannerRow; workItem: string; count: number }>();
    for (const s of sheets) {
      const k = s.workItem + s.row.code;
      const cur = m.get(k);
      if (cur) cur.count++;
      else m.set(k, { row: s.row, workItem: s.workItem, count: 1 });
    }
    return [...m.values()];
  }, [sheets]);

  const visibleSheets = sheets.filter((x) =>
    (selectedTest === "ALL" || x.row.code === selectedTest) &&
    (selectedLayer === "ALL" || x.workItem === selectedLayer)
  );

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold flex items-center gap-2 no-print">
        <FileStack size={20} /> QCR Sheets Generator
        <Link href="/abstract" className="ml-auto no-print">
          <span className="text-xs font-semibold text-[#142B4A] border border-slate-200 bg-white rounded-lg px-3 py-1.5 cursor-pointer">
            Abstract of Tests →
          </span>
        </Link>
      </h2>
      <p className="text-xs text-slate-500 -mt-2 no-print">
        Enter road quantities — QCR sheets are generated as per QCR frequency, with sample
        numbering and prescribed limits. Blank mode is for actual test readings; Demo mode
        generates PASS sheets with sample readings (watermarked, never saved to the register).
      </p>

      <div className="qm-card no-print !p-3">
        <div className="grid grid-cols-4 text-center text-[10px] font-bold">
          <button onClick={() => setStep(1)} className={step === 1 ? "text-[#2563EB]" : "text-slate-400"}>01<br/>Project</button>
          <button onClick={() => setStep(2)} className={step === 2 ? "text-[#2563EB]" : "text-slate-400"}>02<br/>Works</button>
          <button onClick={() => setStep(3)} className={step === 3 ? "text-[#2563EB]" : "text-slate-400"}>03<br/>Report Type</button>
          <button onClick={() => setStep(4)} className={step === 4 ? "text-[#2563EB]" : "text-slate-400"}>04<br/>Generate</button>
        </div>
      </div>
      <div className="qm-card space-y-3 no-print">
        {step === 1 && (<>
        <h3 className="font-bold text-sm uppercase text-[#142B4A]">Step 01 — Project Details</h3>
        <div>
          <label className="qm-label">Project</label>
          <select className="qm-input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Select project…</option>
            {(projects || []).map((p: any) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="qm-label">Road / Section (if not in project list)</label>
          <input className="qm-input" value={road} onChange={(e) => setRoad(e.target.value)}
            placeholder="e.g. Bhithuwa Bahelapara to Ghurwa" />
        </div>
        <div>
          <label className="qm-label">Site Name</label>
          <input className="qm-input" value={siteName} onChange={(e) => setSiteName(e.target.value)}
            placeholder="e.g. Dhekidoli" />
          <p className="text-xs text-slate-500 mt-1">
            Printed on every generated sheet. Package name comes from the project above.
          </p>
        </div>
        </>)}
        {step === 2 && (<>
        <h3 className="font-bold text-sm uppercase text-[#142B4A] pt-2">Step 02 — Construction Works</h3>
        <div className="space-y-2">
          {["BM — Bituminous Macadam","DBM — Dense Bituminous Macadam","BC — Bituminous Concrete"].map((x) => (
            <div key={x} className={`border-2 rounded-xl p-2 ${bitLayers[x] ? "border-[#2563EB] bg-blue-50" : "border-slate-200 bg-slate-50"}`}>
              <label className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" checked={!!bitLayers[x]}
                  onChange={(e) => setBitLayers({ ...bitLayers, [x]: e.target.checked })} />
                {x} {bitLayers[x] ? "• Selected" : ""}
              </label>
              {bitLayers[x] && (
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <input type="number" className="qm-input" placeholder="Quantity (Cum)"
                    value={bitQty[x] || ""} onChange={(e) => setBitQty({ ...bitQty, [x]: e.target.value })} />
                  <input type="number" className="qm-input" placeholder="Area (Sqm)"
                    value={bitArea[x] || ""} onChange={(e) => setBitArea({ ...bitArea, [x]: e.target.value })} />
                </div>
              )}
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 text-center text-[11px] font-bold">
            <span className="bg-slate-50 border border-slate-200 rounded-lg px-1 py-2">Prime Coat</span>
            <span className="bg-slate-50 border border-slate-200 rounded-lg px-1 py-2">Tack Coat</span>
          </div>
        </div>
        <p className="text-[11px] font-bold text-amber-700">FDD (Field Density) sheet ke liye us layer ka Area (sqm) bharna zaroori hai.</p>
        <p className="text-[11px] text-slate-500">BM / DBM / BC / Prime / Tack — alag layer cards (UI preview, calculation abhi BT area se hi chalega).</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="qm-label">Earthwork (cum)</label>
            <input type="number" className="qm-input" value={ewQty}
              onChange={(e) => setEwQty(e.target.value)} placeholder="e.g. 12000" />
            <input type="number" className="qm-input mt-1" value={ewArea}
              onChange={(e) => setEwArea(e.target.value)} placeholder="Earthwork area (sqm) — FDD" />
          </div>
          <div>
            <label className="qm-label">GSB (cum)</label>
            <input type="number" className="qm-input" value={gsbQty}
              onChange={(e) => setGsbQty(e.target.value)} placeholder="e.g. 3000" />
            <select className="qm-input mt-1" value={gsbGrade} onChange={(e) => setGsbGrade(e.target.value)}>
              <optgroup label="PMGSY">
                {presetsForSection("PMGSY")
                  .filter((x) => x.id.startsWith("pmgsy-gsb"))
                  .map((x) => (
                    <option key={x.id} value={x.id}>{x.label}</option>
                  ))}
              </optgroup>
              <optgroup label="MoRTH">
                {presetsForSection("MoRTH")
                  .filter((x) => /^gsb[1-6]$/.test(x.id))
                  .map((x) => (
                    <option key={x.id} value={x.id}>{x.label}</option>
                  ))}
              </optgroup>
            </select>
            <input type="number" className="qm-input mt-1" value={gsbArea}
              onChange={(e) => setGsbArea(e.target.value)} placeholder="GSB area (sqm) — FDD" />
          </div>
          <div>
            <label className="qm-label">WMM (cum)</label>
            <input type="number" className="qm-input" value={wmmQty}
              onChange={(e) => setWmmQty(e.target.value)} placeholder="MoRTH" />
          </div>
          <div>
            <label className="qm-label">WMM area (sqm) — FDD</label>
            <input type="number" className="qm-input" value={wmmArea}
              onChange={(e) => setWmmArea(e.target.value)} placeholder="For FDD" />
          </div>
          <div>
            <label className="qm-label">BT area (sqm)</label>
            <input type="number" className="qm-input" value={btArea}
              onChange={(e) => setBtArea(e.target.value)} placeholder="Prime/Tack/Core" />
          </div>
          <div>
            <label className="qm-label">Concrete (cum)</label>
            <input type="number" className="qm-input" value={concQty}
              onChange={(e) => setConcQty(e.target.value)} placeholder="Cube sets" />
          </div>
          <div>
            <label className="qm-label">MSS area (sqm)</label>
            <input type="number" className="qm-input" value={mssArea}
              onChange={(e) => setMssArea(e.target.value)} placeholder="Gradation" />
            <select className="qm-input mt-1" value={mssType} onChange={(e) => setMssType(e.target.value)}>
              <optgroup label="PMGSY">
                <option value="pmgsy-mss-a">MSS Type A — PMGSY Table 500.11</option>
                <option value="pmgsy-mss-b">MSS Type B — PMGSY Table 500.11</option>
              </optgroup>
              <optgroup label="MoRTH">
                <option value="morth-mss-a">MSS Type A — MoRTH Clause 513</option>
                <option value="morth-mss-b">MSS Type B — MoRTH Clause 513</option>
              </optgroup>
            </select>
          </div>
          <div>
            <label className="qm-label">PMC area (sqm)</label>
            <input type="number" className="qm-input" value={pmcArea}
              onChange={(e) => setPmcArea(e.target.value)} placeholder="Premix carpet" />
            <select className="qm-input mt-1" value={pmcType} onChange={(e) => setPmcType(e.target.value)}>
              <option value="pmgsy-ogpc">OGPC — PMGSY Clause 506</option>
              <option value="ogpc">OGPC — MoRTH</option>
            </select>
          </div>
          <div>
            <label className="qm-label">Seal Coat area (sqm)</label>
            <input type="number" className="qm-input" value={sealArea}
              onChange={(e) => setSealArea(e.target.value)} placeholder="Gradation" />
            <select className="qm-input mt-1" value={sealType} onChange={(e) => setSealType(e.target.value)}>
              <optgroup label="PMGSY">
                <option value="pmgsy-seal-a">Seal Coat Type A — PMGSY Clause 508</option>
                <option value="pmgsy-seal-b">Seal Coat Type B — PMGSY Clause 508</option>
              </optgroup>
              <optgroup label="MoRTH">
                <option value="seal-a">Seal Coat Type A — MoRTH (11.2 mm)</option>
                <option value="seal-b">Seal Coat Type B — MoRTH (13.2 mm)</option>
              </optgroup>
            </select>
          </div>
        </div>
        </>)}
        {step === 3 && (
        <div>
          <h3 className="font-bold text-sm uppercase text-[#142B4A] pt-2">Step 03 — Report Configuration</h3>
          <label className="qm-label">Sheet type</label>
          <div className="flex rounded-xl overflow-hidden border-2 border-slate-200">
            <button
              className={`flex-1 py-2 text-sm font-bold ${mode === "blank" ? "bg-[#142B4A] text-white" : "bg-white text-slate-500"}`}
              onClick={() => setMode("blank")}
            >
              Blank Sheets
            </button>
            <button
              className={`flex-1 py-2 text-sm font-bold ${mode === "demo" ? "bg-amber-500 text-white" : "bg-white text-slate-500"}`}
              onClick={() => setMode("demo")}
            >
              Demo PASS Sheets
            </button>
          </div>
          {mode === "demo" && (
            <>
              <p className="text-xs text-amber-700 mt-1">
                Demo sheets carry an "AUTO-GENERATED — NOT ACTUAL TEST DATA" watermark and are
                never saved to the test register. Actual records need actual readings.
              </p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div>
                  <label className="qm-label">Demo Lab MDD (g/cc)</label>
                  <input type="number" step="0.001" className="qm-input" value={demoMdd}
                    onChange={(e) => {
                      setDemoMdd(e.target.value);
                      localStorage.setItem("rdx-qm-demo-mdd", e.target.value);
                    }}
                    placeholder="e.g. 1.84" />
                </div>
                <div>
                  <label className="qm-label">Demo Lab OMC (%)</label>
                  <input type="number" step="0.1" className="qm-input" value={demoOmc}
                    onChange={(e) => {
                      setDemoOmc(e.target.value);
                      localStorage.setItem("rdx-qm-demo-omc", e.target.value);
                    }}
                    placeholder="e.g. 12" />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Enter the approved Proctor MDD/OMC for this road/material — all demo
                compaction sheets (Proctor, Sand Replacement, Core Cutter, moisture
                control) use this same fixed pair. Saved in this browser only.
              </p>
            </>
          )}
        </div>
        )}
        {step === 4 && (
          <div className="text-sm space-y-1">
            <h3 className="font-bold text-sm uppercase text-[#142B4A]">Step 04 — Review & Generate</h3>
            <div>Project: <b>{projectName || road || "—"}</b></div>
            <div>Site: <b>{siteName || "—"}</b></div>
            <div>Earthwork: <b>{ewQty || 0} cum</b> • GSB: <b>{gsbQty || 0} cum</b> • WMM: <b>{wmmQty || 0} cum</b></div>
            <div>BT: <b>{btArea || 0} sqm</b> • Concrete: <b>{concQty || 0} cum</b> • MSS: <b>{mssArea || 0} sqm</b></div>
            <div>Sheet type: <b>{mode === "demo" ? "Demo PASS Sheets" : "Blank Sheets"}</b> • Mode: <b>{reportMode}</b></div>
          </div>
        )}
        <div className="flex gap-2">
          {step > 1 && <button className="qm-btn flex-1 border-2 border-slate-200 bg-white" onClick={() => setStep(step - 1)}>Back</button>}
          {step < 4 && <button className="qm-btn qm-btn-primary flex-1" onClick={() => setStep(step + 1)}>Continue</button>}
        </div>
        {step === 4 && (
        <button className="qm-btn qm-btn-primary w-full" onClick={() => { setGenerated(true); setDemoSeed(Math.floor(Math.random() * 100000)); setCurrent(0); }}>
          <FileStack size={18} /> Generate Sheets
        </button>
        )}
      </div>

      {generated && sheets.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-6">
          Enter quantity, then press Generate.
        </p>
      )}

      {sheets.length > 0 && (
        <>
          <div className="qm-card no-print">
            <label className="qm-label">Report mode</label>
            <div className="flex rounded-xl overflow-hidden border-2 border-slate-200 mb-2">
              <button className={`flex-1 py-2 text-sm font-bold ${reportMode === "combined" ? "bg-[#142B4A] text-white" : "bg-white text-slate-500"}`}
                onClick={() => { setReportMode("combined"); setSelectedLayer("ALL"); }}>Combined Report</button>
              <button className={`flex-1 py-2 text-sm font-bold ${reportMode === "individual" ? "bg-[#2563EB] text-white" : "bg-white text-slate-500"}`}
                onClick={() => setReportMode("individual")}>Individual (Layer-wise)</button>
            </div>
            {reportMode === "individual" && (
              <>
                <label className="qm-label">Select construction layer</label>
                <select className="qm-input mb-2" value={selectedLayer}
                  onChange={(e) => { setSelectedLayer(e.target.value); setCurrent(0); }}>
                  <option value="ALL">Select layer…</option>
                  {[...new Set(sheets.map((x) => x.workItem))].map((w) => (
                    <option key={w} value={w}>{w} QCR Report — {sheets.filter((x) => x.workItem === w).length} sheet(s)</option>
                  ))}
                </select>
              </>
            )}
            <label className="qm-label">Which test report do you want?</label>
            <select className="qm-input" value={selectedTest}
              onChange={(e) => { setSelectedTest(e.target.value); setCurrent(0); }}>
              <option value="ALL">All tests ({sheets.length} sheets)</option>
              {[...new Map(sheets.map((x) => [x.row.code, x])).values()].map((x) => (
                <option key={x.row.code} value={x.row.code}>
                  {x.row.name} — {sheets.filter((y) => y.row.code === x.row.code).length} sheet(s)
                </option>
              ))}
            </select>
            {mode === "demo" && (
              <button className="qm-btn w-full mt-2 bg-amber-500 text-white"
                onClick={() => setDemoSeed(Math.floor(Math.random() * 100000))}>
                New Demo Values (different report every time)
              </button>
            )}
          </div>
          <div className="qm-card no-print">
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mb-2">
              Total {visibleSheets.length} sheets
            </h3>
            <p className="text-xs text-slate-500 mb-2">
              Frequency can be edited as per project QAP/specification — sheets recalculate instantly.
            </p>
            <div className="space-y-1.5 text-sm">
              {summary.map((s) => {
                const key = `${s.workItem}|${s.row.code}|${s.row.freqUnit}`;
                return (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <span className="flex-1">
                      {formFor(s.workItem, s.row) ? `QCR ${formFor(s.workItem, s.row)} — ` : ""}
                      {s.row.name} ({s.workItem})
                    </span>
                    <span className="text-xs text-slate-500 whitespace-nowrap">1 per</span>
                    <input
                      type="number"
                      className="qm-input !w-20 !py-1 text-center"
                      value={freqOverride[key] ?? String(s.row.freqQty)}
                      onChange={(e) => setFreqOverride({ ...freqOverride, [key]: e.target.value })}
                    />
                    <span className="text-xs text-slate-500">{s.row.freqUnit}</span>
                    <span className="font-bold w-8 text-right">{s.count}</span>
                  </div>
                );
              })}
            </div>
            {sheets.length > 200 && (
              <p className="text-xs text-amber-700 mt-2">
                More than 200 sheets — printing will take time. Please check the quantity.
              </p>
            )}
          </div>
          <button className="qm-btn qm-btn-primary no-print w-full" onClick={async () => {
            try { await downloadSheetsPdf("RDx-QCR-Report.pdf"); setShareHint("PDF Downloads folder me save ho gaya."); }
            catch { const b=(window as any).RDxPrint; if (b && b.print) b.print(); else window.print(); }
          }}>
            <Printer size={18} /> Download PDF
          </button>
          <button className="qm-btn no-print w-full bg-[#2563EB] text-white" onClick={async () => {
            const text = `QCR Report — ${road || projectName || "RDx Civil QM"}${siteName ? ", Site: " + siteName : ""} (${visibleSheets.length} sheet(s)). Generated by RDx Civil QM. PDF ke liye Print se save karke attach kijiye.`;
            const bridge = (window as any).RDxShare;
            if (bridge && bridge.share) bridge.share(text);
            else if ((navigator as any).share) { try { await (navigator as any).share({ title: "RDx Civil QM QCR Report", text }); } catch {} }
            else alert("Share ke liye app ka naya version (v2.6) install kijiye, ya Print se PDF save karke WhatsApp me attach kijiye.");
          }}>
            Share Report (Text)
          </button>
          {shareHint && <p className="no-print text-xs text-amber-700">{shareHint}</p>}

          {/* Sheet viewer: left/right slider + up/down scroll */}
          <div className="qm-card no-print !py-3">
            <div className="flex items-center gap-2">
              <button
                className="qm-btn !px-3 bg-white border-2 border-slate-200 text-slate-700 disabled:opacity-40"
                disabled={current <= 0}
                onClick={() => setCurrent(Math.max(0, current - 1))}
                aria-label="Previous sheet"
              >
                <ChevronLeft size={20} />
              </button>
              <input
                type="range"
                min={0}
                max={visibleSheets.length - 1}
                value={Math.min(current, visibleSheets.length - 1)}
                onChange={(e) => setCurrent(parseInt(e.target.value))}
                className="flex-1 accent-[#142B4A]"
                aria-label="Sheet slider"
              />
              <button
                className="qm-btn !px-3 bg-white border-2 border-slate-200 text-slate-700 disabled:opacity-40"
                disabled={current >= visibleSheets.length - 1}
                onClick={() => setCurrent(Math.min(visibleSheets.length - 1, current + 1))}
                aria-label="Next sheet"
              >
                <ChevronRight size={20} />
              </button>
            </div>
            <p className="text-center text-xs font-bold text-slate-600 mt-1">
              Sheet {Math.min(current, visibleSheets.length - 1) + 1} / {visibleSheets.length}
              {" — "}{visibleSheets[Math.min(current, visibleSheets.length - 1)]?.row.name}
              {" ("}{visibleSheets[Math.min(current, visibleSheets.length - 1)]?.sampleNo}{")"}
            </p>
          </div>
          <div className="fixed right-3 bottom-24 z-20 flex flex-col gap-2 no-print">
            <button
              className="w-11 h-11 rounded-full bg-[#142B4A] text-white shadow-lg flex items-center justify-center active:scale-95"
              onClick={() => window.scrollBy({ top: -window.innerHeight * 0.8, behavior: "smooth" })}
              aria-label="Scroll up"
            >
              <ChevronUp size={22} />
            </button>
            <button
              className="w-11 h-11 rounded-full bg-[#142B4A] text-white shadow-lg flex items-center justify-center active:scale-95"
              onClick={() => window.scrollBy({ top: window.innerHeight * 0.8, behavior: "smooth" })}
              aria-label="Scroll down"
            >
              <ChevronDown size={22} />
            </button>
          </div>
          {visibleSheets.map((s, i) => {
            const def = getTestDef(s.row.code);
            if (!def) return null;
            let inputs = mode === "demo" ? demoInputs(s.row.code, s.index + demoSeed, demoCompactionRef) : null;
            const presetId =
              s.workItem === "GSB" ? gsbGrade
              : s.workItem === "WMM" ? "wmm"
              : s.workItem === "MSS" ? mssType
              : s.workItem === "PMC" ? pmcType
              : s.workItem === "Seal Coat" ? sealType
              : null;
            if (inputs && ["AGG-AIV", "AGG-FI", "AGG-EI"].includes(s.row.code) && s.workItem === "WMM") {
              inputs = { ...inputs, spec_section: "MoRTH" };
            }
            if (inputs && s.row.code === "MIX-BINDER") {
              const mix = s.workItem === "BT" ? "DBM" : s.workItem;
              inputs = { ...inputs, mix_type: mix, jmf_bc: inputs.jmf_bc };
            }
            if (inputs && presetId && s.row.code === "AGG-SIEVE") {
              const pr = [...presetsForSection("PMGSY"), ...presetsForSection("MoRTH")]
                .find((x) => x.id === presetId);
              if (pr) inputs = demoSieveInputsForPreset(pr, s.index + demoSeed);
            }
            return (
              <div key={i} className={i === Math.min(current, sheets.length - 1) ? "" : "hidden print:block"}>
              <QcrSheet
                def={def}
                formNo={s.formNo}
                road={projectName}
                siteName={siteName.trim() || undefined}
                sampleNo={mode === "demo" ? `DEMO-${s.sampleNo}` : s.sampleNo}
                layer={layerFor(s.workItem)}
                inputs={inputs}
                result={inputs ? computeTest(def, inputs) : null}
                demoIndex={mode === "demo" ? s.index + demoSeed : undefined}
                watermark={mode === "demo"}
                presetLabel={
                  s.row.code === "AGG-SIEVE" && presetId
                    ? [...presetsForSection("PMGSY"), ...presetsForSection("MoRTH")]
                        .find((x) => x.id === presetId)?.label
                    : undefined
                }
                registerLabel={
                  s.workItem === "WMM" ? "MoRTH Specifications — Wet Mix Macadam" : undefined
                }
              />
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

