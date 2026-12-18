export const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
export const fmtM = (n, d = 0) => `${Number(n).toFixed(d)} m`;
export const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const typeLabel = (t) => ({ entrance: 'Entrance', exit: 'Exit', attraction: 'Attraction', junction: 'Junction' }[t] ?? t);
export const attractionLabel = (t) => t.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const nodeName = (venue, id) => venue.nodes.find((n) => n.id === id)?.name ?? id;
export const edgeName = (venue, e) => `${nodeName(venue, e.from)} to ${nodeName(venue, e.to)}`;
