const MAX_NODES = 100;
const MAX_EDGES = 250;
const MAX_PAYLOAD_BYTES = 64 * 1024;

export function parseBody(event) {
  const raw = event?.body;
  if (typeof raw !== 'string') throw new Error('Request body must be JSON');
  if (Buffer.byteLength(raw, 'utf8') > MAX_PAYLOAD_BYTES) throw new Error('Request body exceeds 64 KiB');
  const body = JSON.parse(raw);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Request body must be an object');
  return body;
}

export function validateVenue(venue) {
  if (!venue || !Array.isArray(venue.nodes) || !Array.isArray(venue.edges)) throw new Error('venue.nodes and venue.edges are required');
  if (venue.nodes.length > MAX_NODES || venue.edges.length > MAX_EDGES) throw new Error('Venue graph exceeds payload limits');
  if (!venue.defaults || !Number.isFinite(venue.defaults.freeWalkSpeedMps) || venue.defaults.freeWalkSpeedMps <= 0) throw new Error('venue.defaults.freeWalkSpeedMps must be positive');
  const nodeIds = new Set(venue.nodes.map((n) => n.id));
  if (nodeIds.size !== venue.nodes.length || venue.nodes.some((n) => !n.id || !n.position || !Number.isFinite(n.position.x) || !Number.isFinite(n.position.z))) throw new Error('Venue nodes are invalid');
  if (venue.edges.some((e) => !e.id || !nodeIds.has(e.from) || !nodeIds.has(e.to) || !Number.isFinite(e.distance) || e.distance <= 0 || !Number.isFinite(e.capacity) || e.capacity <= 0)) throw new Error('Venue edges are invalid');
}

export function validateOptimize(body) {
  validateVenue(body.venue);
  if (typeof body.source !== 'string' || typeof body.destination !== 'string') throw new Error('source and destination are required');
  if (!body.venue.nodes.some((n) => n.id === body.source) || !body.venue.nodes.some((n) => n.id === body.destination)) throw new Error('source or destination is unknown');
  if (body.accessibleOnly !== undefined && typeof body.accessibleOnly !== 'boolean') throw new Error('accessibleOnly must be boolean');
  if (body.closures !== undefined && (!Array.isArray(body.closures) || body.closures.some((id) => typeof id !== 'string'))) throw new Error('closures must be an array of edge IDs');
  if (body.occupancy !== undefined && (!body.occupancy || typeof body.occupancy !== 'object' || Array.isArray(body.occupancy)
    || Object.values(body.occupancy).some((v) => !Number.isFinite(v) || v < 0))) throw new Error('occupancy must contain non-negative numbers');
  if (body.waiting !== undefined && (!body.waiting || typeof body.waiting !== 'object' || Array.isArray(body.waiting)
    || Object.values(body.waiting).some((v) => !Number.isFinite(v) || v < 0))) throw new Error('waiting must contain non-negative numbers');
}

export function validateRecommendations(body) {
  if (!body.metrics || typeof body.metrics !== 'object' || Array.isArray(body.metrics)) throw new Error('metrics is required');
  if (Object.values(body.metrics).some((v) => !Number.isFinite(v) || v < 0)) throw new Error('metrics must contain non-negative numbers');
  if (body.congestionHotspots !== undefined && (!Array.isArray(body.congestionHotspots)
    || body.congestionHotspots.some((h) => !h || typeof h.edgeId !== 'string' || !Number.isFinite(h.occupancy) || h.occupancy < 0))) throw new Error('congestionHotspots is invalid');
  if (body.closures !== undefined && (!Array.isArray(body.closures) || body.closures.some((id) => typeof id !== 'string'))) throw new Error('closures must be an array of edge IDs');
  if (!body.festivalContext || typeof body.festivalContext !== 'object' || Array.isArray(body.festivalContext)) throw new Error('festivalContext is required');
}
