import { apiRequest } from './apiClient.js';

export const saveRun = (run) => apiRequest('/simulations', { method: 'POST', body: run });
export const listRuns = (festivalId) => apiRequest(`/simulations?festivalId=${encodeURIComponent(festivalId)}`);

export async function requestOptimize(payload, { signal } = {}) {
  const res = await apiRequest('/optimize', { method: 'POST', body: payload, timeoutMs: 15000, signal });
  if (!res?.route || !Array.isArray(res.route.nodes) || !Array.isArray(res.route.edges)) {
    throw new Error('Unexpected response from optimize API');
  }
  return res;
}
