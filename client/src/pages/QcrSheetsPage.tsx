import { useMemo, useState } from "react";
import { Printer, FileStack } from "lucide-react";
import { trpc } from "../lib/trpc";
import { getPlannerRows, getTestDef, type PlannerRow } from "../../../shared/testDefinitions";
import { presetsForSection, sieveLabel } from "../../../shared/gradationPresets";

interface Sheet {
  row: PlannerRow;
  workItem: string;
  sampleNo: string;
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
  const [generated, setGenerated] = useState(false);

  const projectName =
    (projects || []).find((p: any) => String(p.id) === projectId)?.name || road;

  const sheets = useMemo<Sheet[]>(() => {
    if (!generated) return [];
    const groups: { workItem: string; rows: PlannerRow[] }[] = [
      { workItem: "Earthwork", rows: getPlannerRows("Earthwork", parseFloat(ewQty) || 0, "cum") },
      { workItem: "GSB", rows: getPlannerRows("GSB", parseFloat(gsbQty) || 0, "cum") },
      { workItem: "GSB", rows: getPlannerRows("GSB", parseFloat(gsbArea) || 0, "sqm") },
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
          });
        }
      }
    }
    return out;
  }, [generated, ewQty, gsbQty, gsbArea]);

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
        <FileStack size={20} /> Blank QCR Sheets
      </h2>
      <p className="text-xs text-slate-500 -mt-2">
        Road ki quantity daalo — QCR frequency se jitne test chahiye, utni blank QCR sheets
        sample numbering aur prescribed limits ke saath taiyaar ho jayengi. Reading asal test
        ki bharni hai.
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
            <label className="qm-label">GSB area (sqm)</label>
            <input type="number" className="qm-input" value={gsbArea}
              onChange={(e) => setGsbArea(e.target.value)} placeholder="FDD ke liye" />
          </div>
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
            <div className="space-y-1 text-sm">
              {summary.map((s) => (
                <div key={s.workItem + s.row.code} className="flex justify-between">
                  <span>
                    {s.row.qcrForms ? `QCR ${s.row.qcrForms.join(" / ")} — ` : ""}
                    {s.row.name} ({s.workItem})
                  </span>
                  <span className="font-bold">{s.count}</span>
                </div>
              ))}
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
          {sheets.map((s, i) => (
            <BlankSheet key={i} sheet={s} road={projectName} />
          ))}
        </>
      )}
    </div>
  );
}

function BlankSheet({ sheet, road }: { sheet: Sheet; road: string }) {
  const def = getTestDef(sheet.row.code);
  if (!def) return null;
  const form = sheet.row.qcrForms?.join(" / ");
  const gsbPreset = presetsForSection("PMGSY").find(
    (p) => p.label === "GSB Grading II — PMGSY Table 400.1-A"
  );

  return (
    <div className="qm-card qcr-sheet">
      {form && <p className="text-right text-xs font-semibold text-slate-500">Form No. {form}</p>}
      <div className="text-center border-b-2 border-[#1e3a5f] pb-2 mb-3">
        <h3 className="font-bold">{def.name}</h3>
        <p className="text-xs text-slate-500">{def.isCode} • PMGSY Section • {sheet.workItem}</p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mb-3">
        <div><span className="text-slate-500 text-xs uppercase">Road / Section: </span>
          <span className="font-semibold">{road || "……………………"}</span></div>
        <div><span className="text-slate-500 text-xs uppercase">Date of testing: </span>………………</div>
        <div><span className="text-slate-500 text-xs uppercase">Sample No.: </span>
          <span className="font-semibold">{sheet.sampleNo}</span></div>
        <div><span className="text-slate-500 text-xs uppercase">Chainage / Location: </span>………………</div>
      </div>

      {def.gradationPresets && gsbPreset ? (
        <>
          <p className="text-xs text-slate-500 mb-1">
            Gradation: {gsbPreset.label} — weight of sample taken: ………… gm
          </p>
          <table className="w-full text-xs border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-1.5 py-1 text-left">I.S. Sieve</th>
                <th className="border border-slate-300 px-1.5 py-1">Wt. retained (gm)</th>
                <th className="border border-slate-300 px-1.5 py-1">% Wt. retained</th>
                <th className="border border-slate-300 px-1.5 py-1">Cum. % retained</th>
                <th className="border border-slate-300 px-1.5 py-1">% Wt. Passing</th>
                <th className="border border-slate-300 px-1.5 py-1">Prescribed Limit (% Passing)</th>
              </tr>
            </thead>
            <tbody>
              {gsbPreset.sieves.map((sv) => (
                <tr key={sv.key}>
                  <td className="border border-slate-300 px-1.5 py-2 font-semibold">{sieveLabel(sv.key)}</td>
                  <td className="border border-slate-300 px-1.5 py-2"></td>
                  <td className="border border-slate-300 px-1.5 py-2"></td>
                  <td className="border border-slate-300 px-1.5 py-2"></td>
                  <td className="border border-slate-300 px-1.5 py-2"></td>
                  <td className="border border-slate-300 px-1.5 py-2 text-center font-mono">
                    {(sv.min ?? 0) === (sv.max ?? 100) ? sv.min : `${sv.min ?? 0}–${sv.max ?? 100}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-slate-500 mt-1">Envelope: {gsbPreset.source}</p>
        </>
      ) : (
        <table className="w-full text-sm border border-slate-300">
          <tbody>
            {def.fields
              .filter((f) => f.key !== "spec_section" && f.key !== "preset")
              .map((f) => (
                <tr key={f.key}>
                  <td className="border border-slate-300 px-2 py-2 text-slate-600">
                    {f.label}{f.unit ? ` (${f.unit})` : ""}
                  </td>
                  <td className="border border-slate-300 px-2 py-2 w-32"></td>
                </tr>
              ))}
            {def.calcs.map((c) => (
              <tr key={c.key} className="bg-slate-50">
                <td className="border border-slate-300 px-2 py-2 font-semibold">
                  {c.label}{c.unit ? ` (${c.unit})` : ""}
                </td>
                <td className="border border-slate-300 px-2 py-2 w-32"></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {def.limits.length > 0 && (
        <table className="w-full text-xs border border-slate-300 mt-3">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1 text-left">Check</th>
              <th className="border border-slate-300 px-2 py-1">Value</th>
              <th className="border border-slate-300 px-2 py-1">Permissible Limit</th>
              <th className="border border-slate-300 px-2 py-1">Conforms (Yes/No)</th>
            </tr>
          </thead>
          <tbody>
            {def.limits.map((l, i) => (
              <tr key={i}>
                <td className="border border-slate-300 px-2 py-2">{l.label}</td>
                <td className="border border-slate-300 px-2 py-2"></td>
                <td className="border border-slate-300 px-2 py-2 text-slate-600">{l.note || "—"}</td>
                <td className="border border-slate-300 px-2 py-2"></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="mt-3 border border-slate-300 text-xs">
        <p className="text-center font-bold py-1.5 border-b border-slate-300">
          Whether conforms to the prescribed limits (Yes/No): ………
        </p>
        <p className="px-2 py-1.5 text-slate-600">
          If results don't conform to the prescribed limits, non-conformance report will be
          issued by the PIU. Page No. of this register on which NCR copy preserved: …………
          Date of issue: …………
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-8 text-sm">
        <div className="border-t border-slate-400 pt-1 text-center text-slate-500">Checked by</div>
        <div className="border-t border-slate-400 pt-1 text-center text-slate-500">Tested by</div>
      </div>
    </div>
  );
}
