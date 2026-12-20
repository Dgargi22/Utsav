import { apiRequest } from './apiClient.js';
import { getApiMode } from './apiClient.js';
import { VenueGraph } from '../sim/graph/VenueGraph.js';
import { findRoute } from '../sim/routing/findRoute.js';

export const saveRun = (run) => apiRequest('/simulations', { method: 'POST', body: run });
export const listRuns = (festivalId) => apiRequest(`/simulations?festivalId=${encodeURIComponent(festivalId)}`);

function localOptimize(payload) {
  const graph = new VenueGraph(payload.venue);
  const route = findRoute(graph, payload.source, payload.destination, {
    mode: 'congestion',
    accessibleOnly: payload.accessibleOnly === true,
    occupancy: payload.occupancy || {},
    waiting: payload.waiting || {},
    closed: new Set(payload.closures || []),
  });
  if (!route) throw new Error('No route satisfies the supplied constraints');
  return { route, source: 'local-routing', algorithm: 'congestion-aware-dijkstra' };
}

export async function requestOptimize(payload, { signal } = {}) {
  if (getApiMode() === 'local') return localOptimize(payload);
  try {
    const res = await apiRequest('/optimize', { method: 'POST', body: payload, timeoutMs: 15000, signal });
    if (!res?.route || !Array.isArray(res.route.nodes) || !Array.isArray(res.route.edges)) {
      throw new Error('Unexpected response from optimize API');
    }
    return res;
  } catch (error) {
    if (signal?.aborted) throw error;
    const local = localOptimize(payload);
    return { ...local, source: 'local-routing-fallback', warning: `AWS route unavailable; ${error.message}` };
  }
}
