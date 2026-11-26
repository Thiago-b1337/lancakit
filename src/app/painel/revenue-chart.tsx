"use client";

import { useState } from "react";
import { formatBRL, formatBRLCompact, formatShortDate, type DayPoint } from "@/lib/dashboard";

const W = 720;
const H = 220;
const PAD = { top: 12, right: 8, bottom: 24, left: 56 };
const GAP = 2; // espaço entre barras (cor da superfície)
const RADIUS = 4;

/** Topo arredondado só nas pontas de dado; base reta, ancorada no eixo. */
function barPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(RADIUS, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

function niceMax(value: number) {
  if (value <= 0) return 100;
  const pow = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= value / 3)! * pow;
  return Math.ceil(value / step) * step;
}

export function RevenueChart({ data }: { data: DayPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.revenueCents)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / data.length;
  const barW = Math.max(1, slot - GAP);
  const ticks = [0, max / 2, max];
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const hovered = active === null ? null : data[active];

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex items-baseline justify-between gap-4">
        <span className="font-medium">Faturamento por dia</span>
        <span className="text-xs text-[var(--text-muted)]">últimos {data.length} dias</span>
      </figcaption>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label="Gráfico de barras do faturamento diário. Os valores estão na tabela a seguir."
          onMouseLeave={() => setActive(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-[var(--grid)]" />
              <text
                x={PAD.left - 8}
                y={y(t)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-[var(--text-muted)] text-[11px] tabular-nums"
              >
                {formatBRLCompact(t)}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const x = PAD.left + i * slot + GAP / 2;
            const h = (d.revenueCents / max) * innerH;
            return (
              <g key={d.day}>
                {h > 0 ? (
                  <path
                    d={barPath(x, y(d.revenueCents), barW, h)}
                    className={`fill-[var(--series-1)] transition-opacity ${active !== null && active !== i ? "opacity-40" : ""}`}
                  />
                ) : null}
                {/* Alvo de hover do tamanho da coluna inteira, maior que a barra. */}
                <rect
                  x={PAD.left + i * slot}
                  y={PAD.top}
                  width={slot}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setActive(i)}
                />
                {i % 5 === data.length % 5 || i === data.length - 1 ? (
                  <text
                    x={x + barW / 2}
                    y={H - 6}
                    textAnchor="middle"
                    className="fill-[var(--text-muted)] text-[11px] tabular-nums"
                  >
                    {formatShortDate(d.day)}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>

        {hovered && active !== null ? (
          <div
            role="status"
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md dark:border-zinc-700 dark:bg-zinc-900"
            style={{ left: `${((PAD.left + (active + 0.5) * slot) / W) * 100}%` }}
          >
            <p className="font-medium">{formatShortDate(hovered.day)}</p>
            <p className="tabular-nums">{formatBRL(hovered.revenueCents)}</p>
            <p className="text-[var(--text-muted)] tabular-nums">
              {hovered.orders} {hovered.orders === 1 ? "venda" : "vendas"}
            </p>
          </div>
        ) : null}
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-[var(--text-muted)]">Ver como tabela</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead className="text-[var(--text-muted)]">
            <tr>
              <th className="py-1 font-normal">Dia</th>
              <th className="py-1 text-right font-normal">Faturamento</th>
              <th className="py-1 text-right font-normal">Vendas</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day} className="border-t border-zinc-100 dark:border-zinc-800">
                <td className="py-1">{formatShortDate(d.day)}</td>
                <td className="py-1 text-right">{formatBRL(d.revenueCents)}</td>
                <td className="py-1 text-right">{d.orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
