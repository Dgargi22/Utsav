import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLocalRecommendations } from '../src/services/localRecommendations.js';
import { requestOptimize } from '../src/services/simulationApi.js';

const venue = {
  schemaVersion: '1.0',
  venue: { id: 'test', name: 'Test', festivalType: 'test' },
  defaults: { freeWalkSpeedMps: 1 },
  nodes: [
    { id: 'start', type: 'entrance', name: 'Start', position: { x: 0, z: 0 }, capacity: 100, accessible: true },
    { id: 'alt', type: 'junction', name: 'Alt', position: { x: 5, z: 5 }, capacity: 100, accessible: true },
    { id: 'end', type: 'attraction', name: 'End', position: { x: 10, z: 0 }, capacity: 100, accessible: true },
  ],
  edges: [
    { id: 'direct', from: 'start', to: 'end', distance: 10, width: 2, capacity: 1, flowCapacity: 1, accessible: true, blocked: false, bidirectional: false },
    { id: 'alt1', from: 'start', to: 'alt', distance: 10, width: 2, capacity: 10, flowCapacity: 10, accessible: true, blocked: false, bidirectional: false },
    { id: 'alt2', from: 'alt', to: 'end', distance: 10, width: 2, capacity: 10, flowCapacity: 10, accessible: true, blocked: false, bidirectional: false },
  ],
  attractions: [],
};

test('local recommendations are deterministic and cover simulation decision categories', () => {
  const payload = {
    metrics: { averageWaitSeconds: 35, queued: 12, maxQueue: 8 },
    congestionHotspots: [
      { edgeId: 'direct', label: 'Start to End', occupancy: 1, capacity: 1, ratio: 1 },
    ],
    closures: ['closed-edge'],
    festivalContext: {
      requestedVisitors: 200,
      totalAttractionCapacity: 100,
      stepFreeShare: 0.5,
      entranceNodes: [{ id: 'start', name: 'Start' }],
      exitNodes: [{ id: 'exit', name: 'Exit' }],
      layoutInsights: [{ id: 'step-free', detail: 'Not reachable step-free' }],
    },
  };
  const a = generateLocalRecommendations(payload);
  const b = generateLocalRecommendations(payload);
  assert.deepEqual(a, b);
  assert.equal(a.source, 'local-rule-based');
  assert.deepEqual(
    a.recommendations.map((r) => r.id).sort(),
    ['alternative-routes', 'accessibility', 'bottleneck', 'capacity-warning', 'entry-exits', 'overcrowded-zones', 'queue-wait', 'resources'].sort(),
  );
});

test('local optimize reuses congestion-aware Dijkstra and handles closures', async () => {
  const payload = {
    venue,
    source: 'start',
    destination: 'end',
    accessibleOnly: false,
    occupancy: { direct: 1 },
    waiting: {},
    closures: [],
  };
  const result = await requestOptimize(payload);
  assert.equal(result.source, 'local-routing');
  assert.deepEqual(result.route.nodes, ['start', 'alt', 'end']);

  const closed = await requestOptimize({ ...payload, closures: ['direct'] });
  assert.deepEqual(closed.route.nodes, ['start', 'alt', 'end']);
});

