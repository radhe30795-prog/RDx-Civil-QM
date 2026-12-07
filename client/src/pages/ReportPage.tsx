import { Printer, Camera } from "lucide-react";
import { trpc } from "../lib/trpc";
import {
  getTestDef,
  computeTest,
  visibleFields,
  visibleCalcs,
  resolveGradationPreset,
} from "../../../shared/testDefinitions";
import { sieveLabel } from "../../../shared/gradationPresets";

/** Printable test report — QCR-style layout for PMGSY entries. */
export default function ReportPage({ id }: { id: string }) {
  const { data, isLoading } = trpc.entries.get.useQuery({ id: parseInt(id) });

  if (isLoading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!data) return <p className="text-red-600">Record not found.</p>;

  const { entry, master, project } = data as any;
  const def = master?.code ? getTestDef(master.code) : undefined;
  const inputs = entry.inputs || {};
  const computed = def ? computeTest(def, inputs) : null;
  const results: Record<string, string> =
    (entry.results as any)?.values || computed?.formatted || {};
  const showFields = def ? visibleFields(def, inputs) : [];
  const showCalcs = def ? visibleCalcs(def, inputs) : [];
  const section: string = inputs.spec_section || "MoRTH";
  const isPMGSY = section === "PMGSY";
  const preset = def ? resolveGradationPreset(def, inputs) : null;

  const statusColor =
    entry.status === "Pass" ? "text-emerald-700" : entry.status === "Fail" ? "text-red-700" : entry.status === "Indicative" ? "text-sky-700" : "text-amber-700";

  // QCR sieve table rows (prescribed limits pre-filled from the preset envelope)
  const sieveRows = (() => {
    if (!preset) return null;
    const total = parseFloat(inputs.wt_total);
    if (!(total > 0)) return null;
    let cum = 0;
    return preset.sieves.map((sv) => {
      const retained = parseFloat(inputs[`r_${sv.key}`]) || 0;
      const pctRetained = (retained / total) * 100;
      cum += pctRetained;
      const passing = 100 - cum;
      const lo = sv.min ?? 0;
      const hi = sv.max ?? 100;
      return {
        sieve: sieveLabel(sv.key),
        retained,
        pctRetained,
        cumRetained: cum,
        passing,
        limit: lo === hi ? `${lo}` : `${lo}–${hi}`,
        pass: passing >= lo - 1e-9 && passing <= hi + 1e-9,
      };
    });
  })();

  const conforms = entry.status === "Pass" ? "Yes" : entry.status === "Fail" ? "No" : "—";

  return (
    <div className="space-y-3">
      <button className="qm-btn qm-btn-primary no-print w-full" onClick={() => window.print()}>
        <Printer size={18} /> Print / Save as PDF
      </button>
      <a href={`/photos/${project?.id ?? ""}`} className="qm-btn qm-btn-accent no-print w-full">
        <Camera size={18} /> SQM / NQM Photo Sheet (this project)
      </a>

      <div className="qm-card">
        {/* Header */}
        <div className="border-b-2 border-[#1e3a5f] pb-3 mb-3">
          {isPMGSY && def?.qcrForms && (
            <p className="text-right text-xs font-semibold text-slate-500">
              Form No. {def.qcrForms.join(" / ")}
            </p>
          )}
          <div className="text-center">
            <h1 className="text-xl font-bold text-[#1e3a5f]">RDx Civil QM</h1>
            <p className="text-xs text-slate-500">
              {isPMGSY ? "PMGSY Quality Control Register — Test Report" : "Quality Control & Lab Testing Report"}
            </p>
            <h2 className="text-base font-bold mt-2">{master?.name}</h2>
            <p className="text-xs text-slate-500">
              {master?.isCode} • {section} Section
              {preset ? ` • ${preset.label}` : ""}
            </p>
          </div>
        </div>

        {/* Meta — QCR style */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mb-3">
          <Meta label="Road / Section" value={project?.name} />
          <Meta label="Date of testing" value={entry.testDate} />
          <Meta label="Sample No." value={entry.sampleId} />
          <Meta label="Chainage / Location" value={entry.chainage} />
          <Meta label="Layer" value={entry.layer} />
          <Meta label="Material source" value={entry.materialSource} />
          <Meta label="Tested by" value={entry.testedBy} />
          <Meta label="Witnessed by" value={entry.witnessBy} />
        </div>

        {def && sieveRows ? (
          <>
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mt-4 mb-1">
              Sieve analysis — weight of sample taken: {inputs.wt_total} gm
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border border-slate-300">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-slate-300 px-1.5 py-1 text-left">I.S. Sieve</th>
                    <th className="border border-slate-300 px-1.5 py-1">Wt. retained (gm)</th>
                    <th className="border border-slate-300 px-1.5 py-1">% Wt. retained</th>
                    <th className="border border-slate-300 px-1.5 py-1">Cum. % retained</th>
                    <th className="border border-slate-300 px-1.5 py-1">% Wt. Passing</th>
                    <th className="border border-slate-300 px-1.5 py-1">Prescribed Limit (% Passing)</th>
                    <th className="border border-slate-300 px-1.5 py-1">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {sieveRows.map((r, i) => (
                    <tr key={i} className={r.pass ? "" : "bg-red-50"}>
                      <td className="border border-slate-300 px-1.5 py-1 font-semibold">{r.sieve}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{r.retained}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{r.pctRetained.toFixed(1)}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-right font-mono">{r.cumRetained.toFixed(1)}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-right font-mono font-bold">{r.passing.toFixed(1)}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center font-mono">{r.limit}</td>
                      <td className={`border border-slate-300 px-1.5 py-1 text-center font-bold ${r.pass ? "text-emerald-600" : "text-red-600"}`}>
                        {r.pass ? "PASS" : "FAIL"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preset && (
              <p className="text-[11px] text-slate-500 mt-1">Envelope: {preset.source}</p>
            )}
          </>
        ) : def ? (
          <>
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mt-4 mb-1">
              Test readings
            </h3>
            <table className="w-full text-sm">
              <tbody>
                {showFields
                  .filter((fld) => fld.key !== "spec_section")
                  .map((fld) => (
                    <tr key={fld.key} className="border-b border-slate-100">
                      <td className="py-1.5 text-slate-600">
                        {fld.label}{fld.unit ? ` (${fld.unit})` : ""}
                      </td>
                      <td className="py-1.5 text-right font-mono font-semibold">
                        {inputs[fld.key] || "—"}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>

            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mt-4 mb-1">
              Calculated results
            </h3>
            <table className="w-full text-sm">
              <tbody>
                {showCalcs.map((c) => (
                  <tr key={c.key} className="border-b border-slate-100">
                    <td className="py-1.5 text-slate-600">
                      {c.label}{c.unit ? ` (${c.unit})` : ""}
                    </td>
                    <td className="py-1.5 text-right font-mono font-bold">{results[c.key] ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : null}

        {/* Conformance box — QCR style, limits pre-filled */}
        {computed && computed.limits.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-xs border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-2 py-1 text-left">Check</th>
                  <th className="border border-slate-300 px-2 py-1">Value</th>
                  <th className="border border-slate-300 px-2 py-1">Permissible Limit</th>
                  <th className="border border-slate-300 px-2 py-1">Conforms (Yes/No)</th>
                </tr>
              </thead>
              <tbody>
                {computed.limits.map((l, i) => (
                  <tr key={i} className={l.pass ? "" : "bg-red-50"}>
                    <td className="border border-slate-300 px-2 py-1">{l.label}</td>
                    <td className="border border-slate-300 px-2 py-1 text-right font-mono font-bold">
                      {l.value === null || l.value === undefined ? "—" : l.value.toFixed(2)}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-slate-600">{l.note || "—"}</td>
                    <td className={`border border-slate-300 px-2 py-1 text-center font-bold ${l.pass ? "text-emerald-600" : "text-red-600"}`}>
                      {l.pass ? "Yes" : "No"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isPMGSY && (
          <div className="mt-3 border border-slate-300 text-xs">
            <p className="text-center font-bold py-1.5 border-b border-slate-300">
              Whether conforms to the prescribed limits: {conforms}
            </p>
            <p className="px-2 py-1.5 text-slate-600">
              If results don't conform to the prescribed limits, non-conformance report will be
              issued by the PIU. Page No. of this register on which NCR copy preserved: …………
              Date of issue: …………
            </p>
          </div>
        )}

        {entry.remarks && (
          <div className="mt-3 text-sm">
            <span className="font-bold">Remarks: </span>{entry.remarks}
          </div>
        )}

        {/* Verdict */}
        <div className="mt-4 text-center border-t-2 border-[#1e3a5f] pt-3">
          <span className={`text-2xl font-black tracking-wide ${statusColor}`}>
            {entry.status.toUpperCase()}
          </span>
          {def?.indicative && (
            <p className="text-xs text-slate-500 mt-1">
              {def.code === "CONC-RH"
                ? "Indicative only — rebound / NDT strength is an estimate from a generic correlation curve. Not for acceptance; calibrate against cubes for the project mix."
                : "Indicative only — record value, not for acceptance."}
            </p>
          )}
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-4 mt-8 text-sm">
          <div className="border-t border-slate-400 pt-1 text-center text-slate-500">
            {isPMGSY ? "Checked by" : "Verified by"}
          </div>
          <div className="border-t border-slate-400 pt-1 text-center text-slate-500">Tested by</div>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div>
      <span className="text-slate-500 text-xs uppercase">{label}: </span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
