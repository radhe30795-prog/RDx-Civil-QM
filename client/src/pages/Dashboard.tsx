import { Link, useLocation } from "wouter";
import { FlaskConical, CheckCircle2, XCircle, Clock, Plus, RefreshCw, Route, Landmark, FolderKanban, ClipboardList, FileStack } from "lucide-react";
import { trpc } from "../lib/trpc";
import { getPendingEntries, removePendingEntry } from "../lib/offlineDb";
import { useEffect, useRef, useState } from "react";
import { useSpecMode, type SpecMode } from "../lib/specMode";

const SECTIONS: { mode: SpecMode; title: string; sub: string; icon: typeof Route }[] = [
  { mode: "PMGSY", title: "PMGSY Section", sub: "Rural Roads — MoRD specifications", icon: Route },
  { mode: "MoRTH", title: "MoRTH Section", sub: "Highways — MoRTH specifications", icon: Landmark },
];

export default function Dashboard() {
  const [, navigate] = useLocation();
  const [specMode, setSpecMode] = useSpecMode();
  const { data: stats, refetch, isLoading } = trpc.dashboard.stats.useQuery({});
  const { data: projects } = trpc.projects.list.useQuery();
  const { data: recent } = trpc.entries.list.useQuery({ limit: 5 });
  const createEntry = trpc.entries.create.useMutation();
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const syncingRef = useRef(false);
  const syncOffline = async (auto = false) => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    if (!auto) setSyncMsg("");
    try {
      const pending = await getPendingEntries();
      if (pending.length === 0) {
        if (!auto) setSyncMsg("No queued entries.");
        return;
      }
      let ok = 0, fail = 0;
      for (const p of pending) {
        try {
          await createEntry.mutateAsync(p.payload as any);
          await removePendingEntry(p.id!);
          ok++;
        } catch {
          fail++;
        }
      }
      setSyncMsg(
        fail === 0
          ? `Synced ${ok} queued ${ok === 1 ? "entry" : "entries"} — report now in Register.`
          : `Synced ${ok}, failed ${fail} — failed entries are still queued on this phone.`
      );
      refetch();
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  };

  // Queued entries must not sit forgotten: sync on Home open and
  // whenever connectivity returns.
  useEffect(() => {
    if (navigator.onLine) void syncOffline(true);
    const onOnline = () => void syncOffline(true);
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-3">
      {/* Current section (switch from header toggle) */}
      <div className="qm-card !p-3 flex items-center gap-3 border-l-4 !border-l-amber-500">
        {specMode === "PMGSY" ? <Route size={22} className="text-[#142B4A]" /> : <Landmark size={22} className="text-[#142B4A]" />}
        <div>
          <div className="font-bold text-[15px]">{specMode} Section</div>
          <div className="text-xs text-slate-500">
            {specMode === "PMGSY" ? "Rural Roads — MoRD specifications" : "Highways — MoRTH specifications"}
          </div>
        </div>
        <span className="ml-auto text-[11px] font-bold text-amber-700">● Current</span>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3">
        <button className="qm-card text-left" onClick={() => navigate("/register")}>
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <FlaskConical size={14} /> Total tests
          </div>
          <div className="text-2xl font-bold mt-1">{isLoading ? "…" : stats?.total ?? 0}</div>
        </button>
        <button className="qm-card text-left" onClick={() => navigate("/projects")}>
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <FolderKanban size={14} /> Total Projects / Sites
          </div>
          <div className="text-2xl font-bold mt-1 text-[#142B4A]">{(projects || []).length}</div>
        </button>
        <button className="qm-card text-left" onClick={() => navigate("/register?status=Pending")}>
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <Clock size={14} /> Pending
          </div>
          <div className="text-2xl font-bold mt-1 text-orange-500">{stats?.pending ?? 0}</div>
        </button>
        <div className="qm-card">
          <div className="text-slate-500 text-xs font-semibold uppercase">Pass %</div>
          <div className="text-2xl font-bold mt-1 text-emerald-600">
            {isLoading ? "…" : `${stats?.passPct ?? 0}%`}
          </div>
        </div>
        <button className="qm-card text-left" onClick={() => navigate("/register?status=Pass")}>
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <CheckCircle2 size={14} /> Passed
          </div>
          <div className="text-2xl font-bold mt-1 text-emerald-600">{stats?.pass ?? 0}</div>
        </button>
        <button className="qm-card text-left" onClick={() => navigate("/register?status=Fail")}>
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <XCircle size={14} /> Failed
          </div>
          <div className="text-2xl font-bold mt-1 text-red-600">{stats?.fail ?? 0}</div>
        </button>
      </div>

      {(stats?.pending ?? 0) > 0 && (
        <div className="qm-card flex items-center gap-2 text-amber-800 bg-amber-50 border border-amber-200">
          <Clock size={18} />
          <span className="text-sm font-semibold">{stats?.pending} test(s) pending completion</span>
        </div>
      )}

      {/* Sync offline queue */}
      <button
        className="qm-btn w-full !min-h-0 !py-2 text-sm bg-white border-2 border-slate-200 text-slate-700"
        onClick={() => void syncOffline()}
        disabled={syncing}
      >
        <RefreshCw size={18} className={syncing ? "animate-spin" : ""} />
        {syncing ? "Syncing…" : "Sync offline entries"}
      </button>
      {syncMsg && <p className="text-center text-sm text-slate-600">{syncMsg}</p>}

      {/* Category breakdown */}
      <div className="qm-card">
        <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600 mb-2">
          By category
        </h3>
        <div className="space-y-2">
          {(stats?.byCategory || []).map((c: any) => (
            <button key={c.category} className="flex w-full items-center justify-between text-sm py-1" onClick={() => navigate(`/register?category=${encodeURIComponent(c.category)}`)}>
              <span className="font-medium">{c.category}</span>
              <span className="text-slate-500">
                <span className="text-emerald-600 font-bold">{c.pass}</span>
                {" / "}
                <span className="text-red-600 font-bold">{c.fail}</span>
                <span className="text-slate-400"> / {c.total}</span>
              </span>
            </button>
          ))}
          {(stats?.byCategory || []).length === 0 && (
            <p className="text-sm text-slate-400">No tests recorded yet.</p>
          )}
        </div>
      </div>

      {/* Recent test records */}
      <div className="qm-card">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-bold text-sm uppercase tracking-wide text-slate-600">Recent Test Records</h3>
          <button className="text-xs font-bold text-[#2563EB]" onClick={() => navigate("/register")}>View All</button>
        </div>
        <div className="space-y-2">
          {(recent || []).map((r: any) => (
            <button key={r.id} className="flex w-full items-center justify-between text-left text-sm py-1"
              onClick={() => navigate(`/report/${r.id}`)}>
              <span>
                <span className="font-semibold block">{r.master?.name || r.testCode}</span>
                <span className="text-xs text-slate-500">{r.sampleId || ""} {r.chainage || ""} {r.testDate || ""}</span>
              </span>
              <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${r.status === "Pass" ? "bg-emerald-100 text-emerald-700" : r.status === "Fail" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"}`}>
                {(r.status || "Pending").toUpperCase()}
              </span>
            </button>
          ))}
          {(recent || []).length === 0 && <p className="text-sm text-slate-400">No tests recorded yet.</p>}
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/projects"><span className="qm-btn qm-btn-primary w-full cursor-pointer"><Plus size={18} /> Add New Site</span></Link>
        <Link href="/tests"><span className="qm-btn w-full cursor-pointer bg-[#2563EB] text-white"><FlaskConical size={18} /> Enter New Test</span></Link>
        <Link href="/register"><span className="qm-btn w-full cursor-pointer bg-white border-2 border-slate-200 text-slate-700"><ClipboardList size={18} /> Test Register</span></Link>
        <Link href="/qcr-sheets"><span className="qm-btn qm-btn-accent w-full cursor-pointer"><FileStack size={18} /> Generate QCR</span></Link>
      </div>

      {(projects || []).length === 0 && (
        <div className="qm-card border-2 border-dashed border-slate-300 text-center">
          <p className="text-sm text-slate-600 mb-2">No projects yet — create one to start testing.</p>
          <Link href="/projects">
            <span className="qm-btn qm-btn-primary cursor-pointer">Add Project</span>
          </Link>
        </div>
      )}
    </div>
  );
}
