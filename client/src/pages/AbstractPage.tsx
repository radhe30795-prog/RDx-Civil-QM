import { useMemo, useState } from "react";
import { Printer, ClipboardList } from "lucide-react";
import { trpc } from "../lib/trpc";
import { getTestDef } from "../../../shared/testDefinitions";

/**
 * Abstract of Tests Conducted — QCR Part-1 section abstract / Part-2
 * summary, in the official NRRDA register column order:
 * Form No. | Name of Test | Test No. | Date of Test |
 * Result Qualified (Yes/No) | If No, Page No. & Date of NCR |
 * Page No. & Date on which Test Qualified.
 *
 * Rows come only from actual saved entries. Pass = Yes, Fail = No.
 * Pending/Indicative are shown as "—" (not yet qualified), never as Yes.
 * NCR and repeat-test columns stay blank for manual entry: the app does
 * not invent NCR numbers or compliance dates.
 */

const SECTIONS = [
  { key: "all", label: "All Sections", prefixes: null as string[] | null },
  { key: "earthwork", label: "Section 1 — Earth Work", prefixes: ["EW", "ALS"] },
  { key: "granular", label: "Section 2 — Granular Construction", prefixes: ["SB", "GB"] },
  { key: "bituminous", label: "Section 3 — Bituminous Construction", prefixes: ["BL"] },
  { key: "other", label: "Other Tests (no QCR form)", prefixes: [] },
];

function formOf(code?: string): string {
  if (!code) return "—";
  return getTestDef(code)?.qcrForms?.[0] || "—";
}

export default function AbstractPage() {
  const { data: projects } = trpc.projects.list.useQuery();
  const [projectId, setProjectId] = useState("");
  const [section, setSection] = useState("all");

  const { data: rows, isLoading } = trpc.entries.list.useQuery({
    projectId: projectId ? parseInt(projectId) : undefined,
    limit: 1000,
  });

  const projectName =
    (projects || []).find((p: any) => String(p.id) === projectId)?.name || "All Projects";
  const sectionLabel = SECTIONS.find((s) => s.key === section)?.label || "All Sections";

  const abstractRows = useMemo(() => {
    const prefixes = SECTIONS.find((s) => s.key === section)?.prefixes;
    // entries.list is newest-first; the register runs oldest-first.
    const sorted = [...(rows || [])].reverse();
    const counters: Record<string, number> = {};
    return sorted
      .map((r: any) => {
        const form = formOf(r.master?.code);
        counters[form] = (counters[form] || 0) + 1;
        return { r, form, testNo: counters[form] };
      })
      .filter(({ form }) => {
        if (prefixes === null || prefixes === undefined) return true;
        if (prefixes.length === 0) return form === "—";
        return prefixes.some((p) => form.startsWith(p));
      });
  }, [rows, section]);

  const stats = useMemo(() => {
    let yes = 0, no = 0, pending = 0;
    for (const { r } of abstractRows) {
      if (r.entry.status === "Pass") yes++;
      else if (r.entry.status === "Fail") no++;
      else pending++;
    }
    return { total: abstractRows.length, yes, no, pending };
  }, [abstractRows]);

  const th = "border border-slate-800 px-2 py-1.5 text-left align-top";
  const td = "border border-slate-800 px-2 py-1.5 align-top";

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 no-print">
        <ClipboardList size={18} className="text-[#1e3a5f]" />
        <h2 className="text-lg font-bold">Abstract of Tests</h2>
        <button
          onClick={() => { const b=(window as any).RDxPrint; if (b && b.print) b.print(); else window.print(); }}
          className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#1e3a5f] rounded-lg px-3 py-2"
        >
          <Printer size={14} /> Print / PDF
        </button>
      </div>

      <div className="qm-card grid grid-cols-2 gap-2 no-print">
        <select className="qm-input !py-2 text-sm" value={projectId}
          onChange={(e) => setProjectId(e.target.value)}>
          <option value="">All projects</option>
          {(projects || []).map((p: any) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select className="qm-input !py-2 text-sm" value={section}
          onChange={(e) => setSection(e.target.value)}>
          {SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <div className="col-span-2 flex gap-2 text-center text-sm">
          <div className="flex-1 bg-slate-50 rounded-lg py-1.5">
            <span className="font-bold text-[#1e3a5f]">{stats.total}</span>
            <span className="text-slate-500 text-xs"> Tests</span>
          </div>
          <div className="flex-1 bg-emerald-50 rounded-lg py-1.5">
            <span className="font-bold text-emerald-700">{stats.yes}</span>
            <span className="text-slate-500 text-xs"> Qualified</span>
          </div>
          <div className="flex-1 bg-red-50 rounded-lg py-1.5">
            <span className="font-bold text-red-700">{stats.no}</span>
            <span className="text-slate-500 text-xs"> NCR Due</span>
          </div>
          <div className="flex-1 bg-amber-50 rounded-lg py-1.5">
            <span className="font-bold text-amber-700">{stats.pending}</span>
            <span className="text-slate-500 text-xs"> Pending</span>
          </div>
        </div>
      </div>

      {isLoading && <p className="text-sm text-slate-500 no-print">Loading…</p>}

      <div className="qcr-sheet bg-white border border-slate-300 rounded-xl p-4 overflow-x-auto">
        <div className="text-center mb-1">
          <div className="font-bold">Quality Control Register</div>
          <div className="font-bold">Abstract of Tests Conducted</div>
          <div className="text-sm">{sectionLabel}</div>
          <div className="text-sm">Name of Work / Project: {projectName}</div>
        </div>
        <table className="w-full border-collapse text-[12px] mt-3">
          <thead>
            <tr className="bg-slate-100">
              <th className={th}>Form No.</th>
              <th className={th}>Name of Test</th>
              <th className={th}>Test No.</th>
              <th className={th}>Date of Test</th>
              <th className={th}>Result, Qualified (Yes/No)</th>
              <th className={th}>If No, Page No. and Date of NCR</th>
              <th className={th}>Page No. &amp; Date on which Test Qualified</th>
            </tr>
            <tr className="bg-slate-50 text-center">
              <td className={td}>1</td><td className={td}>2</td><td className={td}>3</td>
              <td className={td}>4</td><td className={td}>5</td><td className={td}>6</td>
              <td className={td}>7</td>
            </tr>
          </thead>
          <tbody>
            {abstractRows.map(({ r, form, testNo }) => (
              <tr key={r.entry.id}>
                <td className={td}>{form}</td>
                <td className={td}>
                  {r.master?.name || "Test"}
                  {r.entry.sampleId ? ` (${r.entry.sampleId})` : ""}
                  {r.entry.inputs?.site_name ? ` — ${r.entry.inputs.site_name}` : ""}
                  {r.entry.chainage ? ` — CH ${r.entry.chainage}` : ""}
                </td>
                <td className={td}>Test {testNo}</td>
                <td className={td}>{r.entry.testDate}</td>
                <td className={`${td} font-bold ${r.entry.status === "Fail" ? "text-red-700" : r.entry.status === "Pass" ? "text-emerald-700" : "text-slate-500"}`}>
                  {r.entry.status === "Pass" ? "Yes" : r.entry.status === "Fail" ? "No" : "—"}
                </td>
                <td className={td}>{r.entry.status === "Fail" ? "Page No. ______  Date ______" : ""}</td>
                <td className={td}>{r.entry.status === "Fail" ? "Page No. ______  Date ______" : ""}</td>
              </tr>
            ))}
            {abstractRows.length === 0 && !isLoading && (
              <tr>
                <td className={`${td} text-center text-slate-500`} colSpan={7}>
                  No test entries yet for this selection. Saved test entries will appear here automatically.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="flex justify-between mt-8 text-sm">
          <span>Checked by: ____________________</span>
          <span>Tested by: ____________________</span>
        </div>
      </div>

      <p className="text-xs text-slate-500 no-print">
        Pass entries show Qualified = Yes, Fail entries show No with blank NCR columns to fill
        when the NCR is issued. Pending entries are never shown as qualified.
      </p>
    </div>
  );
}
