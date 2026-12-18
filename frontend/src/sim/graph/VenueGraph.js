// Pure data structure over a venue JSON. No React, no rendering.
export class VenueGraph {
  constructor(venue) {
    this.venue = venue;
    this.nodes = new Map(venue.nodes.map((n) => [n.id, n]));
    this.edges = new Map(venue.edges.map((e) => [e.id, e]));
    this.adj = new Map(venue.nodes.map((n) => [n.id, []]));
    for (const e of venue.edges) {
      this.adj.get(e.from).push({ edgeId: e.id, to: e.to });
      if (e.bidirectional !== false) this.adj.get(e.to).push({ edgeId: e.id, to: e.from });
    }
    this.closed = new Set(venue.edges.filter((e) => e.blocked).map((e) => e.id));
    this._pathwayCache = null;
  }

  getNode(id) { return this.nodes.get(id); }
  getEdge(id) { return this.edges.get(id); }
  nodeIdsByType(type) { return this.venue.nodes.filter((n) => n.type === type).map((n) => n.id); }

  setClosedEdges(ids) {
    this.closed = new Set((ids || []).filter((id) => this.edges.has(id)));
    this._pathwayCache = null;
  }
  isClosed(edgeId) { return this.closed.has(edgeId); }

  /** Pathway states for viewports/Unity. */
  getPathwayStates(occupancy = new Map()) {
    if (!this._pathwayCache) this._pathwayCache = this.venue.edges.map((e) => ({ id: e.id, blocked: this.closed.has(e.id) }));
    for (let i = 0; i < this._pathwayCache.length; i++) {
      const state = this._pathwayCache[i];
      const count = occupancy.get(state.id) || 0;
      const edge = this.edges.get(state.id);
      state.occupancy = count;
      state.congestion = Math.min(1, count / Math.max(1, edge.capacity));
      state.blocked = this.closed.has(state.id);
    }
    return this._pathwayCache;
  }

  neighbors(nodeId, { accessibleOnly = false, blocked = this.closed } = {}) {
    return (this.adj.get(nodeId) || [])
      .map(({ edgeId, to }) => ({ edge: this.edges.get(edgeId), to }))
      .filter(({ edge, to }) => !blocked.has(edge.id) && (!accessibleOnly || (edge.accessible && this.nodes.get(to).accessible)));
  }

  /** BFS reachability. `blocked` (Set of edge ids) overrides the graph's own closed set. */
  reachableFrom(startIds, opts = {}) {
    const seen = new Set(startIds);
    const queue = [...startIds];
    while (queue.length) {
      for (const { to } of this.neighbors(queue.shift(), opts)) {
        if (!seen.has(to)) { seen.add(to); queue.push(to); }
      }
    }
    return seen;
  }
}
