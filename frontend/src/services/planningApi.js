import { apiRequest } from './apiClient.js';

/**
 * Expects { recommendations: [{ id, title, detail, priority?, refs? }], source, modelId }.
 * Throws ApiError(API_NOT_CONFIGURED) when no backend is set. Never returns invented content.
 */
export async function requestRecommendations(payload) {
  const res = await apiRequest('/recommendations', { method: 'POST', body: payload, timeoutMs: 60000 });
  if (!Array.isArray(res?.recommendations)) throw new Error('Unexpected response from planning API');
  return { recommendations: res.recommendations, source: res.source || 'aws-bedrock', modelId: res.modelId };
}
