import { apiRequest } from './apiClient.js';
import { getApiMode } from './apiClient.js';
import { generateLocalRecommendations } from './localRecommendations.js';

/**
 * Expects { recommendations: [{ id, title, detail, priority?, refs? }], source, modelId }.
 * Throws ApiError(API_NOT_CONFIGURED) when no backend is set. Never returns invented content.
 */
export async function requestRecommendations(payload) {
  if (getApiMode() === 'local') return generateLocalRecommendations(payload);
  try {
    const res = await apiRequest('/recommendations', { method: 'POST', body: payload, timeoutMs: 60000 });
    if (!Array.isArray(res?.recommendations)) throw new Error('Unexpected response from planning API');
    return { recommendations: res.recommendations, source: res.source || 'aws-bedrock', modelId: res.modelId };
  } catch (error) {
    const local = generateLocalRecommendations(payload);
    return {
      ...local,
      source: 'local-rule-based-fallback',
      warning: `AWS recommendations unavailable; ${error.message}`,
    };
  }
}
