// Deterministic, rule-based observations derived only from the venue configuration.
// These are NOT simulation results and NOT AI output.
export function venueStats(venue) {
  const edges = venue.edges;
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
  return {
    nodeCount: venue.nodes.length,
    edgeCount: edges.length,
    attractionCount: venue.attractions.length,
    entranceCount: venue.nodes.filter((n) => n.type === 'entrance').length,
    exitCount: venue.nodes.filter((n) => n.type === 'exit').length,
    totalPathLength: sum(edges, (e) => e.distance),
    narrowestWidth: Math.min(...edges.map((e) => e.width)),
    stepFreeShare: edges.filter((e) => e.accessible).length / edges.length,
    attractionCapacity: sum(venue.attractions, (a) => a.capacity),
  };
}

const nm = (graph, id) => graph.getNode(id)?.name ?? id;
const edgeName = (graph, e) => `${nm(graph, e.from)} to ${nm(graph, e.to)}`;

export function computeLayoutInsights(venue, graph, closedEdgeIds = []) {
  const closed = new Set(closedEdgeIds);
  const out = [];
  const entrances = graph.nodeIdsByType('entrance');
  const exits = graph.nodeIdsByType('exit');

  const narrow = [...venue.edges].sort((a, b) => a.width - b.width).slice(0, 3);
  out.push({
    id: 'narrowest', severity: 'watch', title: 'Narrowest pathways',
    detail: narrow.map((e) => `${edgeName(graph, e)}: ${e.width} m wide, ${e.flowCapacity} persons/s design flow`).join('; '),
    refs: { edgeIds: narrow.map((e) => e.id), nodeIds: [] },
  });

  const biggest = [...venue.attractions].sort((a, b) => b.capacity - a.capacity)[0];
  if (biggest) {
    const incident = venue.edges.filter((e) => e.from === biggest.nodeId || e.to === biggest.nodeId);
    const inflow = incident.reduce((s, e) => s + e.flowCapacity, 0);
    out.push({
      id: 'fill-time', severity: 'info', title: `Filling ${biggest.name}`,
      detail: `${biggest.capacity} persons through ${incident.length} approach pathways (${inflow.toFixed(1)} persons/s combined design flow) takes at least ${(biggest.capacity / inflow / 60).toFixed(1)} minutes. Theoretical minimum from pathway widths only.`,
      refs: { edgeIds: incident.map((e) => e.id), nodeIds: [biggest.nodeId] },
    });
  }

  const reach = graph.reachableFrom(entrances, { accessibleOnly: true, blocked: closed });
  const unreachable = venue.attractions.filter((a) => !reach.has(a.nodeId));
  const stairs = venue.edges.filter((e) => !e.accessible);
  out.push({
    id: 'step-free', severity: unreachable.length ? 'watch' : 'info', title: 'Step-free access',
    detail: `${stairs.length} of ${venue.edges.length} pathways have steps. ` + (unreachable.length
      ? `Not reachable step-free from the entrance: ${unreachable.map((a) => a.name).join(', ')}.`
      : 'Every attraction is reachable step-free from the entrance.'),
    refs: { edgeIds: stairs.map((e) => e.id), nodeIds: unreachable.map((a) => a.nodeId) },
  });

  const cap = (ids) => ids.reduce((s, id) => s + graph.getNode(id).capacity, 0);
  out.push({
    id: 'gates', severity: cap(exits) < cap(entrances) ? 'watch' : 'info', title: 'Gate capacity',
    detail: `Entrances hold ${cap(entrances)} persons, exits hold ${cap(exits)} persons (${exits.length} exit gates).`,
    refs: { edgeIds: [], nodeIds: [...entrances, ...exits] },
  });

  const targets = [...exits, ...venue.attractions.map((a) => a.nodeId)];
  const critical = venue.edges.filter((e) => {
    if (closed.has(e.id)) return false;
    const r = graph.reachableFrom(entrances, { blocked: new Set([...closed, e.id]) });
    return targets.some((t) => !r.has(t));
  });
  out.push({
    id: 'critical', severity: critical.length ? 'watch' : 'info', title: 'Single points of failure',
    detail: critical.length
      ? `Closing any one of these cuts off an exit or attraction: ${critical.map((e) => edgeName(graph, e)).join('; ')}.`
      : 'No single pathway closure disconnects an exit or attraction.',
    refs: { edgeIds: critical.map((e) => e.id), nodeIds: [] },
  });
  return out;
}
