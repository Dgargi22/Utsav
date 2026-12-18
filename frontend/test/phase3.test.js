import test from 'node:test';
import assert from 'node:assert/strict';
import { VenueGraph } from '../src/sim/graph/VenueGraph.js';
import { findRoute } from '../src/sim/routing/findRoute.js';
import { SimulationEngine, createDemand } from '../src/sim/engine/SimulationEngine.js';

const venue = {
  defaults: { freeWalkSpeedMps: 1 },
  nodes: [
    { id: 'start', type: 'entrance', name: 'Start', position: { x: 0, z: 0 }, capacity: 100, accessible: true },
    { id: 'alt', type: 'junction', name: 'Alt', position: { x: 5, z: 5 }, capacity: 100, accessible: true },
    { id: 'end', type: 'attraction', name: 'End', position: { x: 10, z: 0 }, capacity: 100, accessible: true },
    { id: 'exit', type: 'exit', name: 'Exit', position: { x: 20, z: 0 }, capacity: 100, accessible: true },
  ],
  edges: [
    { id: 'direct', from: 'start', to: 'end', distance: 10, width: 2, capacity: 1, flowCapacity: 1, accessible: true, blocked: false, bidirectional: false },
    { id: 'alt1', from: 'start', to: 'alt', distance: 10, width: 2, capacity: 10, flowCapacity: 10, accessible: true, blocked: false, bidirectional: false },
    { id: 'alt2', from: 'alt', to: 'end', distance: 10, width: 2, capacity: 10, flowCapacity: 10, accessible: true, blocked: false, bidirectional: false },
    { id: 'to_exit', from: 'end', to: 'exit', distance: 10, width: 2, capacity: 10, flowCapacity: 10, accessible: true, blocked: false, bidirectional: false },
  ],
  attractions: [{ id: 'a', nodeId: 'end', type: 'tree', name: 'End', capacity: 1, dwellSeconds: { min: 1, max: 1 }, popularity: 1 }],
};

test('Dijkstra selects shortest distance and congestion-aware alternatives', () => {
  const graph = new VenueGraph(venue);
  assert.deepEqual(findRoute(graph, 'start', 'end').nodes, ['start', 'end']);
  assert.deepEqual(findRoute(graph, 'start', 'end', { mode: 'congestion', occupancy: { direct: 1 } }).nodes, ['start', 'alt', 'end']);
});

test('closures and accessibility remove routes', () => {
  const graph = new VenueGraph(venue);
  assert.equal(findRoute(graph, 'start', 'end', { closed: new Set(['direct']) }).nodes.join(','), 'start,alt,end');
  const inaccessible = structuredClone(venue);
  inaccessible.edges[0].accessible = false;
  assert.equal(findRoute(new VenueGraph(inaccessible), 'start', 'end', { accessibleOnly: true }).nodes.join(','), 'start,alt,end');
});

test('attraction capacity creates FIFO queues', () => {
  const engine = new SimulationEngine(venue);
  engine.setDemand([
    { id: 0, arrival: 0, destinationNodeId: 'end', speed: 1, dwell: 1, accessible: true },
    { id: 1, arrival: 0, destinationNodeId: 'end', speed: 1, dwell: 1, accessible: true },
  ]);
  engine.reset();
  engine.setDemand([
    { id: 0, arrival: 0, destinationNodeId: 'end', speed: 1, dwell: 1, accessible: true },
    { id: 1, arrival: 0, destinationNodeId: 'end', speed: 1, dwell: 1, accessible: true },
  ]);
  const metrics = engine.runFor(3);
  assert.ok(metrics.queued > 0);
  assert.ok(metrics.waitSeconds > 0);
});

test('seeded demand is reproducible', () => {
  const a = createDemand(venue, { count: 50, seed: 42, duration: 300 });
  const b = createDemand(venue, { count: 50, seed: 42, duration: 300 });
  assert.deepEqual(a, b);
});
