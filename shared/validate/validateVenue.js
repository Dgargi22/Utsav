// Dependency-free venue validator. Shared by the React app, the generator and (later) AWS Lambda.
export const SUPPORTED_SCHEMA_MAJOR = 1;
const ID_RE = /^[a-z0-9][a-z0-9._-]*$/;
const NODE_TYPES = ['entrance', 'exit', 'attraction', 'junction'];
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

export function validateVenue(v) {
  const errors = [];
  const err = (m) => errors.push(m);
  if (!v || typeof v !== 'object') return { valid: false, errors: ['venue must be an object'] };

  const major = parseInt(String(v.schemaVersion || '').split('.')[0], 10);
  if (major !== SUPPORTED_SCHEMA_MAJOR) err(`unsupported schemaVersion "${v.schemaVersion}"`);
  if (!v.venue?.id || !ID_RE.test(v.venue.id)) err('venue.id missing or invalid');
  if (v.world?.coordinateSystem !== 'unity-xz') err('world.coordinateSystem must be "unity-xz"');
  if (v.world?.units !== 'meters') err('world.units must be "meters"');
  const b = v.world?.bounds;
  const boundsOk = b && [b.minX, b.maxX, b.minZ, b.maxZ].every(isNum) && b.minX < b.maxX && b.minZ < b.maxZ;
  if (!boundsOk) err('world.bounds invalid');

  const nodes = Array.isArray(v.nodes) ? v.nodes : [];
  const edges = Array.isArray(v.edges) ? v.edges : [];
  const attractions = Array.isArray(v.attractions) ? v.attractions : [];
  const nodeById = new Map();

  for (const n of nodes) {
    if (!n.id || !ID_RE.test(n.id)) { err(`node id invalid: ${n.id}`); continue; }
    if (nodeById.has(n.id)) err(`duplicate node id ${n.id}`);
    nodeById.set(n.id, n);
    if (!NODE_TYPES.includes(n.type)) err(`node ${n.id}: bad type ${n.type}`);
    if (!isNum(n.position?.x) || !isNum(n.position?.z)) err(`node ${n.id}: bad position`);
    else if (boundsOk && (n.position.x < b.minX || n.position.x > b.maxX || n.position.z < b.minZ || n.position.z > b.maxZ))
      err(`node ${n.id}: outside world bounds`);
    if (!isNum(n.capacity) || n.capacity <= 0) err(`node ${n.id}: capacity must be > 0`);
    if (typeof n.accessible !== 'boolean') err(`node ${n.id}: accessible must be boolean`);
  }
  if (!nodes.some((n) => n.type === 'entrance')) err('at least one entrance node required');
  if (!nodes.some((n) => n.type === 'exit')) err('at least one exit node required');

  const edgeIds = new Set();
  const pairs = new Set();
  const adj = new Map([...nodeById.keys()].map((k) => [k, []]));
  for (const e of edges) {
    if (!e.id || !ID_RE.test(e.id)) { err(`edge id invalid: ${e.id}`); continue; }
    if (edgeIds.has(e.id)) err(`duplicate edge id ${e.id}`);
    edgeIds.add(e.id);
    const a = nodeById.get(e.from);
    const c = nodeById.get(e.to);
    if (!a || !c) { err(`edge ${e.id}: unknown endpoint`); continue; }
    if (e.from === e.to) err(`edge ${e.id}: self loop`);
    const key = [e.from, e.to].sort().join('|');
    if (pairs.has(key)) err(`edge ${e.id}: duplicate pathway between same nodes`);
    pairs.add(key);
    const d = Math.hypot(a.position.x - c.position.x, a.position.z - c.position.z);
    if (!isNum(e.distance) || Math.abs(e.distance - d) > 0.02)
      err(`edge ${e.id}: distance ${e.distance} does not match geometry ${d.toFixed(2)}`);
    if (!isNum(e.width) || e.width <= 0) err(`edge ${e.id}: width must be > 0`);
    if (!isNum(e.capacity) || e.capacity <= 0) err(`edge ${e.id}: capacity must be > 0`);
    if (typeof e.accessible !== 'boolean' || typeof e.blocked !== 'boolean') err(`edge ${e.id}: accessible/blocked must be boolean`);
    adj.get(e.from).push(e.to);
    if (e.bidirectional !== false) adj.get(e.to).push(e.from);
  }

  const attIds = new Set();
  for (const t of attractions) {
    if (attIds.has(t.id)) err(`duplicate attraction id ${t.id}`);
    attIds.add(t.id);
    if (nodeById.get(t.nodeId)?.type !== 'attraction') err(`attraction ${t.id}: nodeId must reference an attraction node`);
    if (!(t.dwellSeconds?.min >= 0 && t.dwellSeconds?.max >= t.dwellSeconds?.min)) err(`attraction ${t.id}: bad dwellSeconds`);
  }

  const start = nodes.find((n) => n.type === 'entrance');
  if (start && nodeById.size) {
    const seen = new Set([start.id]);
    const q = [start.id];
    while (q.length) for (const nb of adj.get(q.shift()) || []) if (!seen.has(nb)) { seen.add(nb); q.push(nb); }
    for (const id of nodeById.keys()) if (!seen.has(id)) err(`node ${id} is not reachable from entrance ${start.id}`);
  }
  return { valid: errors.length === 0, errors };
}
