"use client";

import { useMemo, useState } from "react";

// Rangka Warren: 6 panel, 13 titik buhul, 23 batang (statis tertentu).
const PANELS = 6;
const PANEL_WIDTH = 180;
const LEFT = 60;
const DECK_Y = 270;
const TOP_Y = 90;
const SPAN = PANELS * PANEL_WIDTH;
const LOAD_KN = 100;
const MAX_SAG = 30; // Lendutan dibesarkan agar terlihat.

const NODES = [
  ...Array.from({ length: PANELS + 1 }, (_, i) => ({
    x: LEFT + i * PANEL_WIDTH,
    y: DECK_Y,
  })),
  ...Array.from({ length: PANELS }, (_, i) => ({
    x: LEFT + (i + 0.5) * PANEL_WIDTH,
    y: TOP_Y,
  })),
];

const MEMBERS: [number, number][] = [];
for (let i = 0; i < PANELS; i++) {
  const top = PANELS + 1 + i;
  MEMBERS.push([i, i + 1], [i, top], [top, i + 1]);
  if (i < PANELS - 1) MEMBERS.push([top, top + 1]);
}

function geometry([a, b]: [number, number]) {
  const dx = NODES[b].x - NODES[a].x;
  const dy = NODES[b].y - NODES[a].y;
  const length = Math.hypot(dx, dy);
  return { c: dx / length, s: dy / length, length };
}

/** Metode kekakuan langsung dengan EA = 1. Posisi 0 = tumpuan kiri, 1 = kanan. */
function solve(position: number) {
  const size = NODES.length * 2;
  // Matriks kekakuan, dengan kolom terakhir berisi gaya luar.
  const K = Array.from({ length: size }, () => new Array<number>(size + 1).fill(0));

  for (const member of MEMBERS) {
    const { c, s, length } = geometry(member);
    const dofs = [member[0] * 2, member[0] * 2 + 1, member[1] * 2, member[1] * 2 + 1];
    const v = [-c, -s, c, s];
    dofs.forEach((row, i) =>
      dofs.forEach((col, j) => {
        K[row][col] += (v[i] * v[j]) / length;
      }),
    );
  }

  // Beban di antara dua buhul dibagi menurut jaraknya.
  const panel = Math.min(PANELS - 1, Math.floor(position * PANELS));
  const share = position * PANELS - panel;
  K[panel * 2 + 1][size] += LOAD_KN * (1 - share);
  K[(panel + 1) * 2 + 1][size] += LOAD_KN * share;

  // Tumpuan sendi di kiri (x, y) dan rol di kanan (y).
  for (const fixed of [0, 1, PANELS * 2 + 1]) {
    for (let i = 0; i < size; i++) K[fixed][i] = K[i][fixed] = 0;
    K[fixed][fixed] = 1;
    K[fixed][size] = 0;
  }

  // Eliminasi Gauss-Jordan.
  for (let p = 0; p < size; p++) {
    let best = p;
    for (let r = p + 1; r < size; r++)
      if (Math.abs(K[r][p]) > Math.abs(K[best][p])) best = r;
    [K[p], K[best]] = [K[best], K[p]];
    for (let r = 0; r < size; r++) {
      if (r === p || K[r][p] === 0) continue;
      const factor = K[r][p] / K[p][p];
      for (let col = p; col <= size; col++) K[r][col] -= factor * K[p][col];
    }
  }
  const u = K.map((row, i) => row[size] / row[i]);

  // Positif = tarik, negatif = tekan.
  const forces = MEMBERS.map((member) => {
    const { c, s, length } = geometry(member);
    const [a, b] = member;
    return ((u[b * 2] - u[a * 2]) * c + (u[b * 2 + 1] - u[a * 2 + 1]) * s) / length;
  });
  return { u, forces, panel, share };
}

const CENTER = solve(0.5);
const SAG_SCALE = MAX_SAG / Math.max(...CENTER.u.map(Math.abs));
const MAX_FORCE = Math.max(...CENTER.forces.map(Math.abs));
const kn = (n: number) => `${Math.round(Math.abs(n))} kN`;

export function TrussBridge() {
  const [percent, setPercent] = useState(36);

  const view = useMemo(() => {
    const { u, forces, panel, share } = solve(percent / 100);
    const points = NODES.map((node, i) => ({
      x: +(node.x + u[i * 2] * SAG_SCALE).toFixed(1),
      y: +(node.y + u[i * 2 + 1] * SAG_SCALE).toFixed(1),
    }));
    return {
      points,
      forces,
      loadX: +(LEFT + (percent / 100) * SPAN).toFixed(1),
      loadY: +(points[panel].y * (1 - share) + points[panel + 1].y * share).toFixed(1),
      tension: Math.max(...forces),
      compression: Math.min(...forces),
    };
  }, [percent]);

  function follow(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 1200;
    setPercent(Math.round(Math.max(0, Math.min(1, (x - LEFT) / SPAN)) * 100));
  }

  return (
    <figure>
      <style>{`
        @keyframes truss-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        .truss-member { stroke-dasharray: 1; animation: truss-draw 700ms ease-out both; }
        @media (prefers-reduced-motion: reduce) { .truss-member { animation: none; } }
      `}</style>

      <svg
        viewBox="0 0 1200 350"
        className="block w-full"
        role="img"
        aria-label="Rangka jembatan yang melendut mengikuti posisi beban"
        onPointerMove={follow}
      >
        <line
          x1={LEFT}
          x2={LEFT + SPAN}
          y1={DECK_Y}
          y2={DECK_Y}
          stroke="rgba(255,255,255,0.22)"
          strokeDasharray="4 8"
        />

        {MEMBERS.map(([a, b], i) => {
          const force = view.forces[i];
          const ratio = Math.min(1, Math.abs(force) / MAX_FORCE);
          return (
            <line
              key={i}
              x1={view.points[a].x}
              y1={view.points[a].y}
              x2={view.points[b].x}
              y2={view.points[b].y}
              pathLength={1}
              className="truss-member"
              style={{ animationDelay: `${i * 22}ms` }}
              stroke={ratio < 0.02 ? "#94a3b8" : force > 0 ? "#67e8f9" : "#fbbf24"}
              strokeWidth={+(3 + ratio * 9).toFixed(1)}
            />
          );
        })}

        {view.points.map((point, i) => (
          <circle
            key={i}
            cx={point.x}
            cy={point.y}
            r="7"
            fill="#081018"
            stroke="#e2e8f0"
            strokeWidth="3"
          />
        ))}

        {/* Tumpuan sendi dan rol */}
        <g fill="none" stroke="#e2e8f0" strokeWidth="3">
          <path d={`M${LEFT} ${DECK_Y + 9}l-20 32h40z`} />
          <path d={`M${LEFT - 34} ${DECK_Y + 52}h68`} />
          <circle cx={view.points[PANELS].x} cy={DECK_Y + 25} r="15" />
          <path d={`M${LEFT + SPAN - 34} ${DECK_Y + 52}h68`} />
        </g>

        {/* Beban */}
        <g transform={`translate(${view.loadX} ${view.loadY})`}>
          <path d="M0 -14V-66" stroke="#fff" strokeWidth="5" />
          <path d="M0 -10l-12 -20h24z" fill="#fff" />
        </g>
      </svg>

      <figcaption className="mt-4 grid items-center gap-x-10 gap-y-4 sm:grid-cols-[minmax(0,320px)_1fr]">
        <label className="block text-sm font-medium text-white">
          Geser beban {LOAD_KN} kN
          <input
            type="range"
            min={0}
            max={100}
            value={percent}
            onChange={(e) => setPercent(Number(e.target.value))}
            aria-valuetext={`${percent} persen dari tumpuan kiri`}
            className="mt-1 block h-11 w-full cursor-pointer accent-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
          />
        </label>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm tabular-nums lg:grid-cols-4">
          {[
            { label: "Tarik terbesar", value: kn(view.tension), color: "bg-cyan-300" },
            {
              label: "Tekan terbesar",
              value: kn(view.compression),
              color: "bg-amber-400",
            },
            { label: "Reaksi kiri", value: kn(LOAD_KN * (1 - percent / 100)) },
            { label: "Reaksi kanan", value: kn((LOAD_KN * percent) / 100) },
          ].map((item) => (
            <div key={item.label}>
              <dt className="flex items-center gap-2 text-slate-300">
                {item.color && (
                  <span
                    aria-hidden="true"
                    className={`h-1 w-4 rounded-full ${item.color}`}
                  />
                )}
                {item.label}
              </dt>
              <dd className="mt-0.5 text-base font-semibold text-white">{item.value}</dd>
            </div>
          ))}
        </dl>
      </figcaption>
    </figure>
  );
}
