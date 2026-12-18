import { apiRequest } from './apiClient.js';

/**
 * Expects { recommendations: [{ id, title, detail, priority?, refs? }] } from the AWS (Lambda + Bedrock) endpoint.
 * Throws ApiError(API_NOT_CONFIGURED) when no backend is set. Never returns invented content.
 */
export async function requestRecommendations(payload) {
  const res = await apiRequest('/planning/recommendations', { method: 'POST', body: payload, timeoutMs: 60000 });
  if (!Array.isArray(res?.recommendations)) throw new Error('Unexpected response from planning API');
  return res.recommendations;
}
