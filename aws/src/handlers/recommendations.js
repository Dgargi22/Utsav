import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { error, json } from '../response.js';
import { parseBody, validateRecommendations } from '../validation.js';

const client = new BedrockRuntimeClient({});

function parseRecommendations(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('Bedrock response did not contain JSON');
  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed.recommendations)
    || parsed.recommendations.some((r) => !r || typeof r.title !== 'string' || typeof r.detail !== 'string')) throw new Error('Bedrock response shape is invalid');
  return parsed.recommendations;
}

export function createRecommendationsHandler(bedrockClient = client) {
  return async (event) => {
    try {
      const body = parseBody(event);
      validateRecommendations(body);
      const modelId = process.env.BEDROCK_MODEL_ID;
      if (!modelId) return error(500, 'MODEL_NOT_CONFIGURED', 'BEDROCK_MODEL_ID is not configured');
      const prompt = `You are an organizer planning assistant. Use only the supplied metrics and context. Do not invent observations or safety claims. Return only JSON in this shape: {"recommendations":[{"id":"string","title":"string","detail":"string","priority":"low|medium|high","refs":["metric names"]}]}. Metrics: ${JSON.stringify(body.metrics)}. Congestion hotspots: ${JSON.stringify(body.congestionHotspots || [])}. Closures: ${JSON.stringify(body.closures || [])}. Festival context: ${JSON.stringify(body.festivalContext)}.`;
      const command = new ConverseCommand({
        modelId,
        messages: [{ role: 'user', content: [{ text: prompt }] }],
        system: [{ text: 'Return grounded, actionable organizer recommendations. Never claim real-world safety guarantees.' }],
        inferenceConfig: { maxTokens: 800, temperature: 0.2 },
      });
      const result = await bedrockClient.send(command);
      const text = result?.output?.message?.content?.[0]?.text;
      if (typeof text !== 'string') return error(502, 'MALFORMED_BEDROCK_RESPONSE', 'Bedrock returned no text');
      let recommendations;
      try { recommendations = parseRecommendations(text); } catch {
        return error(502, 'MALFORMED_BEDROCK_RESPONSE', 'Bedrock returned malformed JSON');
      }
      return json(200, { recommendations, source: 'aws-bedrock', modelId });
    } catch (e) {
      if (e instanceof SyntaxError) return error(400, 'INVALID_JSON', 'Request body is not valid JSON');
      const name = e?.name || '';
      if (name === 'ThrottlingException' || name === 'TooManyRequestsException') return error(429, 'BEDROCK_THROTTLED', 'Bedrock is throttled; retry later');
      if (name === 'AccessDeniedException' || name === 'UnrecognizedClientException') return error(403, 'BEDROCK_PERMISSION_DENIED', 'Bedrock access is denied');
      if (name === 'ResourceNotFoundException' || name === 'ValidationException') return error(503, 'BEDROCK_MODEL_UNAVAILABLE', 'Configured Bedrock model is unavailable');
      return error(502, 'BEDROCK_ERROR', 'Bedrock request failed');
    }
  };
}

export const handler = createRecommendationsHandler();
