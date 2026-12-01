// A very simple steady-state model of a small system. Each tick, traffic flows top to bottom.
// No queues, no latency, no retries, no timeouts yet, so outages cannot cascade on their own.

export type NodeKind = "lb" | "api" | "cache" | "db";

export interface SimNode {
  id: string;
  kind: NodeKind;
  x: number;
  y: number;
  capacity: number; // requests per second it can serve
  down: boolean;
}

export interface NodeStats {
  load: number;
  errorRate: number;
}

export function initialTopology(): SimNode[] {
  return [
    { id: "lb", kind: "lb", x: 360, y: 60, capacity: 5000, down: false },
    { id: "api-1", kind: "api", x: 200, y: 180, capacity: 600, down: false },
    { id: "api-2", kind: "api", x: 360, y: 180, capacity: 600, down: false },
    { id: "api-3", kind: "api", x: 520, y: 180, capacity: 600, down: false },
    { id: "cache", kind: "cache", x: 260, y: 310, capacity: 3000, down: false },
    { id: "db", kind: "db", x: 460, y: 310, capacity: 700, down: false },
  ];
}

export const EDGES: [string, string][] = [
  ["lb", "api-1"],
  ["lb", "api-2"],
  ["lb", "api-3"],
  ["api-1", "cache"],
  ["api-2", "cache"],
  ["api-3", "cache"],
  ["api-1", "db"],
  ["api-2", "db"],
  ["api-3", "db"],
];

const CACHE_MISS = 0.2;

const overloadErrors = (load: number, capacity: number) => (load <= capacity ? 0 : 1 - capacity / load);

// Traffic varies randomly around the base rate (Math.random, not seeded).
export function trafficAt(base: number) {
  return Math.round(base * (0.85 + Math.random() * 0.3));
}

export function step(nodes: SimNode[], rps: number) {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const stats: Record<string, NodeStats> = {};

  const lb = byId["lb"];
  const apis = nodes.filter((n) => n.kind === "api");
  const healthy = apis.filter((n) => !n.down);
  const lbErr = lb.down ? 1 : overloadErrors(rps, lb.capacity);
  stats.lb = { load: rps, errorRate: lbErr };
  const passed = rps * (1 - lbErr);

  const perApi = healthy.length ? passed / healthy.length : 0;
  const cache = byId["cache"];
  const db = byId["db"];
  const cacheLoad = cache.down ? 0 : passed;
  const cacheErr = cache.down ? 1 : overloadErrors(cacheLoad, cache.capacity);
  stats.cache = { load: cacheLoad, errorRate: cacheErr };

  // Misses and cache failures all go to the database.
  const dbLoad = passed * (CACHE_MISS + (1 - CACHE_MISS) * cacheErr);
  const dbErr = db.down ? 1 : overloadErrors(dbLoad, db.capacity);
  stats.db = { load: dbLoad, errorRate: dbErr };

  // Share of requests that needed the db and failed there.
  const dependencyErr = (CACHE_MISS + (1 - CACHE_MISS) * cacheErr) * dbErr;

  for (const a of apis) {
    if (a.down) {
      stats[a.id] = { load: 0, errorRate: 1 };
      continue;
    }
    const own = overloadErrors(perApi, a.capacity);
    stats[a.id] = { load: perApi, errorRate: 1 - (1 - own) * (1 - dependencyErr) };
  }

  const served = healthy.reduce((s, a) => s + perApi * (1 - stats[a.id].errorRate), 0);
  const userErrorRate = rps ? 1 - served / rps : 0;
  return { stats, userErrorRate };
}
