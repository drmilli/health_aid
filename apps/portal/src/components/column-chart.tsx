"use client";

import { useEffect, useId, useRef, useState } from "react";
import { naira } from "@/features/sample/data";

/** Named formats: server pages can't pass functions to this client component. */
const formats = { naira, count: (value: number) => value.toLocaleString("en-NG") } as const;
export type ChartFormat = keyof typeof formats;

/**
 * Single-series column chart (dataviz spec): brand-600 columns <= 24px with 4px rounded tops,
 * square at the baseline; hairline solid gridlines; per-column hover/focus tooltip; selective
 * labels (latest and peak only); a table view so no value is gated behind hover.
 * No legend: the panel title names the single series.
 */
export function ColumnChart({ data, format: formatName, label }: { data: { label: string; value: number }[]; format: ChartFormat; label: string }) {
  const format = formats[formatName];
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  // Draw at the container's real width so text and column sizes stay in px, not scaled.
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => entry && setW(Math.max(280, Math.round(entry.contentRect.width))));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const max = Math.max(...data.map((item) => item.value), 1);
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const H = 220, left = 52, bottom = 26, topPad = 18;
  const plotW = W - left - 8, plotH = H - bottom - topPad;
  const band = plotW / data.length;
  const barW = Math.min(24, band - 2);
  const y = (value: number) => topPad + plotH - (value / top) * plotH;
  const peak = data.reduce((best, item, index) => (item.value > data[best]!.value ? index : best), 0);
  const labelled = new Set([peak, data.length - 1]);

  return (
    <div>
      <div ref={box} className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full" role="img" aria-labelledby={`${id}-t`}>
          <title id={`${id}-t`}>{`${label}. ${data.map((item) => `${item.label}: ${format(item.value)}`).join("; ")}`}</title>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={left} x2={W - 8} y1={y(tick)} y2={y(tick)} stroke="#e3ebf1" strokeWidth="1" />
              <text x={left - 8} y={y(tick) + 4} textAnchor="end" className="fill-[#5b6b78] text-[11px]">{compact(tick, format)}</text>
            </g>
          ))}
          {data.map((item, index) => {
            const cx = left + band * index + band / 2;
            const h = Math.max(0, y(0) - y(item.value));
            const r = Math.min(4, h);
            const x0 = cx - barW / 2, y0 = y(item.value);
            const path = `M${x0},${y(0)} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + barW - r} Q${x0 + barW},${y0} ${x0 + barW},${y0 + r} V${y(0)} Z`;
            return (
              <g key={item.label}>
                <rect x={left + band * index} y={topPad} width={band} height={plotH} fill="transparent" tabIndex={0} aria-label={`${item.label}: ${format(item.value)}`}
                  onPointerEnter={() => setActive(index)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} className="cursor-default outline-none" />
                <path d={path} fill="#23719e" opacity={active === null || active === index ? 1 : 0.45} pointerEvents="none" />
                {labelled.has(index) && h > 0 && <text x={cx} y={y0 - 6} textAnchor="middle" className="pointer-events-none fill-[#0f2f44] text-[11px] font-semibold">{format(item.value)}</text>}
                <text x={cx} y={H - 8} textAnchor="middle" className="pointer-events-none fill-[#5b6b78] text-[11px]">{item.label}</text>
              </g>
            );
          })}
        </svg>
        {active !== null && (
          <div role="status" className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-surface px-3 py-2 text-xs shadow-lg ring-1 ring-border" style={{ left: `${((left + band * active + band / 2) / W) * 100}%` }}>
            <span className="block text-sm font-semibold text-brand-900">{format(data[active]!.value)}</span>
            <span className="text-text-muted">{data[active]!.label}</span>
          </div>
        )}
      </div>
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-text-muted hover:text-text">View as table</summary>
        <table className="mt-2 w-full text-left">
          <thead><tr className="text-text-muted"><th scope="col" className="py-1 font-medium">Period</th><th scope="col" className="py-1 text-right font-medium">{label}</th></tr></thead>
          <tbody>{data.map((item) => <tr key={item.label} className="border-t border-border"><td className="py-1">{item.label}</td><td className="py-1 text-right">{format(item.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  );
}

function niceStep(raw: number) {
  const power = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / power;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * power;
}

function compact(value: number, format: (value: number) => string) {
  const text = format(value);
  const shown = Number(text.replace(/[^\d.]/g, ""));
  if (shown >= 1_000_000) return text.replace(/[\d,.]+/, `${+(shown / 1_000_000).toFixed(1)}M`);
  if (shown >= 10_000) return text.replace(/[\d,.]+/, `${+(shown / 1000).toFixed(0)}K`);
  return text;
}
