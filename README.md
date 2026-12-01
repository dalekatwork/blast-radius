# Blast Radius

A cloud outage simulator that runs fully in the browser, with no server and no internet connection. You are on call for a live system. Small faults spread through retries, timeouts and overloaded dependencies, and you have to find the cause and stop the spread before the error budget runs out.

Built with React, TypeScript, Tailwind and Vite.

## Run

```
npm install
npm run dev
```

Then open http://localhost:5173/.

## Current state

- A fixed system of six parts: a load balancer, three API servers, a cache and a database
- Traffic flows top to bottom twice a second, with random variation around a level you set with a slider
- Each part has a capacity, and anything above it becomes errors
- Cache misses (20%) go to the database, and every request goes there if the cache is down
- Click a part to break or repair it; its border turns green, amber, red or grey
- User error rate with a 1% SLO line and a 60-second chart
- Uses `Math.random` for traffic, so runs are not repeatable
- No queues, latency, timeouts or retries, so failures do not cascade on their own yet

## Planned

- A seeded discrete event simulation with queues, latency distributions, timeouts and retries
- Regions, zones, message queues and replicated databases
- Circuit breakers, rate limits, health checks and autoscaling
- A fault injector and incident library, from bad deploys to full region loss
- Metrics, logs, traces, alerts and error budgets
- A small infrastructure-as-code language with plan, diff and apply
- An incident console with player actions, replay, post-mortems and scoring
- A dev panel opened with `?dev`

## Licence

MIT
