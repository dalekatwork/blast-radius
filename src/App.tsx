import { useEffect, useState } from "react";
import { EDGES, initialTopology, step, trafficAt, type NodeStats, type SimNode } from "./sim";

const SLO = 0.01; // 99% of requests must succeed

const colour = (err: number, down: boolean) =>
  down ? "#52525b" : err > 0.2 ? "#dc2626" : err > SLO ? "#f59e0b" : "#16a34a";

export default function App() {
  const [nodes, setNodes] = useState<SimNode[]>(initialTopology);
  const [baseRps, setBaseRps] = useState(1200);
  const [stats, setStats] = useState<Record<string, NodeStats>>({});
  const [history, setHistory] = useState<number[]>([]);
  const [rps, setRps] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      const now = trafficAt(baseRps);
      const result = step(nodes, now);
      setRps(now);
      setStats(result.stats);
      setHistory((h) => [...h, result.userErrorRate].slice(-120));
    }, 500);
    return () => clearInterval(id);
  }, [nodes, baseRps]);

  const toggle = (id: string) => setNodes((list) => list.map((n) => (n.id === id ? { ...n, down: !n.down } : n)));
  const pos = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const current = history.at(-1) ?? 0;

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="text-3xl font-bold tracking-tight">Blast Radius</h1>
      <p className="mb-4 text-zinc-400">Click a component to break or repair it. Keep user errors under 1%.</p>

      <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
        <svg viewBox="0 0 720 380" className="w-full rounded border border-zinc-800 bg-zinc-900">
          {EDGES.map(([a, b]) => (
            <line key={a + b} x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y} stroke="#3f3f46" strokeWidth={2} />
          ))}
          {nodes.map((n) => {
            const s = stats[n.id];
            return (
              <g key={n.id} onClick={() => toggle(n.id)} className="cursor-pointer">
                <rect
                  x={n.x - 55}
                  y={n.y - 26}
                  width={110}
                  height={52}
                  rx={8}
                  fill="#18181b"
                  stroke={colour(s?.errorRate ?? 0, n.down)}
                  strokeWidth={3}
                />
                <text x={n.x} y={n.y - 6} textAnchor="middle" fill="#fafafa" fontSize={14} fontFamily="monospace">
                  {n.id}
                </text>
                <text x={n.x} y={n.y + 14} textAnchor="middle" fill="#a1a1aa" fontSize={11} fontFamily="monospace">
                  {n.down ? "DOWN" : `${Math.round(s?.load ?? 0)}/${n.capacity} · ${((s?.errorRate ?? 0) * 100).toFixed(0)}%`}
                </text>
              </g>
            );
          })}
        </svg>

        <aside className="space-y-4 font-mono text-sm">
          <div>
            <p>Traffic {rps} req/s</p>
            <input
              type="range"
              min={200}
              max={3000}
              step={100}
              value={baseRps}
              onChange={(e) => setBaseRps(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <p className={current > SLO ? "text-red-400" : "text-green-400"}>
              User errors {(current * 100).toFixed(1)}% {current > SLO ? "· SLO breached" : "· OK"}
            </p>
            <svg viewBox="0 0 120 40" className="mt-1 h-16 w-full rounded bg-zinc-900">
              <line x1={0} x2={120} y1={40 - SLO * 40 * 10} y2={40 - SLO * 40 * 10} stroke="#3f3f46" />
              <polyline
                fill="none"
                stroke="#f87171"
                points={history.map((v, i) => `${i},${40 - Math.min(1, v * 10) * 40}`).join(" ")}
              />
            </svg>
            <p className="text-xs text-zinc-500">Last 60 seconds, scaled to 10%</p>
          </div>
          <button
            onClick={() => setNodes(initialTopology())}
            className="w-full rounded border border-zinc-700 px-3 py-1"
          >
            Repair everything
          </button>
        </aside>
      </div>
    </main>
  );
}
