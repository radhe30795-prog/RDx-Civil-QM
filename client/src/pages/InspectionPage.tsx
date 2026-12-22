import { useMemo, useState } from "react";
import { Camera, ClipboardCheck, Plus, Trash2, X, Printer } from "lucide-react";
import { trpc } from "../lib/trpc";
import {
  CRUST_LAYERS,
  LAYER_CHECK_ITEMS,
  TYPICAL_THICKNESS_MM,
  REFERENCE_DOCS,
  type CrustLayer,
} from "../../../shared/inspection";

/**
 * Inspection workflow (DigiQM pattern, original RDx):
 * Project → Road Segment → Crust provision vs progress → layer-wise
 * photo checklist. Online-first: segments/provisions/checks live in the
 * server database (the offline queue covers lab test entries only).
 */

async function compressPhoto(file: File): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
    im.onerror = reject;
    im.src = url;
  });
  const max = 900;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

export default function InspectionPage() {
  const { data: projects } = trpc.projects.list.useQuery();
  const [projectId, setProjectId] = useState("");
  const [segmentId, setSegmentId] = useState<number | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [segForm, setSegForm] = useState({ name: "", roadName: "", chainageFrom: "", chainageTo: "" });

  const { data: segments, refetch: refetchSegs } = trpc.inspection.listSegments.useQuery(
    { projectId: parseInt(projectId) },
    { enabled: !!projectId }
  );
  const createSeg = trpc.inspection.createSegment.useMutation();
  const deleteSeg = trpc.inspection.deleteSegment.useMutation();

  const saveSegment = async () => {
    if (!projectId || !segForm.name.trim()) return;
    const r = await createSeg.mutateAsync({ projectId: parseInt(projectId), ...segForm });
    setSegForm({ name: "", roadName: "", chainageFrom: "", chainageTo: "" });
    setShowNew(false);
    await refetchSegs();
    setSegmentId(r.id);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-black text-[#142B4A] flex items-center gap-2">
          <ClipboardCheck size={20} /> Inspection
        </h2>
        <p className="text-xs text-slate-500">
          Project → road segment → crust provision vs progress → layer-wise photo checklist.
          Needs connection — the offline queue covers lab test entries only.
        </p>
      </div>

      {/* Project picker */}
      <div className="qm-card space-y-3">
        <label className="qm-label">Project *</label>
        <select className="qm-input" value={projectId}
          onChange={(e) => { setProjectId(e.target.value); setSegmentId(null); }}>
          <option value="">Select project…</option>
          {(projects || []).map((p: any) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      {projectId && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600">Road segments</h3>
            <button className="qm-btn qm-btn-primary !min-h-0 !py-2" onClick={() => setShowNew(true)}>
              <Plus size={18} /> New segment
            </button>
          </div>
          <div className="space-y-2">
            {(segments || []).map((s: any) => (
              <div key={s.id}
                className={`qm-card flex items-start justify-between gap-2 cursor-pointer ${segmentId === s.id ? "ring-2 ring-[#142B4A]" : ""}`}
                onClick={() => setSegmentId(s.id)}>
                <div>
                  <div className="font-bold">{s.name}</div>
                  <div className="text-xs text-slate-500">
                    {[s.roadName, s.chainageFrom && s.chainageTo ? `${s.chainageFrom} – ${s.chainageTo}` : ""].filter(Boolean).join(" • ")}
                  </div>
                </div>
                <button className="text-red-500 p-2" onClick={async (e) => {
                  e.stopPropagation();
                  if (confirm(`Delete segment "${s.name}" and its checks?`)) {
                    await deleteSeg.mutateAsync({ id: s.id });
                    if (segmentId === s.id) setSegmentId(null);
                    refetchSegs();
                  }
                }}>
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
            {(segments || []).length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">No segments yet — add the first one.</p>
            )}
          </div>
        </>
      )}

      {segmentId && <SegmentDetail key={segmentId} segmentId={segmentId} projectId={parseInt(projectId)} />}

      {/* Reference docs — on-demand links only, nothing bundled */}
      <div className="qm-card space-y-2">
        <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600">Reference documents</h3>
        <p className="text-xs text-slate-500">Opened on demand from the publisher — not downloaded with the app.</p>
        {REFERENCE_DOCS.map((d) => (
          <a key={d.label} href={d.url} target="_blank" rel="noreferrer"
            className="block text-sm text-[#142B4A] underline underline-offset-2">
            {d.label} <span className="text-slate-400 no-underline">({d.source})</span>
          </a>
        ))}
      </div>

      {showNew && (
        <div className="fixed inset-0 bg-black/50 z-20 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-4 space-y-3 pb-8">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">New road segment</h3>
              <button onClick={() => setShowNew(false)} className="p-2"><X size={20} /></button>
            </div>
            <div>
              <label className="qm-label">Segment name *</label>
              <input className="qm-input" value={segForm.name}
                onChange={(e) => setSegForm({ ...segForm, name: e.target.value })}
                placeholder="e.g. Km 0+000 – 1+000" />
            </div>
            <div>
              <label className="qm-label">Road name</label>
              <input className="qm-input" value={segForm.roadName}
                onChange={(e) => setSegForm({ ...segForm, roadName: e.target.value })}
                placeholder="e.g. Bhithuwa – Ghurwa" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="qm-label">Chainage from</label>
                <input className="qm-input" value={segForm.chainageFrom}
                  onChange={(e) => setSegForm({ ...segForm, chainageFrom: e.target.value })}
                  placeholder="0+000" />
              </div>
              <div>
                <label className="qm-label">Chainage to</label>
                <input className="qm-input" value={segForm.chainageTo}
                  onChange={(e) => setSegForm({ ...segForm, chainageTo: e.target.value })}
                  placeholder="1+000" />
              </div>
            </div>
            <button className="qm-btn qm-btn-primary w-full" onClick={saveSegment}
              disabled={createSeg.isPending || !segForm.name.trim()}>
              {createSeg.isPending ? "Saving…" : "Save Segment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SegmentDetail({ segmentId, projectId }: { segmentId: number; projectId: number }) {
  const { data, refetch, isLoading } = trpc.inspection.getSegment.useQuery({ id: segmentId });
  const setProv = trpc.inspection.setProvisions.useMutation();
  const addCheck = trpc.inspection.addCheck.useMutation();
  const deleteCheck = trpc.inspection.deleteCheck.useMutation();

  const [provisions, setProvisions] = useState<Record<string, { thickness: string; width: string; remarks: string }>>({});
  const [provInit, setProvInit] = useState(false);
  const [layer, setLayer] = useState<CrustLayer>("Subgrade");
  const [check, setCheck] = useState({
    item: LAYER_CHECK_ITEMS["Subgrade"][0],
    result: "Pass" as "Pass" | "Fail" | "N/A",
    measuredValue: "", unit: "", remarks: "", checkedBy: "",
    checkDate: new Date().toISOString().slice(0, 10),
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [msg, setMsg] = useState("");

  // Initialise the provision editor from saved provisions once.
  if (data && !provInit) {
    const init: Record<string, { thickness: string; width: string; remarks: string }> = {};
    for (const l of CRUST_LAYERS) {
      const saved = (data.provisions as any[]).find((p) => p.layer === l);
      init[l] = {
        thickness: saved?.designThicknessMm != null ? String(saved.designThicknessMm) : String(TYPICAL_THICKNESS_MM[l]),
        width: saved?.designWidthM != null ? String(saved.designWidthM) : "",
        remarks: saved?.remarks || "",
      };
    }
    setProvisions(init);
    setProvInit(true);
  }

  const checks = useMemo(() => (data?.checks || []) as any[], [data]);
  const progress = useMemo(() => {
    const out: Record<string, { provided: boolean; checks: number; pass: number; fail: number }> = {};
    for (const l of CRUST_LAYERS) {
      const prov = (data?.provisions as any[] || []).find((p) => p.layer === l);
      const lc = checks.filter((c) => c.layer === l);
      out[l] = {
        provided: !!prov,
        checks: lc.length,
        pass: lc.filter((c) => c.result === "Pass").length,
        fail: lc.filter((c) => c.result === "Fail").length,
      };
    }
    return out;
  }, [data, checks]);

  if (isLoading) return <p className="text-sm text-slate-500">Loading segment…</p>;
  if (!data) return <p className="text-red-600">Segment not found.</p>;

  const saveProvisions = async () => {
    const list = CRUST_LAYERS.filter((l) => provisions[l]?.thickness?.trim() || provisions[l]?.width?.trim() || provisions[l]?.remarks?.trim())
      .map((l) => ({
        layer: l,
        designThicknessMm: provisions[l].thickness ? parseInt(provisions[l].thickness) : undefined,
        designWidthM: provisions[l].width ? parseFloat(provisions[l].width) : undefined,
        remarks: provisions[l].remarks || undefined,
      }));
    await setProv.mutateAsync({ segmentId, provisions: list });
    setMsg(`Crust provision saved (${list.length} layers).`);
    refetch();
  };

  const onPhoto = async (files: FileList | null) => {
    if (!files) return;
    setPhotoBusy(true);
    try {
      const next: string[] = [];
      for (const f of Array.from(files).slice(0, 3 - photos.length)) {
        next.push(await compressPhoto(f));
      }
      setPhotos([...photos, ...next]);
    } finally {
      setPhotoBusy(false);
    }
  };

  const saveCheck = async () => {
    await addCheck.mutateAsync({
      segmentId,
      layer,
      checkDate: check.checkDate,
      item: check.item,
      result: check.result,
      measuredValue: check.measuredValue || undefined,
      unit: check.unit || undefined,
      remarks: check.remarks || undefined,
      photos: photos.length ? photos : undefined,
      checkedBy: check.checkedBy || undefined,
    });
    setPhotos([]);
    setCheck({ ...check, measuredValue: "", remarks: "" });
    setMsg("Check saved.");
    refetch();
  };

  const items = LAYER_CHECK_ITEMS[layer];

  return (
    <div className="space-y-4">
      {/* Crust provision vs progress */}
      <div className="qm-card space-y-3">
        <h3 className="font-bold text-sm uppercase tracking-wide text-slate-700">Crust — provision vs progress</h3>
        {CRUST_LAYERS.map((l) => (
          <div key={l} className="border-b border-slate-100 pb-2 last:border-0">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm">{l}</span>
              <span className="text-xs text-slate-500">
                {progress[l].provided ? "Provided" : "Not provided"} • {progress[l].checks} checks
                {progress[l].fail > 0 && <span className="text-red-600 font-bold"> • {progress[l].fail} fail</span>}
                {progress[l].pass > 0 && <span className="text-emerald-600"> • {progress[l].pass} pass</span>}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div>
                <label className="qm-label">Design thickness (mm)</label>
                <input className="qm-input" type="number" inputMode="decimal"
                  value={provisions[l]?.thickness ?? ""}
                  onChange={(e) => setProvisions({ ...provisions, [l]: { ...provisions[l], thickness: e.target.value } })}
                  placeholder={String(TYPICAL_THICKNESS_MM[l])} />
              </div>
              <div>
                <label className="qm-label">Design width (m)</label>
                <input className="qm-input" type="number" inputMode="decimal" step="any"
                  value={provisions[l]?.width ?? ""}
                  onChange={(e) => setProvisions({ ...provisions, [l]: { ...provisions[l], width: e.target.value } })}
                  placeholder="e.g. 3.75" />
              </div>
            </div>
          </div>
        ))}
        <button className="qm-btn qm-btn-primary w-full" onClick={saveProvisions} disabled={setProv.isPending}>
          {setProv.isPending ? "Saving…" : "Save Crust Provision"}
        </button>
      </div>

      {/* Add a layer check */}
      <div className="qm-card space-y-3">
        <h3 className="font-bold text-sm uppercase tracking-wide text-slate-700">Add layer check</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="qm-label">Layer *</label>
            <select className="qm-input" value={layer}
              onChange={(e) => {
                const l = e.target.value as CrustLayer;
                setLayer(l);
                setCheck((c) => ({ ...c, item: LAYER_CHECK_ITEMS[l][0] }));
              }}>
              {CRUST_LAYERS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="qm-label">Date *</label>
            <input type="date" className="qm-input" value={check.checkDate}
              onChange={(e) => setCheck({ ...check, checkDate: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="qm-label">Check item *</label>
          <select className="qm-input" value={check.item}
            onChange={(e) => setCheck({ ...check, item: e.target.value })}>
            {items.map((it) => <option key={it} value={it}>{it}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="qm-label">Result *</label>
            <select className="qm-input" value={check.result}
              onChange={(e) => setCheck({ ...check, result: e.target.value as any })}>
              <option>Pass</option><option>Fail</option><option>N/A</option>
            </select>
          </div>
          <div>
            <label className="qm-label">Measured</label>
            <input className="qm-input" inputMode="decimal" value={check.measuredValue}
              onChange={(e) => setCheck({ ...check, measuredValue: e.target.value })}
              placeholder="e.g. 198" />
          </div>
          <div>
            <label className="qm-label">Unit</label>
            <input className="qm-input" value={check.unit}
              onChange={(e) => setCheck({ ...check, unit: e.target.value })}
              placeholder="mm / m / %" />
          </div>
        </div>
        <div>
          <label className="qm-label">Checked by</label>
          <input className="qm-input" value={check.checkedBy}
            onChange={(e) => setCheck({ ...check, checkedBy: e.target.value })} />
        </div>
        <div>
          <label className="qm-label">Remarks</label>
          <textarea className="qm-input" rows={2} value={check.remarks}
            onChange={(e) => setCheck({ ...check, remarks: e.target.value })} />
        </div>
        <div>
          <label className="qm-label">Photos (max 3, downscaled on device)</label>
          <label className="qm-btn w-full border-2 border-dashed border-slate-300 text-slate-600 cursor-pointer">
            <Camera size={18} /> {photoBusy ? "Processing…" : photos.length ? `${photos.length} photo(s) — add more` : "Take / choose photo"}
            <input type="file" accept="image/*" capture="environment" multiple hidden
              onChange={(e) => { onPhoto(e.target.files); e.target.value = ""; }} />
          </label>
          {photos.length > 0 && (
            <div className="flex gap-2 mt-2">
              {photos.map((p, i) => (
                <div key={i} className="relative">
                  <img src={p} alt={`photo ${i + 1}`} className="w-20 h-20 object-cover rounded-lg" />
                  <button className="absolute -top-1 -right-1 bg-red-600 text-white rounded-full w-5 h-5 text-xs"
                    onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>×</button>
                </div>
              ))}
            </div>
          )}
        </div>
        <button className="qm-btn qm-btn-primary w-full" onClick={saveCheck} disabled={addCheck.isPending}>
          {addCheck.isPending ? "Saving…" : "Save Check"}
        </button>
        {msg && <p className="text-center text-sm font-semibold text-slate-700">{msg}</p>}
      </div>

      {/* Checks list */}
      <div className="qm-card space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm uppercase tracking-wide text-slate-700">Checks ({checks.length})</h3>
          <a href={`/photos/${projectId}`} className="text-sm text-[#142B4A] underline flex items-center gap-1">
            <Printer size={14} /> Photo sheet
          </a>
        </div>
        {checks.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No checks yet.</p>}
        {checks.map((c: any) => (
          <div key={c.id} className="border-b border-slate-100 pb-2 last:border-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-semibold text-sm">{c.layer} — {c.item}</span>
                <span className={`ml-2 text-xs font-bold ${c.result === "Pass" ? "text-emerald-600" : c.result === "Fail" ? "text-red-600" : "text-slate-500"}`}>
                  {c.result.toUpperCase()}
                </span>
                <div className="text-xs text-slate-500">
                  {c.checkDate}
                  {c.measuredValue ? ` • ${c.measuredValue}${c.unit ? ` ${c.unit}` : ""}` : ""}
                  {c.checkedBy ? ` • ${c.checkedBy}` : ""}
                </div>
                {c.remarks && <div className="text-xs text-slate-600 mt-0.5">{c.remarks}</div>}
              </div>
              <button className="text-red-500 p-1" onClick={async () => {
                if (confirm("Delete this check?")) {
                  await deleteCheck.mutateAsync({ id: c.id });
                  refetch();
                }
              }}>
                <Trash2 size={16} />
              </button>
            </div>
            {(c.photos || []).length > 0 && (
              <div className="flex gap-2 mt-1">
                {(c.photos as string[]).map((p, i) => (
                  <img key={i} src={p} alt={`check photo ${i + 1}`} className="w-20 h-20 object-cover rounded-lg" />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
