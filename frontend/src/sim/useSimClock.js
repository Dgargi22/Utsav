import { useEffect, useState } from 'react';

/** Samples engine time ~2x/second into local component state (never Redux). */
export function useSimClock(engine, intervalMs = 500) {
  const [snap, setSnap] = useState({ time: 0, agentCount: 0, metrics: null });
  useEffect(() => {
    const id = setInterval(() => setSnap({ time: engine.time, agentCount: engine.agents.count, metrics: engine.getMetrics() }), intervalMs);
    return () => clearInterval(id);
  }, [engine, intervalMs]);
  return snap;
}
