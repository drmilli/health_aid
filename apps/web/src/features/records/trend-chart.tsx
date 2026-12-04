import { dayParts } from "@/features/providers/format";
import type { LabResult } from "./sample";

/** Small accessible line chart for a result's history, with the reference band shaded. */
export function TrendChart({ result, compact }: { result: LabResult; compact?: boolean }) {
  const points = result.points;
  if (points.length < 2) return null;
  const values = points.map((point) => point.value);
  const min = Math.min(...values, result.range.low) * 0.92;
  const max = Math.max(...values, result.range.high) * 1.05;
  const w = 320;
  const h = compact ? 70 : 160;
  const pad = compact ? 6 : 24;
  const x = (index: number) => pad + (index * (w - pad * 2)) / (points.length - 1);
  const y = (value: number) => h - pad - ((value - min) / (max - min)) * (h - pad * 2);
  const path = points.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  const summary = points.map((point) => `${dayParts(point.date).medium}: ${point.value} ${result.unit}`).join("; ");

  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`${result.name} trend. ${summary}. Reference range ${result.range.low}–${result.range.high} ${result.unit}.`}>
        <rect x={pad} width={w - pad * 2} y={y(result.range.high)} height={y(result.range.low) - y(result.range.high)} rx="6" className="fill-success-50" />
        <path d={path} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-brand-600" />
        {points.map((point, index) => (
          <g key={point.date}>
            <circle cx={x(index)} cy={y(point.value)} r={compact ? 3 : 4.5} className="fill-white stroke-brand-600" strokeWidth="2" />
            {!compact && <text x={x(index)} y={y(point.value) - 10} textAnchor="middle" className="fill-brand-900 text-[11px] font-semibold">{point.value}</text>}
          </g>
        ))}
      </svg>
      {!compact && (
        <figcaption className="mt-1 flex justify-between px-1 text-[11px] text-text-muted">
          {points.map((point) => <span key={point.date}>{dayParts(point.date).medium}</span>)}
        </figcaption>
      )}
    </figure>
  );
}
