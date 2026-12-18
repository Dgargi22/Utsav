import { congestionRoute } from '../routing.js';
import { error, json } from '../response.js';
import { parseBody, validateOptimize } from '../validation.js';

export async function handler(event) {
  try {
    const body = parseBody(event);
    validateOptimize(body);
    const route = congestionRoute(body.venue, {
      source: body.source,
      destination: body.destination,
      accessibilityOnly: body.accessibleOnly === true,
      closures: body.closures || [],
      occupancy: body.occupancy || {},
      waiting: body.waiting || {},
    });
    if (!route) return error(404, 'UNREACHABLE', 'No route satisfies the supplied constraints');
    return json(200, { route, source: 'aws', algorithm: 'congestion-aware-dijkstra' });
  } catch (e) {
    if (e instanceof SyntaxError) return error(400, 'INVALID_JSON', 'Request body is not valid JSON');
    return error(400, 'INVALID_REQUEST', e.message);
  }
}
