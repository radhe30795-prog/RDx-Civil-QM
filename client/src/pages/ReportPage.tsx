import { Printer, Camera } from "lucide-react";
import { trpc } from "../lib/trpc";
import { getTestDef, computeTest } from "../../../shared/testDefinitions";
import QcrSheet from "../components/QcrSheet";
import { downloadSheetsPdf } from "../lib/downloadPdf";

/** Printable test report — QCR register format with graphs where required. */
export default function ReportPage({ id }: { id: string }) {
  const { data, isLoading } = trpc.entries.get.useQuery({ id: parseInt(id) });

  if (isLoading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!data) return <p className="text-red-600">Record not found.</p>;

  const { entry, master, project } = data as any;
  const def = master?.code ? getTestDef(master.code) : undefined;
  if (!def) return <p className="text-red-600">Test definition not found.</p>;
  const inputs = entry.inputs || {};
  const computed = computeTest(def, inputs);
  const section: string = inputs.spec_section || "MoRTH";
  const isPMGSY = section === "PMGSY";
  const layerName: string = entry.layer || section;
  const formNo = !isPMGSY ? undefined
    : /wmm|wbm/i.test(layerName) ? "GB-2"
    : /gsb|sub-?base/i.test(layerName) ? "SB-1"
    : /bitum|\bBT\b|MSS|PMC|seal/i.test(layerName) ? "BL-8"
    : def.qcrForms?.[0];

  return (
    <div className="space-y-3">
      <button className="qm-btn qm-btn-primary no-print w-full" onClick={async () => {
        try { await downloadSheetsPdf("RDx-Test-Report.pdf"); }
        catch { const b=(window as any).RDxPrint; if (b && b.print) b.print(); else window.print(); }
      }}>
        <Printer size={18} /> Download PDF
      </button>
      <a href={`/photos/${project?.id ?? ""}`} className="qm-btn qm-btn-accent no-print w-full">
        <Camera size={18} /> SQM / NQM Photo Sheet (this project)
      </a>

      <QcrSheet
        def={def}
        formNo={formNo}
        road={[project?.name, entry.chainage].filter(Boolean).join(" — ")}
        sampleNo={entry.sampleId || `#${entry.id}`}
        date={entry.testDate}
        layer={layerName}
        inputs={inputs}
        result={computed}
        siteName={inputs.site_name}
        testedBy={entry.testedBy}
        witnessBy={entry.witnessBy}
      />

      {(entry.materialSource || entry.testedBy || entry.witnessBy || entry.remarks) && (
        <div className="qm-card text-sm space-y-1 no-print">
          {entry.materialSource && <p><span className="text-slate-500">Material source: </span>{entry.materialSource}</p>}
          {entry.testedBy && <p><span className="text-slate-500">Tested by: </span>{entry.testedBy}</p>}
          {entry.witnessBy && <p><span className="text-slate-500">Witnessed by: </span>{entry.witnessBy}</p>}
          {entry.remarks && <p><span className="text-slate-500">Remarks: </span>{entry.remarks}</p>}
        </div>
      )}
    </div>
  );
}
