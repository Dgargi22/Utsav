import { VenueGraph } from '../graph/VenueGraph.js';

/**
 * Authoritative simulation core. Knows nothing about React, Redux or rendering.
 * Agent update logic (Dijkstra routing, congestion, surges) plugs into step() in later phases.
 * Agent state is struct-of-arrays so it can be handed to Canvas or Unity without copying into Redux.
 */
export class SimulationEngine {
  constructor(venue, { maxAgents = 5000 } = {}) {
    this.venue = venue;
    this.graph = new VenueGraph(venue);
    this.maxAgents = maxAgents;
    this.agents = {
      count: 0,
      x: new Float32Array(maxAgents),
      z: new Float32Array(maxAgents),
      heading: new Float32Array(maxAgents),
      state: new Uint8Array(maxAgents),
    };
    this.status = 'idle'; // idle | running | paused
    this.time = 0;
    this.speed = 1;
    this._listeners = new Set();
    this._frame = { time: 0, status: 'idle', agentCount: 0, agents: this.agents, pathways: this.graph.getPathwayStates() };
  }

  start() { if (this.status !== 'running') { this.status = 'running'; this._emit('status'); } }
  pause() { if (this.status === 'running') { this.status = 'paused'; this._emit('status'); } }
  reset() {
    this.time = 0;
    this.agents.count = 0;
    this.status = 'idle';
    this._emit('status');
  }
  setSpeed(s) { this.speed = s; }
  setClosedEdges(ids) { this.graph.setClosedEdges(ids); this._emit('pathways'); }

  step(dt) {
    if (this.status !== 'running') return;
    this.time += dt * this.speed;
    // Agent movement, routing and congestion updates are added here in a later phase.
  }

  getFrame() {
    const f = this._frame;
    f.time = this.time;
    f.status = this.status;
    f.agentCount = this.agents.count;
    f.pathways = this.graph.getPathwayStates();
    return f;
  }

  subscribe(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
  _emit(type) { for (const fn of this._listeners) fn(type, this); }
  dispose() { this._listeners.clear(); }
}
