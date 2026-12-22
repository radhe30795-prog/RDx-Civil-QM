import { useMemo, useState } from "react";
import { CheckCircle2, XCircle, Clock, Info } from "lucide-react";
import {
  TestDefinition,
  computeTest,
  isFieldRequired,
  visibleFields,
  visibleCalcs,
} from "../../../shared/testDefinitions";
import { presetsForSection } from "../../../shared/gradationPresets";

interface Props {
  def: TestDefinition;
  initialInputs?: Record<string, string>;
  onSubmit: (inputs: Record<string, string>) => Promise<void> | void;
  submitLabel?: string;
  submitting?: boolean;
}

/** Dynamic test entry form: renders fields from definition, live calcs + pass/fail. */
export default function TestForm({ def, initialInputs, onSubmit, submitLabel, submitting }: Props) {
  const [inputs, setInputs] = useState<Record<string, string>>(() => {
    const base: Record<string, string> = {};
    for (const f of def.fields) {
      base[f.key] = initialInputs?.[f.key] ?? f.defaultValue ?? "";
    }
    // Sieve analysis: keep the specification section in sync with the
    // chosen preset (older entries have a preset but no section saved).
    if (def.gradationPresets && base["preset"]) {
      const p = def.gradationPresets.find((x) => x.label === base["preset"]);
      if (p && p.section !== "Both") base["spec_section"] = p.section;
    }
    return base;
  });

  const result = useMemo(() => computeTest(def, inputs), [def, inputs]);

  // Gradation presets: only the sieves in the chosen preset are shown.
  const fields = useMemo(() => visibleFields(def, inputs), [def, inputs]);
  const calcs = useMemo(() => visibleCalcs(def, inputs), [def, inputs]);

  const set = (key: string, val: string) =>
    setInputs((p) => ({ ...p, [key]: val }));

  const statusColor =
    result.status === "Pass"
      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
      : result.status === "Fail"
      ? "bg-red-100 text-red-800 border-red-300"
      : result.status === "Indicative"
      ? "bg-sky-100 text-sky-800 border-sky-300"
      : "bg-amber-100 text-amber-800 border-amber-300";

  return (
    <div className="space-y-4">
      {/* Live status */}
      <div className={`qm-card border-2 ${statusColor} flex items-center gap-3`}>
        {result.status === "Pass" ? (
          <CheckCircle2 size={28} />
        ) : result.status === "Fail" ? (
          <XCircle size={28} />
        ) : result.status === "Indicative" ? (
          <Info size={28} />
        ) : (
          <Clock size={28} />
        )}
        <div>
          <div className="font-bold text-lg">{result.status === "Pending" ? "AWAITING INPUT" : result.status.toUpperCase()}</div>
          <div className="text-xs opacity-80">{def.isCode}</div>
        </div>
      </div>

      {/* Input fields */}
      <div className="qm-card space-y-3">
        <h3 className="font-bold text-sm text-slate-700 uppercase tracking-wide">2. Test Readings</h3>
        {def.gradationPresets && (
          <p className="text-xs text-slate-500">
            Envelope: {(() => {
              const p = def.gradationPresets.find((x) => x.label === inputs["preset"]) || def.gradationPresets[0];
              return p.source;
            })()} — verify against the project specification before acceptance.
          </p>
        )}
        {fields.map((f) => {
          // Sieve analysis: specification section toggle (PMGSY | MoRTH).
          if (f.key === "spec_section" && def.gradationPresets) {
            const section = inputs["spec_section"] === "MoRTH" ? "MoRTH" : "PMGSY";
            return (
              <div key={f.key}>
                <label className="qm-label">Specification</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["PMGSY", "MoRTH"] as const).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      className={`qm-btn ${section === sec ? "qm-btn-primary" : "bg-slate-100 text-slate-700"}`}
                      onClick={() => {
                        const first = presetsForSection(sec).find((p) => p.section === sec);
                        setInputs((p) => ({
                          ...p,
                          spec_section: sec,
                          preset: first ? first.label : p["preset"],
                        }));
                      }}
                    >
                      {sec}
                    </button>
                  ))}
                </div>
              </div>
            );
          }
          return (
          <div key={f.key}>
            <label className="qm-label">
              {f.label}
              {f.unit ? <span className="text-slate-400"> ({f.unit})</span> : null}
              {isFieldRequired(f, inputs) || f.sieveKey ? (
                <span className="text-red-500"> *</span>
              ) : f.requiredWhen ? (
                <span className="text-slate-400 font-normal"> (optional)</span>
              ) : null}
            </label>
            {f.type === "select" ? (
              <select
                className="qm-input"
                value={inputs[f.key] ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
              >
                {(f.key === "preset" && def.gradationPresets
                  ? presetsForSection(inputs["spec_section"] === "MoRTH" ? "MoRTH" : "PMGSY").map((p) => p.label)
                  : f.options || []
                ).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                className="qm-input"
                type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                inputMode={f.type === "number" ? "decimal" : undefined}
                step="any"
                value={inputs[f.key] ?? ""}
                placeholder={f.placeholder}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
          </div>
          );
        })}
      </div>

      {/* Calculated results */}
      <div className="qm-card space-y-2">
        <h3 className="font-bold text-sm text-slate-700 uppercase tracking-wide">3. Calculated Results</h3>
        <div className="divide-y divide-slate-100">
          {calcs.map((c) => (
            <div key={c.key} className="flex justify-between py-2 text-sm">
              <span className="text-slate-600">
                {c.label}
                {c.unit ? <span className="text-slate-400"> ({c.unit})</span> : null}
              </span>
              <span className="font-bold font-mono">{result.formatted[c.key] ?? "—"}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Limits */}
      {result.limits.length > 0 && (
        <div className="qm-card space-y-2">
          <h3 className="font-bold text-sm text-slate-700 uppercase tracking-wide">4. Specification Checks</h3>
          <div className="space-y-2">
            {result.limits.map((l, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 p-2 rounded-lg text-sm ${
                  l.pass ? "bg-emerald-50" : "bg-red-50"
                }`}
              >
                {l.pass ? (
                  <CheckCircle2 size={18} className="text-emerald-600 mt-0.5 shrink-0" />
                ) : (
                  <XCircle size={18} className="text-red-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <div className="font-semibold">{l.label}</div>
                  {l.note && <div className="text-xs text-slate-500">{l.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        className="qm-btn qm-btn-primary w-full sticky bottom-20 z-10 shadow-lg"
        disabled={submitting || result.status === "Pending"}
        onClick={() => onSubmit(inputs)}
      >
        {submitting ? "Saving…" : submitLabel || "Save Test Result"}
      </button>
      {result.status === "Pending" && (
        <p className="text-center text-xs text-amber-700">
          Fill all required readings to enable saving.
        </p>
      )}
    </div>
  );
}
