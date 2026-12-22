import { Link } from "wouter";
import { trpc } from "../lib/trpc";

export default function ProjectDetailsPage({ id }: { id: number }) {
  const { data: projects } = trpc.projects.list.useQuery();
  const { data: entries } = trpc.entries.list.useQuery({ projectId: id, limit: 300 });
  const p: any = (projects || []).find((x: any) => x.id === id);
  if (!p) return <p className="text-sm text-slate-500">Loading project…</p>;
  const pe = entries || [];
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold">{p.name}</h2>
      <div className="qm-card">
        <h3 className="font-bold text-sm uppercase text-slate-600 mb-2">Project Overview</h3>
        <div className="text-sm space-y-1">
          <div>Package: <b>{p.packageNo || "—"}</b></div>
          <div>Client: <b>{p.client || "—"}</b></div>
          <div>Location: <b>{p.location || "—"}</b></div>
          <div>Total Tests: <b>{pe.length}</b> • Pass <b className="text-emerald-600">{pe.filter((e:any)=>e.status==="Pass").length}</b> • Fail <b className="text-red-600">{pe.filter((e:any)=>e.status==="Fail").length}</b> • Pending <b className="text-orange-500">{pe.filter((e:any)=>e.status==="Pending").length}</b></div>
          <div>Last Testing Date: <b>{pe.length ? String(pe[0].testDate||"").slice(0,10) : "No tests recorded yet"}</b></div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/register"><span className="qm-btn qm-btn-primary w-full cursor-pointer">Test Records</span></Link>
        <Link href="/qcr-sheets"><span className="qm-btn qm-btn-accent w-full cursor-pointer">QCR Reports</span></Link>
        <Link href="/inspection"><span className="qm-btn w-full cursor-pointer bg-white border-2 border-slate-200">Inspection</span></Link>
        <Link href="/tests"><span className="qm-btn w-full cursor-pointer bg-[#2563EB] text-white">New Test</span></Link>
      </div>
      <div className="qm-card">
        <h3 className="font-bold text-sm uppercase text-slate-600 mb-2">Recent Test Records</h3>
        {pe.length === 0 && <p className="text-sm text-slate-400">No tests recorded yet.</p>}
        {pe.slice(0, 10).map((e: any) => (
          <Link key={e.id} href={`/report/${e.id}`}>
            <div className="flex justify-between py-2 border-b border-slate-100 text-sm cursor-pointer">
              <span>{e.master?.name || e.testCode} • {e.sampleId}</span>
              <span className={e.status === "Pass" ? "text-emerald-600 font-bold" : e.status === "Fail" ? "text-red-600 font-bold" : "text-orange-500 font-bold"}>{e.status}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
