import { apiRequest } from './apiClient.js';

export const saveRun = (run) => apiRequest('/simulations', { method: 'POST', body: run });
export const listRuns = (festivalId) => apiRequest(`/simulations?festivalId=${encodeURIComponent(festivalId)}`);
