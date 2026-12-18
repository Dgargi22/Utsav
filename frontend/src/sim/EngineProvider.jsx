import { createContext, useContext, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { SimulationEngine } from './engine/SimulationEngine.js';
import { createRealtimeRunner } from './engine/RealtimeRunner.js';
import { getVenue } from '../venues/registry.js';
import { selectClosedEdges } from '../features/simulation/simulationSlice.js';

const EngineContext = createContext(null);
export const useEngine = () => useContext(EngineContext);

/** Owns one engine per festival and mirrors low-frequency Redux control state into it. */
export function EngineProvider({ festivalId, children }) {
  const venue = getVenue(festivalId);
  const value = useMemo(() => {
    if (!venue) return null;
    const engine = new SimulationEngine(venue);
    return { venue, engine, graph: engine.graph };
  }, [venue]);
  const status = useSelector((s) => s.simulation.status);
  const speed = useSelector((s) => s.simulation.speed);
  const visitorCount = useSelector((s) => s.simulation.visitorCount);
  const routingMode = useSelector((s) => s.simulation.routingMode);
  const scenario = useSelector((s) => s.simulation.scenario);
  const closed = useSelector(selectClosedEdges(festivalId));

  useEffect(() => {
    if (!value) return undefined;
    const runner = createRealtimeRunner(value.engine);
    runner.start();
    return () => { runner.stop(); value.engine.dispose(); };
  }, [value]);
  useEffect(() => {
    if (!value) return;
    if (status === 'running') value.engine.start();
    else if (status === 'paused') value.engine.pause();
    else value.engine.reset();
  }, [value, status]);
  useEffect(() => { value?.engine.setClosedEdges(closed); }, [value, closed]);
  useEffect(() => { if (value) value.engine.setSpeed(speed); }, [value, speed]);
  useEffect(() => {
    if (!value) return;
    value.engine.setVisitorCount(visitorCount);
    value.engine.setRoutingMode(routingMode);
    value.engine.setScenario(scenario);
    value.engine.reset();
  }, [value, visitorCount, routingMode, scenario]);

  return <EngineContext.Provider value={value}>{children}</EngineContext.Provider>;
}
