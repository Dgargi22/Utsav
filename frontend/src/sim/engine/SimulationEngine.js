import { VenueGraph } from '../graph/VenueGraph.js';
import { findRoute } from '../routing/findRoute.js';

const FIXED_DT = 0.1;
const STATE = { waiting: 0, walking: 1, dwell: 2, queue: 3, exited: 4 };

function randomSeed(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDemand(venue, { count = 100, seed = 42, duration = 300, scenario = 'none' } = {}) {
  const random = randomSeed(seed);
  const attractions = venue.attractions.filter((a) => a.popularity > 0);
  const totalPopularity = attractions.reduce((sum, a) => sum + a.popularity, 0);
  const demand = [];
  for (let i = 0; i < Math.min(200, Math.max(50, count)); i++) {
    let pick = random() * totalPopularity;
    let destination = attractions[0];
    for (const a of attractions) {
      pick -= a.popularity;
      if (pick <= 0) { destination = a; break; }
    }
    if (scenario === 'tree-crowding' && i >= count * 0.45) {
      destination = attractions.find((a) => a.type === 'tree') || destination;
    }
    if (scenario === 'food-queue' && i >= count * 0.4) {
      destination = attractions.find((a) => a.type === 'food_court' || a.type === 'food_stalls') || destination;
    }
    if (scenario === 'countdown-surge' && i >= count * 0.55) {
      destination = attractions.find((a) => a.type === 'stage' || a.type === 'countdown_stage') || destination;
    }
    let arrival = random() * duration;
    if (scenario === 'countdown-surge' && i >= count * 0.55) arrival = 120 + random() * 20;
    if (scenario === 'exit-surge' && i >= count * 0.7) arrival = 220 + random() * 15;
    demand.push({
      id: i,
      arrival,
      destinationNodeId: destination.nodeId,
      speed: venue.defaults.freeWalkSpeedMps * (0.82 + random() * 0.36),
      dwell: destination.dwellSeconds.min + random() * (destination.dwellSeconds.max - destination.dwellSeconds.min),
      accessible: random() > 0.24,
    });
  }
  return demand;
}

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
    this.status = 'idle';
    this.time = 0;
    this.speed = 1;
    this.seed = 42;
    this.visitorCount = 100;
    this.duration = 300;
    this.routingMode = 'baseline';
    this.scenario = 'none';
    this.accessibleOnly = false;
    this.demand = [];
    this.routes = [];
    this.routeIndex = new Uint16Array(maxAgents);
    this.routeTarget = new Uint16Array(maxAgents);
    this.arrivals = new Float32Array(maxAgents);
    this.walkSpeeds = new Float32Array(maxAgents);
    this.dwellRemaining = new Float32Array(maxAgents);
    this.rerouteAt = new Float32Array(maxAgents);
    this.phase = new Uint8Array(maxAgents);
    this.agentEdge = new Int16Array(maxAgents);
    this.agentEdge.fill(-1);
    this.waitTotal = new Float32Array(maxAgents);
    this.nodeOccupancy = new Map();
    this.edgeOccupancy = new Map();
    this.edgeQueue = new Map();
    this.nodeQueue = new Map();
    this._accumulator = 0;
    this._listeners = new Set();
    this._metrics = this._emptyMetrics();
    this._frame = { time: 0, status: 'idle', agentCount: 0, agents: this.agents, pathways: [], queues: [] };
  }

  _emptyMetrics() {
    return { arrived: 0, completed: 0, missed: 0, queued: 0, waitSeconds: 0, travelSeconds: 0, maxQueue: 0, peakOccupancy: 0 };
  }

  setSeed(seed) { this.seed = seed; }
  setVisitorCount(count) { this.visitorCount = Math.min(200, Math.max(50, count)); }
  setDuration(duration) { this.duration = Math.max(60, duration); }
  setRoutingMode(mode) { this.routingMode = mode === 'congestion' ? 'congestion' : 'baseline'; }
  setScenario(scenario) { this.scenario = scenario; }
  setAccessibleOnly(value) { this.accessibleOnly = value; }
  setDemand(demand) { this.demand = demand; }

  configure(options = {}) {
    if (options.visitorCount !== undefined) this.setVisitorCount(options.visitorCount);
    if (options.duration !== undefined) this.setDuration(options.duration);
    if (options.seed !== undefined) this.setSeed(options.seed);
    if (options.routingMode !== undefined) this.setRoutingMode(options.routingMode);
    if (options.scenario !== undefined) this.setScenario(options.scenario);
    if (options.accessibleOnly !== undefined) this.setAccessibleOnly(options.accessibleOnly);
  }

  start() {
    if (this.status !== 'running') {
      if (this.status === 'idle' && this.demand.length === 0) this._buildDemand();
      this.status = 'running';
      this._emit('status');
    }
  }

  pause() {
    if (this.status === 'running') { this.status = 'paused'; this._emit('status'); }
  }

  reset() {
    this.time = 0;
    this._accumulator = 0;
    this.agents.count = 0;
    this.status = 'idle';
    this.routes = [];
    this.nodeOccupancy.clear();
    this.edgeOccupancy.clear();
    this.edgeQueue.clear();
    this.nodeQueue.clear();
    this.agentEdge.fill(-1);
    this._metrics = this._emptyMetrics();
    this._buildDemand();
    this._emit('status');
  }

  setSpeed(s) { this.speed = Math.max(0.25, s); }
  setClosedEdges(ids) { this.graph.setClosedEdges(ids); this._emit('pathways'); }

  _buildDemand() {
    this.demand = createDemand(this.venue, {
      count: this.visitorCount, seed: this.seed, duration: this.duration, scenario: this.scenario,
    });
  }

  step(dt) {
    if (this.status !== 'running') return;
    this._accumulator += Math.min(0.25, dt) * this.speed;
    while (this._accumulator >= FIXED_DT) {
      this._update(FIXED_DT);
      this._accumulator -= FIXED_DT;
    }
  }

  runFor(seconds) {
    this.start();
    const steps = Math.ceil(seconds / FIXED_DT);
    for (let i = 0; i < steps; i++) this._update(FIXED_DT);
    this.status = 'paused';
    return this.getMetrics();
  }

  _update(dt) {
    this.time += dt;
    for (let i = 0; i < this.demand.length; i++) {
      if (this.agents.state[i] === STATE.waiting && this.demand[i].arrival <= this.time) this._arrive(i);
    }
    for (let i = 0; i < this.agents.count; i++) {
      const state = this.agents.state[i];
      if (state === STATE.walking) this._move(i, dt);
      else if (state === STATE.dwell) this._dwell(i, dt);
      else if (state === STATE.queue) this._queue(i, dt);
    }
    this._releaseQueues();
  }

  _arrive(i) {
    const entrance = this.graph.nodeIdsByType('entrance')[0];
    const node = this.graph.getNode(entrance);
    this.agents.x[i] = node.position.x;
    this.agents.z[i] = node.position.z;
    this.agents.state[i] = STATE.walking;
    this.agents.count = Math.max(this.agents.count, i + 1);
    this.arrivals[i] = this.time;
    this.walkSpeeds[i] = this.demand[i].speed;
    this.routes[i] = [];
    this.phase[i] = 0;
    this.routeIndex[i] = 0;
    this.rerouteAt[i] = this.time + 12;
    this._metrics.arrived++;
    this._assignRoute(i, this.demand[i].destinationNodeId);
  }

  _assignRoute(i, destinationId) {
    if (this.agentEdge[i] >= 0) {
      this._decrement(this.edgeOccupancy, this.agentEdge[i]);
      this.agentEdge[i] = -1;
    }
    const current = this._currentNode(i);
    const route = findRoute(this.graph, current, destinationId, {
      mode: this.routingMode,
      accessibleOnly: this.accessibleOnly || this.demand[i].accessible === false,
      occupancy: Object.fromEntries(this.edgeOccupancy),
      waiting: Object.fromEntries([...this.edgeQueue].map(([id, q]) => [id, q.length * 2])),
    });
    if (!route) {
      this.agents.state[i] = STATE.exited;
      this._metrics.missed++;
      return;
    }
    this.routes[i] = route.nodes;
    this.routeIndex[i] = 0;
    this.routeTarget[i] = 1;
  }

  _currentNode(i) {
    const route = this.routes[i];
    if (!route?.length) return this.graph.nodeIdsByType('entrance')[0];
    return route[this.routeIndex[i]];
  }

  _move(i, dt) {
    if (this.routingMode === 'congestion' && this.time >= this.rerouteAt[i]) {
      const destination = this.phase[i] === 0 ? this.demand[i].destinationNodeId : this.graph.nodeIdsByType('exit')[0];
      this._assignRoute(i, destination);
      this.rerouteAt[i] = this.time + 12;
    }
    const route = this.routes[i];
    if (!route || this.routeTarget[i] >= route.length) { this._atNode(i); return; }
    const targetId = route[this.routeTarget[i]];
    const target = this.graph.getNode(targetId);
    const dx = target.position.x - this.agents.x[i], dz = target.position.z - this.agents.z[i];
    const distance = Math.hypot(dx, dz);
    const edgeId = this._edgeBetween(route[this.routeTarget[i] - 1], targetId);
    if (edgeId && this._isEdgeFull(edgeId)) {
      this.agents.state[i] = STATE.queue;
      this._enqueue(this.edgeQueue, edgeId, i);
      this._metrics.queued++;
      this._metrics.maxQueue = Math.max(this._metrics.maxQueue, this.edgeQueue.get(edgeId).length);
      return;
    }
    if (edgeId && this.agentEdge[i] !== edgeId) {
      this._increment(this.edgeOccupancy, edgeId);
      this.agentEdge[i] = edgeId;
    }
    if (distance <= this.walkSpeeds[i] * dt) {
      this.agents.x[i] = target.position.x;
      this.agents.z[i] = target.position.z;
      this.routeIndex[i] = this.routeTarget[i];
      this.routeTarget[i]++;
      if (edgeId) {
        this._decrement(this.edgeOccupancy, edgeId);
        this.agentEdge[i] = -1;
      }
      this._metrics.travelSeconds += distance / this.walkSpeeds[i];
      if (this.routeTarget[i] >= route.length) this._atNode(i);
    } else {
      const step = this.walkSpeeds[i] * dt / distance;
      this.agents.x[i] += dx * step;
      this.agents.z[i] += dz * step;
      this.agents.heading[i] = Math.atan2(dx, dz);
      this._metrics.travelSeconds += dt;
    }
  }

  _edgeBetween(from, to) {
    for (const edge of this.venue.edges) {
      if ((edge.from === from && edge.to === to) || (edge.bidirectional !== false && edge.from === to && edge.to === from)) return edge.id;
    }
    return null;
  }

  _isEdgeFull(edgeId) {
    const edge = this.graph.getEdge(edgeId);
    return (this.edgeOccupancy.get(edgeId) || 0) >= edge.capacity;
  }

  _atNode(i) {
    const route = this.routes[i];
    const nodeId = route?.[route.length - 1];
    if (!nodeId) return;
    const destination = this.demand[i].destinationNodeId;
    if (nodeId === destination) {
      const node = this.graph.getNode(nodeId);
      if ((this.nodeOccupancy.get(nodeId) || 0) >= node.capacity) {
        this.agents.state[i] = STATE.queue;
        this._enqueue(this.nodeQueue, nodeId, i);
        this._metrics.queued++;
        this._metrics.maxQueue = Math.max(this._metrics.maxQueue, this.nodeQueue.get(nodeId).length);
      } else {
        this._increment(this.nodeOccupancy, nodeId);
        this.agents.state[i] = STATE.dwell;
        this.dwellRemaining[i] = this.demand[i].dwell;
      }
    } else {
      this.agents.state[i] = STATE.exited;
      this._metrics.completed++;
    }
  }

  _dwell(i, dt) {
    this.dwellRemaining[i] -= dt;
    if (this.dwellRemaining[i] <= 0) {
      const nodeId = this.demand[i].destinationNodeId;
      this._decrement(this.nodeOccupancy, nodeId);
      const exit = this.graph.nodeIdsByType('exit')[0];
      this.phase[i] = 2;
      this._assignRoute(i, exit);
      this.agents.state[i] = STATE.walking;
    }
  }

  _queue(i, dt) {
    this.waitTotal[i] += dt;
    this._metrics.waitSeconds += dt;
  }

  _releaseQueues() {
    for (const [edgeId, queue] of this.edgeQueue) {
      if (queue.length && !this._isEdgeFull(edgeId)) {
        const i = queue.shift();
        if (i !== undefined) {
          this.agents.state[i] = STATE.walking;
          this._increment(this.edgeOccupancy, edgeId);
          this.agentEdge[i] = edgeId;
        }
      }
    }
    for (const [nodeId, queue] of this.nodeQueue) {
      const node = this.graph.getNode(nodeId);
      if (queue.length && (this.nodeOccupancy.get(nodeId) || 0) < node.capacity) {
        const i = queue.shift();
        if (i !== undefined) {
          this._increment(this.nodeOccupancy, nodeId);
          this.agents.state[i] = STATE.dwell;
          this.dwellRemaining[i] = this.demand[i].dwell;
        }
      }
    }
  }

  _enqueue(map, key, i) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(i);
  }
  _increment(map, key) { map.set(key, (map.get(key) || 0) + 1); }
  _decrement(map, key) { map.set(key, Math.max(0, (map.get(key) || 0) - 1)); }

  getMetrics() {
    const peak = Math.max(0, ...this.edgeOccupancy.values());
    return {
      ...this._metrics,
      peakOccupancy: Math.max(this._metrics.peakOccupancy, peak),
      averageWaitSeconds: this._metrics.arrived ? this._metrics.waitSeconds / this._metrics.arrived : 0,
      completionRate: this.demand.length ? this._metrics.completed / this.demand.length : 0,
    };
  }

  getFrame() {
    const f = this._frame;
    f.time = this.time;
    f.status = this.status;
    f.agentCount = this.agents.count;
    f.pathways = this.graph.getPathwayStates(this.edgeOccupancy);
    f.queues = [...this.nodeQueue.entries()].map(([nodeId, queue]) => ({ nodeId, count: queue.length }));
    return f;
  }

  subscribe(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
  _emit(type) { for (const fn of this._listeners) fn(type, this); }
  dispose() { this._listeners.clear(); }
}

export function runScenarioComparison(venue, options = {}) {
  const demand = createDemand(venue, options);
  const baseline = new SimulationEngine(venue);
  baseline.configure({ ...options, routingMode: 'baseline' });
  baseline.setDemand(demand);
  baseline.reset();
  baseline.setDemand(demand);
  const baselineMetrics = baseline.runFor(options.duration || 300);
  const optimized = new SimulationEngine(venue);
  optimized.configure({ ...options, routingMode: 'congestion' });
  optimized.setDemand(demand);
  optimized.reset();
  optimized.setDemand(demand);
  const optimizedMetrics = optimized.runFor(options.duration || 300);
  return { demand, baseline: baselineMetrics, optimized: optimizedMetrics };
}
