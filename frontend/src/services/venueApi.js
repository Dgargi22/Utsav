import { apiRequest, isApiConfigured } from './apiClient.js';
import { getVenue, VENUE_LIST } from '../venues/registry.js';
import { validateVenue } from '@shared/validate/validateVenue.js';

/** Remote venue when the API is configured, otherwise the bundled JSON. */
export async function fetchVenue(id) {
  if (!isApiConfigured()) return getVenue(id);
  const venue = await apiRequest(`/venues/${encodeURIComponent(id)}`);
  const { valid, errors } = validateVenue(venue);
  if (!valid) throw new Error(`Invalid venue from API: ${errors[0]}`);
  return venue;
}
export async function listVenues() {
  return isApiConfigured() ? apiRequest('/venues') : VENUE_LIST.map((v) => v.venue);
}
