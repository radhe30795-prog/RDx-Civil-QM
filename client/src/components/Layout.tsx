import { Link, useLocation } from "wouter";
import { LayoutDashboard, FlaskConical, ClipboardList, FolderKanban, WifiOff, Calculator, Package, Users, LogOut, ChevronDown, ClipboardCheck, FileStack, MoreHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { pendingCount } from "../lib/offlineDb";
import { useAuth } from "../lib/auth";
import { useSpecMode, type SpecMode } from "../lib/specMode";

const TABS = [
  { path: "/", label: "Home", icon: LayoutDashboard },
  { path: "/tests", label: "Tests", icon: FlaskConical },
  { path: "/inspection", label: "Inspect", icon: ClipboardCheck, FileStack, MoreHorizontal, X },
  { path: "/planner", label: "Planner", icon: Calculator },
  { path: "/qcr-sheets", label: "QCR", icon: FileStack },
  { path: "/calculator", label: "Calc", icon: Package },
  { path: "/register", label: "Register", icon: ClipboardList },
  { path: "/projects", label: "Projects", icon: FolderKanban },
];

const ADMIN_TAB = { path: "/users", label: "Users", icon: Users };

export default function Layout({ children }: { children: React.ReactNode }) {
  const [loc, navigate] = useLocation();
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const [specMode, setSpecMode] = useSpecMode();

  const allTabs = user?.role === "admin" ? [...TABS, ADMIN_TAB] : TABS;
  const mainTabs = allTabs.slice(0, 4);
  const moreTabs = allTabs.slice(4);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const upd = () => {
      setOnline(navigator.onLine);
      pendingCount().then(setPending).catch(() => {});
    };
    upd();
    window.addEventListener("online", upd);
    window.addEventListener("offline", upd);
    const t = setInterval(upd, 10000);
    return () => {
      window.removeEventListener("online", upd);
      window.removeEventListener("offline", upd);
      clearInterval(t);
    };
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function handleLogout() {
    setMenuOpen(false);
    await logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-slate-100 print:max-w-none print:bg-white">
      {/* Header */}
      <header className="no-print sticky top-0 z-10 bg-[#142B4A] text-white px-4 py-3 shadow">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg leading-tight">RDx Civil QM</h1>
            <p className="text-[11px] text-slate-300">Quality Control &amp; Lab Testing</p>
            {/* Specification section switch: PMGSY | MoRTH */}
            <div className="flex mt-2 bg-white/15 rounded-full p-0.5 w-fit">
              {(["PMGSY", "MoRTH"] as SpecMode[]).map((sec) => (
                <button
                  key={sec}
                  onClick={() => setSpecMode(sec)}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    specMode === sec ? "bg-amber-500 text-[#142B4A]" : "text-white"
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!online && (
              <span className="flex items-center gap-1 text-xs bg-amber-500 text-black px-2 py-1 rounded-full font-semibold">
                <WifiOff size={12} /> Offline
              </span>
            )}
            {pending > 0 && (
              <span className="text-xs bg-white text-[#142B4A] px-2 py-1 rounded-full font-bold">
                {pending} queued
              </span>
            )}
            {/* User menu */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-1 bg-white/15 hover:bg-white/25 rounded-full pl-1 pr-2 py-1"
              >
                <span className="w-7 h-7 rounded-full bg-amber-500 text-[#142B4A] flex items-center justify-center text-sm font-bold">
                  {(user?.name || "U").charAt(0).toUpperCase()}
                </span>
                <ChevronDown size={14} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 text-slate-800 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <div className="font-bold text-sm truncate">{user?.name}</div>
                    <div className="text-xs text-slate-500">@{user?.username} · {user?.role === "admin" ? "Admin" : "User"}</div>
                  </div>
                  {user?.role === "admin" && (
                    <Link href="/users">
                      <span
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50 cursor-pointer"
                      >
                        <Users size={15} /> Manage Users
                      </span>
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 px-3 py-3 pb-24 print:p-0">{children}</main>

      {/* Bottom nav: 4 main + More */}
      {moreOpen && (
        <div className="no-print fixed inset-0 z-20 bg-black/40" onClick={() => setMoreOpen(false)}>
          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white rounded-t-2xl p-4 pb-8"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-[#142B4A]">More</span>
              <button onClick={() => setMoreOpen(false)} aria-label="Close"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {moreTabs.map(({ path, label, icon: Icon }) => (
                <Link key={path} href={path}>
                  <span onClick={() => setMoreOpen(false)}
                    className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Icon size={24} className="text-[#142B4A]" />{label}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      <nav className="no-print fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] z-10"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <div className="grid grid-cols-5">
          {mainTabs.map(({ path, label, icon: Icon }) => {
            const active = loc === path || (path !== "/" && loc.startsWith(path));
            return (
              <Link key={path} href={path}>
                <span className={`flex flex-col items-center py-2 text-[11px] font-medium cursor-pointer ${active ? "text-[#142B4A]" : "text-slate-400"}`}>
                  <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                  {label}
                  {active && <span className="mt-0.5 h-1 w-8 rounded-full bg-amber-500" />}
                </span>
              </Link>
            );
          })}
          <button onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center py-2 text-[11px] font-medium ${moreTabs.some((t) => loc.startsWith(t.path)) ? "text-[#142B4A]" : "text-slate-400"}`}>
            <MoreHorizontal size={22} />
            More
            {moreTabs.some((t) => loc.startsWith(t.path)) && <span className="mt-0.5 h-1 w-8 rounded-full bg-amber-500" />}
          </button>
        </div>
      </nav>
    </div>
  );
}
