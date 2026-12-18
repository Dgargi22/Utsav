// Generates shared/venues/*.venue.json. Distances/capacities are computed from node geometry so
// graph coordinates always match the layout. Run: node shared/tools/generate-venues.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateVenue } from '../validate/validateVenue.js';

const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../venues');
const DEFAULTS = { maxDensityPerM2: 2.0, freeWalkSpeedMps: 1.34, specificFlowPerMeterSecond: 1.3 };
const r2 = (v) => Math.round(v * 100) / 100;
const ASSET_CATEGORY = {
  EntranceGate: 'common', ExitGate: 'common', FoodStall: 'common', PerformanceStage: 'common',
  FirstAidBooth: 'common', RestBench: 'common', ChristmasTree: 'christmas', ChristmasMarketStall: 'christmas',
  SantaPavilion: 'christmas', CountdownClockTower: 'newyear', CountdownStage: 'newyear',
  CelebrationArch: 'newyear', NewYearPhotoBooth: 'newyear',
};
const assetRef = (name) => ({ category: ASSET_CATEGORY[name], name, file: `fbx/${ASSET_CATEGORY[name]}/${name}.fbx` });

// n(id, type, name, x, z, options)   options: capacity, attr, dwell[min,max], pop, asset, accessible
const n = (id, type, name, x, z, o = {}) => ({ id, type, name, x, z, ...o });
// e(a, b, width, options)            options: accessible=false => stairs, surface, tags
const e = (a, b, width, o = {}) => ({ a, b, width, ...o });

function build(cfg) {
  const P = cfg.prefix;
  const nid = (s) => `${P}.${s}`;
  const nodes = [];
  const attractions = [];
  const pos = new Map();
  for (const d of cfg.nodes) {
    const node = {
      id: nid(d.id), type: d.type, name: d.name, position: { x: d.x, z: d.z },
      capacity: d.capacity ?? (d.type === 'junction' ? 40 : 300), accessible: d.accessible ?? true,
    };
    if (d.asset) node.assetRef = assetRef(d.asset);
    if (d.attr) {
      const aid = `${P}.att.${d.id}`;
      node.attractionId = aid;
      attractions.push({
        id: aid, nodeId: node.id, type: d.attr, name: d.name, capacity: node.capacity,
        dwellSeconds: { min: d.dwell[0], max: d.dwell[1] }, popularity: d.pop, assetRef: assetRef(d.asset),
      });
    }
    pos.set(d.id, d);
    nodes.push(node);
  }
  const edges = cfg.edges.map((d) => {
    const a = pos.get(d.a), b = pos.get(d.b);
    if (!a || !b) throw new Error(`unknown node in edge ${d.a}-${d.b}`);
    const distance = r2(Math.hypot(a.x - b.x, a.z - b.z));
    const accessible = d.accessible ?? true;
    return {
      id: `${nid(d.a)}__${nid(d.b)}`, from: nid(d.a), to: nid(d.b), bidirectional: true, distance, width: d.width,
      capacity: Math.round(distance * d.width * DEFAULTS.maxDensityPerM2),
      flowCapacity: r2(d.width * DEFAULTS.specificFlowPerMeterSecond),
      accessible, blocked: false, surface: d.surface ?? (accessible ? 'paved' : 'stairs'), tags: d.tags ?? [],
    };
  });
  const xs = nodes.map((q) => q.position.x), zs = nodes.map((q) => q.position.z), m = 10;
  const bounds = {
    minX: Math.floor((Math.min(...xs) - m) / 2) * 2, maxX: Math.ceil((Math.max(...xs) + m) / 2) * 2,
    minZ: Math.floor((Math.min(...zs) - m) / 2) * 2, maxZ: Math.ceil((Math.max(...zs) + m) / 2) * 2,
  };
  return {
    schemaVersion: '1.0.0', venueRevision: 1, venue: cfg.venue,
    world: { units: 'meters', coordinateSystem: 'unity-xz', bounds },
    defaults: DEFAULTS, nodes, edges, attractions,
  };
}

const christmas = {
  prefix: 'chr',
  venue: {
    id: 'christmas-market', name: 'Christmas Market', festivalType: 'christmas',
    tagline: 'Wooden stalls, a central tree and one narrow lane through the middle.',
    description: 'A west-to-east market with a narrow central pathway past the tree and wider alternative loops to the north and south.',
    theme: { primary: '#0f5c3a', accent: '#f1c24b' },
  },
  nodes: [
    n('entrance', 'entrance', 'Main Entrance Gate', -56, 0, { capacity: 400, asset: 'EntranceGate' }),
    n('gate_plaza', 'junction', 'Entry Plaza', -44, 0, { capacity: 120 }),
    n('central_w', 'junction', 'West Crossing', -24, 0, { capacity: 60 }),
    n('tree', 'attraction', 'Central Christmas Tree', 0, 0, { attr: 'tree', capacity: 300, dwell: [45, 150], pop: 0.9, asset: 'ChristmasTree' }),
    n('central_e', 'junction', 'East Crossing', 24, 0, { capacity: 60 }),
    n('exit_plaza', 'junction', 'Exit Plaza', 44, 0, { capacity: 120 }),
    n('exit_east', 'exit', 'East Exit Gate', 56, 0, { capacity: 400, asset: 'ExitGate' }),
    n('nw_junction', 'junction', 'North-West Junction', -24, 18),
    n('stalls_north', 'attraction', 'North Market Stalls', -8, 22, { attr: 'market_stalls', capacity: 180, dwell: [120, 420], pop: 0.8, asset: 'ChristmasMarketStall' }),
    n('north_mid', 'junction', 'North Mid Junction', 10, 22),
    n('santa', 'attraction', 'Santa Pavilion', 26, 22, { attr: 'santa_pavilion', capacity: 80, dwell: [240, 600], pop: 0.7, asset: 'SantaPavilion' }),
    n('ne_junction', 'junction', 'North-East Junction', 38, 14),
    n('stalls_inner', 'attraction', 'Inner Market Stalls', 0, 10, { attr: 'market_stalls', capacity: 120, dwell: [90, 300], pop: 0.6, asset: 'ChristmasMarketStall' }),
    n('sw_junction', 'junction', 'South-West Junction', -24, -18),
    n('food_court', 'attraction', 'Food Court', -8, -22, { attr: 'food_court', capacity: 220, dwell: [300, 900], pop: 0.85, asset: 'FoodStall' }),
    n('south_mid', 'junction', 'South Mid Junction', 10, -22),
    n('stage', 'attraction', 'Performance Stage', 26, -24, { attr: 'stage', capacity: 600, dwell: [600, 1800], pop: 0.75, asset: 'PerformanceStage' }),
    n('se_junction', 'junction', 'South-East Junction', 38, -16),
    n('exit_south', 'exit', 'South Exit Gate', 10, -38, { capacity: 300, asset: 'ExitGate' }),
    n('rest_area', 'attraction', 'Rest Area', -34, -10, { attr: 'rest_area', capacity: 60, dwell: [180, 600], pop: 0.4, asset: 'RestBench' }),
    n('first_aid', 'attraction', 'First-Aid Station', -34, 12, { attr: 'first_aid', capacity: 20, dwell: [300, 900], pop: 0.05, asset: 'FirstAidBooth' }),
  ],
  edges: [
    e('entrance', 'gate_plaza', 6, { tags: ['main_route'] }),
    e('gate_plaza', 'central_w', 2.5, { tags: ['main_route', 'narrow_central'] }),
    e('central_w', 'tree', 2.5, { tags: ['main_route', 'narrow_central'] }),
    e('tree', 'central_e', 2.5, { tags: ['main_route', 'narrow_central'] }),
    e('central_e', 'exit_plaza', 2.5, { tags: ['main_route', 'narrow_central'] }),
    e('exit_plaza', 'exit_east', 6, { tags: ['main_route'] }),
    e('gate_plaza', 'nw_junction', 4, { tags: ['alternative'] }),
    e('gate_plaza', 'first_aid', 3),
    e('first_aid', 'nw_junction', 3),
    e('central_w', 'nw_junction', 3.5),
    e('nw_junction', 'stalls_north', 4, { tags: ['alternative'] }),
    e('stalls_north', 'north_mid', 4, { tags: ['alternative'] }),
    e('north_mid', 'santa', 4, { tags: ['alternative'] }),
    e('santa', 'ne_junction', 4, { accessible: false, tags: ['alternative'] }),
    e('ne_junction', 'exit_plaza', 4, { tags: ['alternative'] }),
    e('tree', 'stalls_inner', 2.5),
    e('stalls_inner', 'north_mid', 2.5, { accessible: false, surface: 'cobble' }),
    e('gate_plaza', 'sw_junction', 4, { tags: ['alternative'] }),
    e('gate_plaza', 'rest_area', 3),
    e('rest_area', 'sw_junction', 3, { surface: 'gravel' }),
    e('central_w', 'sw_junction', 3.5),
    e('sw_junction', 'food_court', 4, { tags: ['alternative'] }),
    e('food_court', 'south_mid', 4, { tags: ['alternative'] }),
    e('south_mid', 'stage', 4, { tags: ['alternative'] }),
    e('stage', 'se_junction', 4, { accessible: false, tags: ['alternative'] }),
    e('se_junction', 'exit_plaza', 4, { tags: ['alternative'] }),
    e('south_mid', 'exit_south', 4),
  ],
};

const newYear = {
  prefix: 'nye',
  venue: {
    id: 'new-year-celebration', name: 'New Year Celebration', festivalType: 'new_year',
    tagline: 'A wide plaza, a clock tower and one narrow neck to the countdown stage.',
    description: 'A west-to-east venue where most paths converge on the countdown stage; the main avenue narrows to a 3 m neck before the stage, with wider north and south alternatives.',
    theme: { primary: '#1b1f6b', accent: '#f1c24b' },
  },
  nodes: [
    n('entrance', 'entrance', 'Main Entrance Gate', -64, 0, { capacity: 800, asset: 'EntranceGate' }),
    n('gate_plaza', 'junction', 'Entry Concourse', -52, 0, { capacity: 200 }),
    n('plaza', 'attraction', 'Celebration Plaza', -20, 0, { attr: 'celebration_plaza', capacity: 3000, dwell: [300, 1800], pop: 0.9, asset: 'CelebrationArch' }),
    n('clock_junction', 'junction', 'Clock Tower Junction', 6, 0, { capacity: 120 }),
    n('clock_tower', 'attraction', 'Countdown Clock Tower', 6, -8, { attr: 'clock_tower', capacity: 400, dwell: [60, 300], pop: 0.7, asset: 'CountdownClockTower' }),
    n('neck_west', 'junction', 'Stage Approach West', 24, 0, { capacity: 80 }),
    n('neck_east', 'junction', 'Stage Approach East', 34, 0, { capacity: 80 }),
    n('stage', 'attraction', 'Countdown Stage', 46, 0, { attr: 'countdown_stage', capacity: 2500, dwell: [900, 3600], pop: 1.0, asset: 'CountdownStage' }),
    n('north_1', 'junction', 'North Junction 1', -8, 24),
    n('north_2', 'junction', 'North Junction 2', 16, 28),
    n('north_3', 'junction', 'North Junction 3', 38, 24),
    n('south_1', 'junction', 'South Junction 1', -8, -24),
    n('south_2', 'junction', 'South Junction 2', 16, -28),
    n('south_3', 'junction', 'South Junction 3', 38, -24),
    n('food_a', 'attraction', 'North Food Stalls', 16, 38, { attr: 'food_stalls', capacity: 200, dwell: [240, 720], pop: 0.8, asset: 'FoodStall' }),
    n('food_b', 'attraction', 'South Food Stalls', -32, -28, { attr: 'food_stalls', capacity: 200, dwell: [240, 720], pop: 0.8, asset: 'FoodStall' }),
    n('photo_booth', 'attraction', 'Photo Booth', 16, -40, { attr: 'photo_booth', capacity: 40, dwell: [120, 360], pop: 0.5, asset: 'NewYearPhotoBooth' }),
    n('rest_area', 'attraction', 'Rest Area', -8, -38, { attr: 'rest_area', capacity: 80, dwell: [180, 600], pop: 0.4, asset: 'RestBench' }),
    n('first_aid', 'attraction', 'First-Aid Station', -8, 38, { attr: 'first_aid', capacity: 20, dwell: [300, 900], pop: 0.05, asset: 'FirstAidBooth' }),
    n('exit_ne', 'exit', 'North-East Exit Gate', 64, 36, { capacity: 600, asset: 'ExitGate' }),
    n('exit_se', 'exit', 'South-East Exit Gate', 64, -36, { capacity: 600, asset: 'ExitGate' }),
  ],
  edges: [
    e('entrance', 'gate_plaza', 8, { tags: ['main_route'] }),
    e('gate_plaza', 'plaza', 5, { tags: ['main_route'] }),
    e('plaza', 'clock_junction', 6, { tags: ['main_route'] }),
    e('clock_junction', 'clock_tower', 4),
    e('clock_junction', 'neck_west', 6, { tags: ['main_route'] }),
    e('neck_west', 'neck_east', 3, { tags: ['main_route', 'bottleneck'] }),
    e('neck_east', 'stage', 6, { tags: ['main_route'] }),
    e('plaza', 'north_1', 4, { tags: ['alternative'] }),
    e('north_1', 'north_2', 4.5, { tags: ['alternative'] }),
    e('north_2', 'north_3', 4.5, { tags: ['alternative'] }),
    e('north_3', 'stage', 4, { tags: ['alternative'] }),
    e('clock_junction', 'north_1', 3),
    e('neck_west', 'north_2', 2, { accessible: false }),
    e('neck_east', 'north_3', 2.5),
    e('north_2', 'food_a', 3),
    e('north_1', 'first_aid', 3),
    e('plaza', 'south_1', 4, { tags: ['alternative'] }),
    e('south_1', 'south_2', 4.5, { tags: ['alternative'] }),
    e('south_2', 'south_3', 4.5, { tags: ['alternative'] }),
    e('south_3', 'stage', 4, { tags: ['alternative'] }),
    e('clock_junction', 'south_1', 3),
    e('neck_east', 'south_3', 2.5),
    e('south_1', 'food_b', 3.5),
    e('south_1', 'rest_area', 3),
    e('south_2', 'photo_booth', 3),
    e('north_3', 'exit_ne', 5),
    e('south_3', 'exit_se', 5),
  ],
};

mkdirSync(outDir, { recursive: true });
let failed = false;
for (const [file, cfg] of [['christmas_market.venue.json', christmas], ['new_year_celebration.venue.json', newYear]]) {
  const venue = build(cfg);
  const { valid, errors } = validateVenue(venue);
  if (!valid) { failed = true; console.error(`INVALID ${file}\n  ` + errors.join('\n  ')); continue; }
  writeFileSync(resolve(outDir, file), JSON.stringify(venue, null, 2) + '\n');
  console.log(`${file}: ${venue.nodes.length} nodes, ${venue.edges.length} edges, ${venue.attractions.length} attractions`);
}
process.exit(failed ? 1 : 0);
