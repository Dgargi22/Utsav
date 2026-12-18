import { apiRequest } from './apiClient.js';

export const getRunSummaries = (festivalId) => apiRequest(`/analytics/${encodeURIComponent(festivalId)}/summaries`);
