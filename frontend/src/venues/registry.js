import christmas from '@shared/venues/christmas_market.venue.json';
import newYear from '@shared/venues/new_year_celebration.venue.json';
import { validateVenue } from '@shared/validate/validateVenue.js';

// Add Diwali / Dussehra later by generating a venue JSON and appending it here.
const ALL = [christmas, newYear];

export const VENUES = Object.fromEntries(ALL.map((v) => [v.venue.id, v]));
export const VENUE_LIST = ALL;
export const getVenue = (id) => VENUES[id] ?? null;

if (import.meta.env?.DEV) {
  for (const v of ALL) {
    const { valid, errors } = validateVenue(v);
    if (!valid) console.warn(`[venue:${v.venue.id}] invalid`, errors);
  }
}
