import type { ReactNode } from "react";

/** Simple print-safe SVG line graph with axes, grid and point markers. */
export interface GraphPoint { x: number; y: number }
export interface GraphProps {
  title: string;
  xLabel: string;
  yLabel: string;
  points: GraphPoint[];
  /** optional second series (e.g. envelope limits) drawn dashed */
  upper?: GraphPoint[];
  lower?: GraphPoint[];
  logX?: boolean;
  markerX?: number;
  markerY?: number;
  markerLabel?: string;
  xTicks?: number[];
  /** monotone smooth curve through points (gradation/compaction style) */
  smooth?: boolean;
  yMin?: number;
  yMax?: number;
}

export function QcrGraph(p: GraphProps) {
  const W = 640, H = 340, L = 64, R = 16, T = 28, B = 48;
  const all = [...p.points, ...(p.upper || []), ...(p.lower || [])];
  if (all.length === 0) return null;
  const xs = all.map((q) => q.x), ys = all.map((q) => q.y);
  let xMin = Math.min(...xs), xMax = Math.max(...xs);
  let yMin = p.yMin ?? Math.min(...ys), yMax = p.yMax ?? Math.max(...ys);
  if (xMin === xMax) { xMin -= 1; xMax += 1; }
  if (yMin === yMax) { yMin -= 1; yMax += 1; }
  const yPad = (yMax - yMin) * 0.12;
  if (p.yMin === undefined) yMin -= yPad;
  if (p.yMax === undefined) yMax += yPad;
  if (!p.logX) { const xPad = (xMax - xMin) * 0.06; xMin -= xPad; xMax += xPad; }

  const sx = (x: number) => {
    const t = p.logX
      ? (Math.log10(x) - Math.log10(xMin)) / (Math.log10(xMax) - Math.log10(xMin))
      : (x - xMin) / (xMax - xMin);
    return L + t * (W - L - R);
  };
  const sy = (y: number) => H - B - ((y - yMin) / (yMax - yMin)) * (H - T - B);
  const line = (pts: GraphPoint[]) => {
    if (!p.smooth || pts.length < 3)
      return pts.map((q, i) => `${i === 0 ? "M" : "L"}${sx(q.x).toFixed(1)},${sy(q.y).toFixed(1)}`).join(" ");
    // Fritsch-Carlson monotone cubic: smooth S-curve, never overshoots points.
    const X = pts.map((q) => sx(q.x)), Y = pts.map((q) => sy(q.y));
    const n = pts.length, d: number[] = [], m: number[] = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i] || 1);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], t = a * a + b * b;
      if (t > 9) { const k = 3 / Math.sqrt(t); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; }
    }
    let path = `M${X[0].toFixed(1)},${Y[0].toFixed(1)}`;
    for (let i = 0; i < n - 1; i++) {
      const h = X[i + 1] - X[i];
      path += ` C${(X[i] + h / 3).toFixed(1)},${(Y[i] + (m[i] * h) / 3).toFixed(1)} ${(X[i + 1] - h / 3).toFixed(1)},${(Y[i + 1] - (m[i + 1] * h) / 3).toFixed(1)} ${X[i + 1].toFixed(1)},${Y[i + 1].toFixed(1)}`;
    }
    return path;
  };

  const yTicks = Array.from({ length: 6 }, (_, i) => yMin + ((yMax - yMin) * i) / 5);
  const xTicks = p.xTicks ?? Array.from({ length: 6 }, (_, i) => xMin + ((xMax - xMin) * i) / 5);
  const fmt = (v: number) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2));

  return (
    <div className="mt-3">
      <p className="text-center text-xs font-bold text-slate-700">{p.title}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full border border-slate-400 bg-white">
        {Array.from({ length: 25 }, (_, i) => L + ((W - L - R) * i) / 24).map((x, i) => (
          <line key={`v${i}`} x1={x} x2={x} y1={T} y2={H - B} stroke={i % 4 === 0 ? "#bbf7d0" : "#ecfdf5"} strokeWidth="1" />
        ))}
        {Array.from({ length: 17 }, (_, i) => T + ((H - T - B) * i) / 16).map((y, i) => (
          <line key={`h${i}`} x1={L} x2={W - R} y1={y} y2={y} stroke={i % 4 === 0 ? "#bbf7d0" : "#ecfdf5"} strokeWidth="1" />
        ))}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={sy(t)} y2={sy(t)} stroke="#e2e8f0" strokeWidth="1" />
            <text x={L - 6} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="#475569">{fmt(t)}</text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <g key={i}>
            <line x1={sx(t)} x2={sx(t)} y1={T} y2={H - B} stroke="#f1f5f9" strokeWidth="1" />
            <text x={sx(t)} y={H - B + 16} textAnchor="middle" fontSize="11" fill="#475569">{fmt(t)}</text>
          </g>
        ))}
        <line x1={L} x2={L} y1={T} y2={H - B} stroke="#334155" strokeWidth="1.5" />
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#334155" strokeWidth="1.5" />
        {p.upper && p.lower && (
          <path
            d={`${line(p.upper)} ${[...p.lower].reverse().map((q) => `L${sx(q.x).toFixed(1)},${sy(q.y).toFixed(1)}`).join(" ")} Z`}
            fill="#1e3a5f" fillOpacity="0.07" stroke="none"
          />
        )}
        {p.upper && <path d={line(p.upper)} fill="none" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 4" />}
        {p.lower && <path d={line(p.lower)} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 4" />}
        {p.markerX !== undefined && (
          <line x1={sx(p.markerX)} x2={sx(p.markerX)} y1={T} y2={H - B} stroke="#b45309" strokeWidth="1.2" strokeDasharray="4 3" />
        )}
        {p.markerY !== undefined && (
          <line x1={L} x2={W - R} y1={sy(p.markerY)} y2={sy(p.markerY)} stroke="#b45309" strokeWidth="1.2" strokeDasharray="4 3" />
        )}
        <path d={line(p.points)} fill="none" stroke="#1e3a5f" strokeWidth="2.2" />
        {p.points.map((q, i) => (
          <circle key={i} cx={sx(q.x)} cy={sy(q.y)} r="4" fill="#fff" stroke="#1e3a5f" strokeWidth="2" />
        ))}
        {p.markerLabel && p.markerX !== undefined && p.markerY !== undefined && (
          <text x={sx(p.markerX) + 8} y={sy(p.markerY) - 8} fontSize="12" fontWeight="bold" fill="#92400e">
            {p.markerLabel}
          </text>
        )}
        <text x={(L + W - R) / 2} y={H - 8} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#334155">
          {p.xLabel}
        </text>
        <text
          x={16} y={(T + H - B) / 2} textAnchor="middle" fontSize="12" fontWeight="bold" fill="#334155"
          transform={`rotate(-90 16 ${(T + H - B) / 2})`}
        >
          {p.yLabel}
        </text>
      </svg>
    </div>
  );
}

export function QcrTable({ head, children }: { head: ReactNode; children: ReactNode }) {
  return (
    <table className="w-full text-xs border-2 border-black mt-2">
      <thead>
        <tr>{head}</tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

export const th = "border border-black px-1.5 py-1.5 text-center font-bold bg-slate-100";
export const td = "border border-black px-1.5 py-1.5";
export const tdc = "border border-black px-1.5 py-1.5 text-center font-mono";
