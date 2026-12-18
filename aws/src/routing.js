const INF = Infinity;

function queue() {
  const items = [];
  const push = (value, priority) => {
    items.push({ value, priority });
    let i = items.length - 1;
    while (i) {
      const parent = (i - 1) >> 1;
      if (items[parent].priority <= items[i].priority) break;
      [items[parent], items[i]] = [items[i], items[parent]];
      i = parent;
    }
  };
  const pop = () => {
    const root = items[0];
    const tail = items.pop();
    if (tail && items.length) {
      items[0] = tail;
      let i = 0;
      while (true) {
        const left = i * 2 + 1, right = left + 1;
        let smallest = i;
        if (left < items.length && items[left].priority < items[smallest].priority) smallest = left;
        if (right < items.length && items[right].priority < items[smallest].priority) smallest = right;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return root?.value;
  };
  return { push, pop, get size() { return items.length; } };
}

export function congestionRoute(venue, { source, destination, accessibilityOnly = false, closures = [], occupancy = {}, waiting = {} }) {
  const nodes = new Map(venue.nodes.map((n) => [n.id, n]));
  const edges = new Map(venue.edges.map((e) => [e.id, e]));
  const adjacency = new Map(venue.nodes.map((n) => [n.id, []]));
  for (const edge of venue.edges) {
    adjacency.get(edge.from)?.push({ edge, to: edge.to });
    if (edge.bidirectional !== false) adjacency.get(edge.to)?.push({ edge, to: edge.from });
  }
  if (!nodes.has(source) || !nodes.has(destination)) return null;
  if (source === destination) return { nodes: [source], edges: [], distance: 0, estimatedSeconds: 0, congestion: [] };

  const closed = new Set(closures);
  const distances = new Map([[source, 0]]);
  const previous = new Map();
  const pending = queue();
  pending.push(source, 0);
  while (pending.size) {
    const current = pending.pop();
    if (current === destination) break;
    const base = distances.get(current);
    if (base === undefined) continue;
    for (const { edge, to } of adjacency.get(current) || []) {
      if (closed.has(edge.id) || (accessibilityOnly && (!edge.accessible || !nodes.get(to)?.accessible))) continue;
      const freeSeconds = edge.distance / (venue.defaults?.freeWalkSpeedMps || 1.34);
      const load = occupancy[edge.id] || 0;
      const wait = waiting[edge.id] || 0;
      const cost = freeSeconds + load / Math.max(1, edge.capacity) * 45 + wait
        + (edge.flowCapacity ? load / edge.flowCapacity * 4 : 0);
      const next = base + cost;
      if (next < (distances.get(to) ?? INF)) {
        distances.set(to, next);
        previous.set(to, { nodeId: current, edgeId: edge.id });
        pending.push(to, next);
      }
    }
  }
  if (!distances.has(destination)) return null;

  const routeNodes = [destination], routeEdges = [];
  let cursor = destination;
  while (cursor !== source) {
    const step = previous.get(cursor);
    if (!step) return null;
    routeEdges.unshift(step.edgeId);
    cursor = step.nodeId;
    routeNodes.unshift(cursor);
  }
  const speed = venue.defaults?.freeWalkSpeedMps || 1.34;
  const distance = routeEdges.reduce((sum, id) => sum + edges.get(id).distance, 0);
  const estimatedSeconds = routeEdges.reduce((sum, id) => sum + edges.get(id).distance / speed, 0);
  const congestion = routeEdges.map((id) => {
    const edge = edges.get(id);
    const count = occupancy[id] || 0;
    return { edgeId: id, occupancy: count, capacity: edge.capacity, ratio: count / Math.max(1, edge.capacity) };
  });
  return { nodes: routeNodes, edges: routeEdges, distance, estimatedSeconds, congestion };
}
