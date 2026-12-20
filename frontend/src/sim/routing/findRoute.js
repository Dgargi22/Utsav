const INF = Infinity;

function priorityQueue() {
  const items = [];
  const push = (value, priority) => {
    items.push({ value, priority });
    let i = items.length - 1;
    while (i) {
      const p = (i - 1) >> 1;
      if (items[p].priority <= items[i].priority) break;
      [items[p], items[i]] = [items[i], items[p]];
      i = p;
    }
  };
  const pop = () => {
    const root = items[0];
    const tail = items.pop();
    if (items.length && tail) {
      items[0] = tail;
      let i = 0;
      while (true) {
        const l = i * 2 + 1, r = l + 1;
        let smallest = i;
        if (l < items.length && items[l].priority < items[smallest].priority) smallest = l;
        if (r < items.length && items[r].priority < items[smallest].priority) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return root?.value;
  };
  return { push, pop, get size() { return items.length; } };
}

export function findRoute(graph, startId, destinationId, options = {}) {
  const {
    mode = 'baseline',
    accessibleOnly = false,
    occupancy = {},
    waiting = {},
    closed = graph.closed,
  } = options;
  if (!graph.nodes.has(startId) || !graph.nodes.has(destinationId)) return null;
  if (startId === destinationId) return { nodes: [startId], edges: [], estimatedSeconds: 0 };

  const dist = new Map([[startId, 0]]);
  const previous = new Map();
  const queue = priorityQueue();
  queue.push(startId, 0);
  while (queue.size) {
    const nodeId = queue.pop();
    if (nodeId === destinationId) break;
    const base = dist.get(nodeId);
    if (base === undefined) continue;
    for (const { edge, to } of graph.neighbors(nodeId, { accessibleOnly, blocked: closed })) {
      const freeSeconds = edge.distance / (graph.venue.defaults.freeWalkSpeedMps || 1.34);
      let cost = mode === 'congestion'
        ? freeSeconds + (occupancy[edge.id] || 0) / Math.max(1, edge.capacity) * 45 + (waiting[edge.id] || 0)
        : edge.distance;
      if (mode === 'congestion' && edge.flowCapacity) {
        cost += (occupancy[edge.id] || 0) / edge.flowCapacity * 4;
      }
      const next = base + cost;
      if (next < (dist.get(to) ?? INF)) {
        dist.set(to, next);
        previous.set(to, { nodeId, edgeId: edge.id });
        queue.push(to, next);
      }
    }
  }
  if (!dist.has(destinationId)) return null;

  const nodes = [destinationId], edges = [];
  let cursor = destinationId;
  while (cursor !== startId) {
    const step = previous.get(cursor);
    if (!step) return null;
    edges.unshift(step.edgeId);
    cursor = step.nodeId;
    nodes.unshift(cursor);
  }
  const estimatedSeconds = mode === 'congestion'
    ? dist.get(destinationId)
    : edges.reduce((sum, id) => sum + graph.getEdge(id).distance / (graph.venue.defaults.freeWalkSpeedMps || 1.34), 0);
  return { nodes, edges, estimatedSeconds, cost: dist.get(destinationId) };
}

export function routeDirections(graph, route) {
  if (!route?.nodes?.length) return [];
  return route.nodes.slice(1).map((id, i) => {
    const from = graph.getNode(route.nodes[i]);
    const to = graph.getNode(id);
    const edge = graph.getEdge(route.edges[i]);
    const dx = to.position.x - from.position.x, dz = to.position.z - from.position.z;
    const bearing = Math.atan2(dx, dz);
    const direction = bearing > -0.785 && bearing <= 0.785 ? 'north'
      : bearing > 0.785 && bearing <= 2.356 ? 'east'
        : bearing > -2.356 && bearing <= -0.785 ? 'west' : 'south';
    return { nodeId: id, direction, distance: edge.distance, edgeId: edge.id };
  });
}
