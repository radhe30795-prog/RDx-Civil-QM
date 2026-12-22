import { useState } from "react";
import { Plus, Trash2, X, Pencil } from "lucide-react";
import { Link } from "wouter";
import { trpc } from "../lib/trpc";

function peNoTests(p: any, entries: any) {
  const pe = (entries || []).filter((e: any) => e.projectId === p.id);
  return pe.length === 0 ? <div className="text-xs text-slate-400 mt-1">No tests recorded yet</div> : null;
}

export default function ProjectsPage() {
  const { data: projects, refetch, isLoading } = trpc.projects.list.useQuery();
  const { data: entries } = trpc.entries.list.useQuery({ limit: 300 });
  const create = trpc.projects.create.useMutation();
  const update = trpc.projects.update.useMutation();
  const [editId, setEditId] = useState<number | null>(null);
  const remove = trpc.projects.delete.useMutation();
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: "", packageNo: "", client: "", location: "" });

  const save = async () => {
    if (!form.name.trim()) return;
    if (editId) await update.mutateAsync({ ...form, id: editId });
    else await create.mutateAsync(form);
    setEditId(null);
    setForm({ name: "", packageNo: "", client: "", location: "" });
    setShow(false);
    refetch();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Projects</h2>
        <button className="qm-btn qm-btn-primary !min-h-0 !py-2" onClick={() => setShow(true)}>
          <Plus size={18} /> New
        </button>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading…</p>}

      <div className="space-y-2">
        {(projects || []).map((p: any) => (
          <div key={p.id} className="qm-card flex items-start justify-between gap-2">
            <Link href={`/projects/${p.id}`}>
            <div className="cursor-pointer">
              <div className="font-bold">{p.name}</div>
              <div className="text-xs text-slate-500">
                {[p.packageNo, p.client, p.location].filter(Boolean).join(" • ")}
              </div>
              {(() => {
                const pe = (entries || []).filter((e: any) => e.projectId === p.id);
                return (
                  <div className="flex flex-wrap gap-1.5 mt-2 text-[11px] font-bold">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">{pe.length} Tests</span>
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">Pass {pe.filter((e: any) => e.status === "Pass").length}</span>
                    <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded-full">Fail {pe.filter((e: any) => e.status === "Fail").length}</span>
                    <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Pending {pe.filter((e: any) => e.status === "Pending").length}</span>
                    {pe.length > 0 && <span className="text-slate-500 px-1 py-0.5">Last: {String(pe[0]?.testDate || "").slice(0, 10)}</span>}
                  </div>
                );
              })()}
              {peNoTests(p, entries)}
            </div>
            </Link>
            <button className="text-slate-500 p-2" aria-label="Edit project"
              onClick={() => { setEditId(p.id); setForm({ name: p.name||"", packageNo: p.packageNo||"", client: p.client||"", location: p.location||"" }); setShow(true); }}>
              <Pencil size={18} />
            </button>
            <button
              className="text-red-500 p-2"
              onClick={async () => {
                if (confirm(`Delete project "${p.name}"?`)) {
                  await remove.mutateAsync({ id: p.id });
                  refetch();
                }
              }}
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {(projects || []).length === 0 && !isLoading && (
          <div className="qm-card text-center py-8">
            <div className="text-4xl mb-2">📁</div>
            <p className="font-bold">No Projects Added Yet</p>
            <button className="qm-btn qm-btn-primary mt-3" onClick={() => setShow(true)}>Add Your First Project</button>
          </div>
        )}
      </div>

      {show && (
        <div className="fixed inset-0 bg-black/50 z-20 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-4 space-y-3 pb-8">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">New Project</h3>
              <button onClick={() => setShow(false)} className="p-2"><X size={20} /></button>
            </div>
            <div>
              <label className="qm-label">Project name *</label>
              <input className="qm-input" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. PMGSY-IV Batch-I / CG16-201" />
            </div>
            <div>
              <label className="qm-label">Package No.</label>
              <input className="qm-input" value={form.packageNo}
                onChange={(e) => setForm({ ...form, packageNo: e.target.value })}
                placeholder="e.g. CG16-201" />
            </div>
            <div>
              <label className="qm-label">Client</label>
              <input className="qm-input" value={form.client}
                onChange={(e) => setForm({ ...form, client: e.target.value })}
                placeholder="e.g. PMGSY Ambikapur" />
            </div>
            <div>
              <label className="qm-label">Location</label>
              <input className="qm-input" value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Surguja, Chhattisgarh" />
            </div>
            <button className="qm-btn qm-btn-primary w-full" onClick={save}
              disabled={create.isPending}>
              {create.isPending ? "Saving…" : "Save Project"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
