import { useMemo, useState } from "react";
import { Printer, FileStack } from "lucide-react";
import { trpc } from "../lib/trpc";
import { getPlannerRows, getTestDef, computeTest, type PlannerRow } from "../../../shared/testDefinitions";
import { demoInputs, demoSieveInputsForPreset } from "../../../shared/demoSamples";
import { presetsForSection } from "../../../shared/gradationPresets";
import QcrSheet from "../components/QcrSheet";

interface Sheet {
  row: PlannerRow;
  workItem: string;
  sampleNo: string;
  index: number;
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
  const [ewQty, setEwQty] = useState("");
  const [gsbQty, setGsbQty] = useState("");
  const [gsbArea, setGsbArea] = useState("");
  const [wmmQty, setWmmQty] = useState("");
  const [wmmArea, setWmmArea] = useState("");
  const [generated, setGenerated] = useState(false);
  const [mode, setMode] = useState<"blank" | "demo">("blank");
  const [freqOverride, setFreqOverride] = useState<Record<string, string>>({});

  const projectName =
    (projects || []).find((p: any) => String(p.id) === projectId)?.name || road;

  const sheets = useMemo<Sheet[]>(() => {
    if (!generated) return [];
    const qtyOf = (w: string, u: string) =>
      w === "Earthwork" ? parseFloat(ewQty) || 0
      : w === "WMM" ? (u === "sqm" ? parseFloat(wmmArea) || 0 : parseFloat(wmmQty) || 0)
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
      { workItem: "GSB", rows: adjust("GSB", getPlannerRows("GSB", parseFloat(gsbQty) || 0, "cum")) },
      { workItem: "GSB", rows: adjust("GSB", getPlannerRows("GSB", parseFloat(gsbArea) || 0, "sqm")) },
      { workItem: "WMM", rows: adjust("WMM", getPlannerRows("WMM", parseFloat(wmmQty) || 0, "cum")) },
      { workItem: "WMM", rows: adjust("WMM", getPlannerRows("WMM", parseFloat(wmmArea) || 0, "sqm")) },
    ];
    const out: Sheet[] = [];
    const counters: Record<string, number> = {};
    for (const g of groups) {
      for (const row of g.rows) {
        const form = row.qcrForms?.[g.workItem === "GSB" && row.qcrForms.length > 1 ? 1 : 0] || row.code;
        for (let i = 0; i < row.required; i++) {
          counters[form] = (counters[form] || 0) + 1;
          out.push({
            row,
            workItem: g.workItem,
            sampleNo: `${form}/${String(counters[form]).padStart(2, "0")}`,
            index: counters[form] - 1,
          });
        }
      }
    }
    return out;
  }, [generated, ewQty, gsbQty, gsbArea, wmmQty, wmmArea, freqOverride]);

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

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <FileStack size={20} /> QCR Sheets Generator
      </h2>
      <p className="text-xs text-slate-500 -mt-2">
        Road ki quantity daalo — QCR frequency se jitne test chahiye, utni QCR sheets
        sample numbering aur prescribed limits ke saath taiyaar ho jayengi. Blank mode me
        reading asal test ki bharni hai; Demo mode me sample readings ke saath PASS sheets
        banti hain (watermark ke saath, register me save nahi hoti).
      </p>

      <div className="qm-card space-y-3 no-print">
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
          <label className="qm-label">Road / Section (agar project list me nahi)</label>
          <input className="qm-input" value={road} onChange={(e) => setRoad(e.target.value)}
            placeholder="e.g. Bhithuwa Bahelapara to Ghurwa" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="qm-label">Earthwork (cum)</label>
            <input type="number" className="qm-input" value={ewQty}
              onChange={(e) => setEwQty(e.target.value)} placeholder="e.g. 12000" />
          </div>
          <div>
            <label className="qm-label">GSB (cum)</label>
            <input type="number" className="qm-input" value={gsbQty}
              onChange={(e) => setGsbQty(e.target.value)} placeholder="e.g. 3000" />
          </div>
          <div>
            <label className="qm-label">WMM (cum)</label>
            <input type="number" className="qm-input" value={wmmQty}
              onChange={(e) => setWmmQty(e.target.value)} placeholder="MoRTH" />
          </div>
          <div>
            <label className="qm-label">WMM area (sqm)</label>
            <input type="number" className="qm-input" value={wmmArea}
              onChange={(e) => setWmmArea(e.target.value)} placeholder="FDD ke liye" />
          </div>
          <div>
            <label className="qm-label">GSB area (sqm)</label>
            <input type="number" className="qm-input" value={gsbArea}
              onChange={(e) => setGsbArea(e.target.value)} placeholder="FDD ke liye" />
          </div>
        </div>
        <div>
          <label className="qm-label">Sheet type</label>
          <div className="flex rounded-xl overflow-hidden border-2 border-slate-200">
            <button
              className={`flex-1 py-2 text-sm font-bold ${mode === "blank" ? "bg-[#1e3a5f] text-white" : "bg-white text-slate-500"}`}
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
            <p className="text-xs text-amber-700 mt-1">
              Demo sheets par "AUTO-GENERATED — NOT ACTUAL TEST DATA" watermark rahega aur ye
              test register me save nahi hongi. Actual record ke liye asal reading entry karni hogi.
            </p>
          )}
        </div>
        <button className="qm-btn qm-btn-primary w-full" onClick={() => setGenerated(true)}>
          <FileStack size={18} /> Generate Sheets
        </button>
      </div>

      {generated && sheets.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-6">
          Quantity daalo, phir Generate dabao.
        </p>
      )}

      {sheets.length > 0 && (
        <>
          <div className="qm-card no-print">
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mb-2">
              Total {sheets.length} sheets
            </h3>
            <p className="text-xs text-slate-500 mb-2">
              Frequency QAP/specification ke hisaab se badal sakte ho — sheets turant recalculate hongi.
            </p>
            <div className="space-y-1.5 text-sm">
              {summary.map((s) => {
                const key = `${s.workItem}|${s.row.code}|${s.row.freqUnit}`;
                return (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <span className="flex-1">
                      {s.row.qcrForms ? `QCR ${s.row.qcrForms.join(" / ")} — ` : ""}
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
                200 se zyada sheets hain — print me samay lagega. Quantity check kar lo.
              </p>
            )}
          </div>
          <button className="qm-btn qm-btn-primary no-print w-full" onClick={() => window.print()}>
            <Printer size={18} /> Print All Sheets / Save as PDF
          </button>
          {sheets.map((s, i) => {
            const def = getTestDef(s.row.code);
            if (!def) return null;
            let inputs = mode === "demo" ? demoInputs(s.row.code, s.index) : null;
            if (inputs && s.workItem === "WMM" && s.row.code === "AGG-SIEVE") {
              const wmm = presetsForSection("MoRTH").find((x) => x.id === "wmm");
              if (wmm) inputs = demoSieveInputsForPreset(wmm, s.index);
            }
            return (
              <QcrSheet
                key={i}
                def={def}
                formNo={s.row.qcrForms?.join(" / ")}
                road={projectName}
                sampleNo={mode === "demo" ? `DEMO-${s.sampleNo}` : s.sampleNo}
                layer={s.workItem}
                inputs={inputs}
                result={inputs ? computeTest(def, inputs) : null}
                demoIndex={mode === "demo" ? s.index : undefined}
                watermark={mode === "demo"}
              />
            );
          })}
        </>
      )}
    </div>
  );
}

