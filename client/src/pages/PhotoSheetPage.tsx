import { useState } from "react";
import { Printer } from "lucide-react";
import { trpc } from "../lib/trpc";
import { CRUST_LAYERS } from "../../../shared/inspection";

/**
 * SQM / NQM photo sheet — printable. Lists inspection checks (with their
 * photos) for a project, optionally filtered by segment / layer.
 * Print → Save as PDF is the PDF export (no heavy PDF library added).
 */
export default function PhotoSheetPage({ projectId }: { projectId: string }) {
  const [segmentId, setSegmentId] = useState("");
  const [layer, setLayer] = useState("");
  const [photosOnly, setPhotosOnly] = useState(true);

  const { data, isLoading } = trpc.inspection.photoSheet.useQuery({
    projectId: parseInt(projectId),
    segmentId: segmentId ? parseInt(segmentId) : undefined,
    layer: layer || undefined,
    photosOnly,
  });

  if (isLoading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (!data?.project) return <p className="text-red-600">Project not found.</p>;

  const totalChecks = data.segments.reduce((a: number, s: any) => a + s.checks.length, 0);
  const totalPhotos = data.segments.reduce(
    (a: number, s: any) => a + s.checks.reduce((b: number, c: any) => b + (c.photos || []).length, 0),
    0
  );

  return (
    <div className="space-y-3">
      <div className="no-print space-y-3">
        <button className="qm-btn qm-btn-primary w-full" onClick={() => { const b=(window as any).RDxPrint; if (b && b.print) b.print(); else window.print(); }}>
          <Printer size={18} /> Print / Save as PDF
        </button>
        <div className="qm-card space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="qm-label">Segment</label>
              <select className="qm-input" value={segmentId} onChange={(e) => setSegmentId(e.target.value)}>
                <option value="">All segments</option>
                {data.segments.map((s: any) => (
                  <option key={s.segment.id} value={s.segment.id}>{s.segment.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="qm-label">Layer</label>
              <select className="qm-input" value={layer} onChange={(e) => setLayer(e.target.value)}>
                <option value="">All layers</option>
                {CRUST_LAYERS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={photosOnly} onChange={(e) => setPhotosOnly(e.target.checked)} />
            Only checks with photos
          </label>
        </div>
      </div>

      <div className="qm-card">
        <div className="text-center border-b-2 border-[#1e3a5f] pb-3 mb-3">
          <h1 className="text-xl font-bold text-[#1e3a5f]">RDx Civil QM</h1>
          <p className="text-xs text-slate-500">SQM / NQM Inspection Photo Sheet</p>
          <h2 className="text-base font-bold mt-2">{data.project.name}</h2>
          <p className="text-xs text-slate-500">
            {data.project.client ? `${data.project.client} • ` : ""}
            {totalChecks} checks • {totalPhotos} photos • {new Date().toISOString().slice(0, 10)}
          </p>
        </div>

        {data.segments.map((s: any) => (
          <div key={s.segment.id} className="mb-4">
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mb-2">
              {s.segment.name}
              {s.segment.roadName ? ` — ${s.segment.roadName}` : ""}
            </h3>
            {s.checks.length === 0 && (
              <p className="text-sm text-slate-400">No checks match this filter.</p>
            )}
            {s.checks.map((c: any) => (
              <div key={c.id} className="border border-slate-200 rounded-lg p-3 mb-3 break-inside-avoid">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm">{c.layer} — {c.item}</span>
                    <span className={`ml-2 text-xs font-bold ${c.result === "Pass" ? "text-emerald-600" : c.result === "Fail" ? "text-red-600" : "text-slate-500"}`}>
                      {c.result.toUpperCase()}
                    </span>
                    <div className="text-xs text-slate-500">
                      {c.checkDate}
                      {c.measuredValue ? ` • ${c.measuredValue}${c.unit ? ` ${c.unit}` : ""}` : ""}
                      {c.checkedBy ? ` • Checked by ${c.checkedBy}` : ""}
                    </div>
                    {c.remarks && <div className="text-xs text-slate-600 mt-1">{c.remarks}</div>}
                  </div>
                </div>
                {(c.photos || []).length > 0 ? (
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {(c.photos as string[]).map((p, i) => (
                      <img key={i} src={p} alt={`${c.item} photo ${i + 1}`} className="w-full rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 mt-2">No photo attached.</p>
                )}
              </div>
            ))}
          </div>
        ))}

        <div className="grid grid-cols-2 gap-4 mt-8 text-sm">
          <div className="border-t border-slate-400 pt-1 text-center text-slate-500">Inspected by</div>
          <div className="border-t border-slate-400 pt-1 text-center text-slate-500">Verified by (SQM / NQM)</div>
        </div>
      </div>
    </div>
  );
}
