const number = (value) => Number.isFinite(value) ? value : 0;

function rec(id, title, detail, priority, refs) {
  return { id, title, detail, priority, refs };
}

export function generateLocalRecommendations(payload = {}) {
  const metrics = payload.metrics || {};
  const hotspots = [...(payload.congestionHotspots || [])]
    .filter((h) => h && typeof h.edgeId === 'string')
    .sort((a, b) => number(b.ratio) - number(a.ratio));
  const context = payload.festivalContext || {};
  const recommendations = [];
  const crowded = hotspots.filter((h) => number(h.ratio) >= 0.75);
  const top = crowded[0] || hotspots[0];

  if (top) {
    recommendations.push(rec(
      'overcrowded-zones',
      'Overcrowded zones',
      `${top.label || top.edgeId} is at ${Math.round(number(top.ratio) * 100)}% of pathway capacity (${number(top.occupancy)} of ${number(top.capacity)} persons).`,
      number(top.ratio) >= 1 ? 'high' : 'medium',
      ['congestionHotspots', top.edgeId],
    ));
  }

  if (top) {
    recommendations.push(rec(
      'alternative-routes',
      'Use alternative routes',
      `Reroute visitors away from ${top.label || top.edgeId} and preserve an open parallel path. Recalculate from the current visitor position after each closure.`,
      'high',
      ['congestionHotspots', top.edgeId],
    ));
  }

  const averageWait = number(metrics.averageWaitSeconds);
  if (averageWait > 10 || number(metrics.queued) > 0) {
    recommendations.push(rec(
      'queue-wait',
      'Queue waiting times',
      `The simulation recorded ${number(metrics.queued)} queue entries with an average wait of ${averageWait.toFixed(1)} seconds.`,
      averageWait > 30 ? 'high' : 'medium',
      ['averageWaitSeconds', 'queued'],
    ));
  }

  if (top || number(metrics.queued) > 0) {
    recommendations.push(rec(
      'bottleneck',
      'Bottleneck detection',
      top
        ? `The highest congestion ratio is ${Math.round(number(top.ratio) * 100)}% on ${top.label || top.edgeId}. Check the connected attraction and queue release point.`
        : 'Queue activity is present even without a dominant pathway hotspot. Inspect the attraction queue and adjacent pathway capacities.',
      number(top?.ratio) >= 1 ? 'high' : 'medium',
      ['congestionHotspots', 'queued', 'maxQueue'],
    ));
  }

  const entrances = context.entranceNodes || [];
  const exits = context.exitNodes || [];
  if (entrances.length || exits.length) {
    recommendations.push(rec(
      'entry-exits',
      'Suggested entry and exit points',
      `Use ${entrances.map((n) => n.name || n.id).join(', ') || 'the configured entrances'} for entry and ${exits.map((n) => n.name || n.id).join(', ') || 'the configured exits'} for exit. Balance arrivals across open gates when one gate reaches capacity.`,
      'medium',
      ['entranceNodes', 'exitNodes'],
    ));
  }

  if (top || number(metrics.queued) > 0) {
    recommendations.push(rec(
      'resources',
      'Resource placement',
      top
        ? `Place queue staff and information signs near ${top.label || top.edgeId}, with a clear path to the alternative route.`
        : 'Place queue staff at the attraction with the longest queue and keep the adjacent exit route unobstructed.',
      'medium',
      ['congestionHotspots', 'queued'],
    ));
  }

  const requested = number(context.requestedVisitors);
  const capacity = number(context.totalAttractionCapacity);
  if (requested > 0 && capacity > 0) {
    const overCapacity = requested > capacity;
    recommendations.push(rec(
      'capacity-warning',
      'Festival capacity warning',
      overCapacity
        ? `${requested} visitors are requested, but the configured attraction capacity totals ${capacity}. Stagger entry or add queue holding space.`
        : `${requested} visitors are requested against ${capacity} configured attraction capacity. Capacity is not exceeded by the configured count.`,
      overCapacity ? 'high' : 'low',
      ['requestedVisitors', 'totalAttractionCapacity'],
    ));
  }

  const stepFreeShare = number(context.stepFreeShare);
  const stepFreeInsight = (context.layoutInsights || []).find((i) => i.id === 'step-free');
  if (stepFreeShare < 1 || stepFreeInsight?.detail?.includes('Not reachable')) {
    recommendations.push(rec(
      'accessibility',
      'Accessibility recommendations',
      'Keep step-free routes open from the entrance to every destination and provide staff guidance at the first inaccessible junction.',
      'high',
      ['stepFreeShare', 'step-free'],
    ));
  }

  if (recommendations.length === 0) {
    recommendations.push(rec(
      'local-summary',
      'No immediate congestion warning',
      'The current simulation metrics and closures do not indicate a dominant hotspot or queue. Continue monitoring the live crowd distribution.',
      'low',
      ['metrics', 'congestionHotspots', 'closures'],
    ));
  }

  return {
    recommendations,
    source: 'local-rule-based',
    modelId: null,
  };
}
