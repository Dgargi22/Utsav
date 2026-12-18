/**
 * Viewport message protocol (versioned). Any viewport implementation - Canvas 2D today, Unity WebGL later -
 * consumes the same engine frames. Coordinates are venue world meters on the XZ plane.
 *
 *   venue.load        payload: the venue JSON (schemaVersion 1.x)
 *   sim.state         payload: { status, time, speed }
 *   agents.update     payload: { count, stride: 4, layout: ['x','z','headingRad','state'], data: base64(Float32Array) }
 *   pathways.update   payload: [{ id, blocked, occupancy?, congestion? }]
 *   route.show        payload: { nodeIds: string[], edgeIds: string[] } | null
 *   selection.set     payload: { type: 'node'|'edge'|null, id }
 *   camera.set        payload: { mode: 'topdown'|'isometric', yawDeg, zoom }
 */
export const VIEWPORT_PROTOCOL = 'utsav.viewport/1';

export const MessageType = Object.freeze({
  VENUE_LOAD: 'venue.load',
  SIM_STATE: 'sim.state',
  AGENTS_UPDATE: 'agents.update',
  PATHWAYS_UPDATE: 'pathways.update',
  ROUTE_SHOW: 'route.show',
  SELECTION_SET: 'selection.set',
  CAMERA_SET: 'camera.set',
});

export const envelope = (type, payload) => ({ protocol: VIEWPORT_PROTOCOL, type, payload });

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function encodeAgents(agents) {
  const n = agents.count;
  const data = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    data[i * 4] = agents.x[i];
    data[i * 4 + 1] = agents.z[i];
    data[i * 4 + 2] = agents.heading[i];
    data[i * 4 + 3] = agents.state[i];
  }
  return { count: n, stride: 4, layout: ['x', 'z', 'headingRad', 'state'], data: toBase64(new Uint8Array(data.buffer)) };
}
