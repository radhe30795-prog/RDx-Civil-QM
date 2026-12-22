import { useState } from "react";
import { Link } from "wouter";
import { ChevronRight, FlaskConical } from "lucide-react";
import { trpc } from "../lib/trpc";
import { CATEGORIES, getTestsByCategory, getTestDef, type TestCategory } from "../../../shared/testDefinitions";
import { useSpecMode } from "../lib/specMode";
import { isFreeTest } from "../../../shared/plan";
import { ProBadge, AdBanner } from "../components/ProGate";

const CAT_ICONS: Record<string, string> = {
  Soil: "🟤",
  Aggregate: "🪨",
  Bitumen: "🛢️",
  "Bituminous Mix": "🛣️",
  Concrete: "🧱",
  Cement: "🏗️",
  Steel: "🔩",
};

export default function TestsPage() {
  const [specMode] = useSpecMode();
  const [cat, setCat] = useState<TestCategory | "All">("All");
  const [search, setSearch] = useState("");
  const { data: masters, isLoading } = trpc.testMasters.list.useQuery(
    cat === "All" ? {} : { category: cat }
  );

  const shownAll =
    masters && masters.length > 0
      ? masters
      : cat === "All"
      ? CATEGORIES.flatMap((c) => getTestsByCategory(c)).map((d) => ({
          code: d.code, name: d.name, category: d.category, isCode: d.isCode,
        }))
      : getTestsByCategory(cat as TestCategory).map((d) => ({
          code: d.code, name: d.name, category: d.category, isCode: d.isCode,
        }));

  const shown = shownAll.filter((t: any) =>
    !search || (t.name + " " + (t.isCode || "")).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <FlaskConical size={20} /> {specMode} Tests
      </h2>
      <p className="text-xs text-slate-500 -mt-2">
        {specMode === "PMGSY"
          ? "PMGSY section — rural roads (MoRD) specifications. Sieve analysis opens with PMGSY gradings."
          : "MoRTH section — highway specifications. Sieve analysis opens with MoRTH gradings."}
      </p>

      <input className="qm-input" placeholder="Search test name / IS code"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      {/* Category chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-print -mx-1 px-1">
        {(["All", ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c as any)}
            className={`shrink-0 px-3 py-2 rounded-full text-sm font-semibold whitespace-nowrap border-2 ${
              cat === c
                ? "bg-[#142B4A] text-white border-[#142B4A]"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {c === "All" ? "All" : `${CAT_ICONS[c] || ""} ${c}`}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-sm text-slate-500">Loading…</p>}

      <div className="space-y-2">
        {shown.map((t: any) => (
          <Link key={t.code} href={`/entry/${t.code}`}>
            <div className="qm-card flex items-center justify-between cursor-pointer active:bg-slate-50">
              <div>
                <div className="font-semibold text-sm">
                  {t.name}
                  {!isFreeTest(t.code) && <span className="ml-2 align-middle"><ProBadge /></span>}
                  {specMode === "PMGSY" && getTestDef(t.code)?.qcrForms && (
                    <span className="ml-2 text-[10px] font-bold bg-[#142B4A] text-white px-1.5 py-0.5 rounded-full align-middle">
                      QCR {getTestDef(t.code)!.qcrForms!.join(" / ")}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">
                  {t.category} • {t.isCode}
                </div>
              </div>
              <ChevronRight size={20} className="text-slate-400" />
            </div>
          </Link>
        ))}
      </div>
      <AdBanner />
    </div>
  );
}
