import test from 'node:test';
import assert from 'node:assert/strict';
import { handler as optimize } from '../src/handlers/optimize.js';
import { createRecommendationsHandler } from '../src/handlers/recommendations.js';

const venue = {
  defaults: { freeWalkSpeedMps: 1 },
  nodes: [
    { id: 'a', type: 'entrance', position: { x: 0, z: 0 }, accessible: true },
    { id: 'b', type: 'junction', position: { x: 5, z: 0 }, accessible: true },
    { id: 'c', type: 'attraction', position: { x: 10, z: 0 }, accessible: true },
  ],
  edges: [
    { id: 'ab', from: 'a', to: 'b', distance: 5, capacity: 10, flowCapacity: 10, accessible: true, bidirectional: false },
    { id: 'bc', from: 'b', to: 'c', distance: 5, capacity: 10, flowCapacity: 10, accessible: true, bidirectional: false },
  ],
};

const event = (body) => ({ body: JSON.stringify(body) });

test('optimize returns a calculated route and congestion', async () => {
  const response = await optimize(event({ venue, source: 'a', destination: 'c', occupancy: { ab: 5 }, closures: [] }));
  assert.equal(response.statusCode, 200);
  const body = JSON.parse(response.body);
  assert.deepEqual(body.route.nodes, ['a', 'b', 'c']);
  assert.equal(body.route.distance, 10);
  assert.equal(body.route.congestion.length, 2);
});

test('optimize rejects closures that make destination unreachable', async () => {
  const response = await optimize(event({ venue, source: 'a', destination: 'c', closures: ['bc'] }));
  assert.equal(response.statusCode, 404);
  assert.equal(JSON.parse(response.body).error.code, 'UNREACHABLE');
});

test('recommendations accepts grounded Bedrock JSON', async () => {
  process.env.BEDROCK_MODEL_ID = 'test-model';
  const handler = createRecommendationsHandler({
    send: async () => ({
      output: { message: { content: [{ text: '{"recommendations":[{"id":"queue","title":"Queue","detail":"Use the supplied metric.","priority":"medium","refs":["waitSeconds"]}]}' }] } },
    }),
  });
  const response = await handler(event({
    metrics: { waitSeconds: 12 },
    congestionHotspots: [{ edgeId: 'ab', occupancy: 5 }],
    closures: [],
    festivalContext: { festivalId: 'test' },
  }));
  assert.equal(response.statusCode, 200);
  assert.equal(JSON.parse(response.body).source, 'aws-bedrock');
});

test('recommendations rejects malformed Bedrock responses', async () => {
  process.env.BEDROCK_MODEL_ID = 'test-model';
  const handler = createRecommendationsHandler({ send: async () => ({ output: { message: { content: [{ text: 'not json' }] } } }) });
  const response = await handler(event({ metrics: { waitSeconds: 12 }, festivalContext: { festivalId: 'test' } }));
  assert.equal(response.statusCode, 502);
  assert.equal(JSON.parse(response.body).error.code, 'MALFORMED_BEDROCK_RESPONSE');
});
