import type { ReactNode } from "react";
import { Crown, Lock } from "lucide-react";
import { useAuth } from "../lib/auth";
import { isProUser, PRO_PRICE } from "../../../shared/plan";

export function useIsPro(): boolean {
  const { user } = useAuth();
  return isProUser(user);
}

export function ProUpsell({ feature }: { feature: string }) {
  return (
    <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 text-center space-y-2">
      <Crown className="mx-auto text-amber-600" size={32} />
      <h3 className="font-bold text-lg">RDx Civil QM Pro</h3>
      <p className="text-sm text-slate-600">
        {feature} is available in Pro. Gradation and Compaction tests stay free.
      </p>
      <p className="font-bold">₹{PRO_PRICE.monthly}/month &nbsp;•&nbsp; ₹{PRO_PRICE.yearly}/year</p>
      <p className="text-xs text-slate-500">
        Pro unlocks all 54 tests, QCR sheets, Abstract, Test Planner, Consumption Statement and Inspection — with no ads.
      </p>
    </div>
  );
}

export function ProGate({ feature, children }: { feature: string; children: ReactNode }) {
  const pro = useIsPro();
  if (!pro) return <ProUpsell feature={feature} />;
  return <>{children}</>;
}

export function ProBadge() {
  return (
    <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5">
      <Lock size={10} /> PRO
    </span>
  );
}

/** Ad banner slot — free users only, screens only. Never rendered in print/PDF. */
export function AdBanner() {
  const pro = useIsPro();
  if (pro) return null;
  return (
    <div className="no-print mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 py-2 text-center text-[11px] text-slate-400">
      Advertisement
    </div>
  );
}
