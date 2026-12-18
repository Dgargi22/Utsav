// Pure canvas renderer. World = Unity XZ meters; +Z is up on screen. No React, no simulation logic.
const NODE_STYLE = {
  entrance: { fill: '#34d399', r: 2.4, label: 'IN' },
  exit: { fill: '#fb7185', r: 2.4, label: 'OUT' },
  attraction: { fill: '#f1c24b', r: 3 },
  junction: { fill: '#cbd5e1', r: 1.1 },
};
const GLYPH = {
  tree: '\u{1F384}', market_stalls: '\u{1F381}', food_court: '\u{1F372}', santa_pavilion: '\u{1F385}', stage: '\u{1F3A4}',
  rest_area: '\u{1FA91}', first_aid: '+', clock_tower: '\u{1F55B}', countdown_stage: '\u{1F386}',
  celebration_plaza: '\u2728', food_stalls: '\u{1F362}', photo_booth: '\u{1F4F8}',
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Canvas2DRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.venue = null;
    this.nodeById = new Map();
    this.attrByNode = new Map();
    this.view = { cx: 0, cz: 0, zoom: 1 };
    this.cssW = 0;
    this.cssH = 0;
    this.baseScale = 1;
    this.autoFit = true;
  }

  setVenue(venue) {
    this.venue = venue;
    this.nodeById = new Map(venue.nodes.map((n) => [n.id, n]));
    this.attrByNode = new Map(venue.attractions.map((a) => [a.nodeId, a]));
    this.fit();
  }

  resize(w, h, dpr) {
    this.cssW = w; this.cssH = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.dpr = dpr;
    if (this.autoFit) this.fit();
  }

  fit() {
    this.autoFit = true;
    if (!this.venue || !this.cssW) return;
    const b = this.venue.world.bounds;
    this.baseScale = Math.min(this.cssW / (b.maxX - b.minX), this.cssH / (b.maxZ - b.minZ)) * 0.94;
    this.view = { cx: (b.minX + b.maxX) / 2, cz: (b.minZ + b.maxZ) / 2, zoom: 1 };
  }

  get scale() { return this.baseScale * this.view.zoom; }
  toScreen(x, z) { return [this.cssW / 2 + (x - this.view.cx) * this.scale, this.cssH / 2 - (z - this.view.cz) * this.scale]; }
  toWorld(sx, sy) { return [this.view.cx + (sx - this.cssW / 2) / this.scale, this.view.cz - (sy - this.cssH / 2) / this.scale]; }

  zoomAt(sx, sy, factor) {
    this.autoFit = false;
    const [wx, wz] = this.toWorld(sx, sy);
    this.view.zoom = clamp(this.view.zoom * factor, 0.6, 14);
    this.view.cx = wx - (sx - this.cssW / 2) / this.scale;
    this.view.cz = wz + (sy - this.cssH / 2) / this.scale;
  }
  panBy(dx, dy) { this.autoFit = false; this.view.cx -= dx / this.scale; this.view.cz += dy / this.scale; }

  hitTest(sx, sy) {
    if (!this.venue) return null;
    let best = null, bestD = Infinity;
    for (const n of this.venue.nodes) {
      const [px, py] = this.toScreen(n.position.x, n.position.z);
      const d = Math.hypot(px - sx, py - sy);
      const r = Math.max(8, NODE_STYLE[n.type].r * this.scale);
      if (d <= r && d < bestD) { best = { type: 'node', id: n.id }; bestD = d; }
    }
    if (best) return best;
    for (const e of this.venue.edges) {
      const a = this.nodeById.get(e.from), b = this.nodeById.get(e.to);
      const [x1, y1] = this.toScreen(a.position.x, a.position.z), [x2, y2] = this.toScreen(b.position.x, b.position.z);
      const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
      const t = clamp(((sx - x1) * dx + (sy - y1) * dy) / len2, 0, 1);
      const d = Math.hypot(sx - (x1 + t * dx), sy - (y1 + t * dy));
      if (d <= Math.max(7, (e.width * this.scale) / 2) && d < bestD) { best = { type: 'edge', id: e.id }; bestD = d; }
    }
    return best;
  }

  render(frame, o = {}) {
    const { ctx, venue } = this;
    if (!venue || !this.cssW) return;
    const { showGraph = true, showLabels = true, showAgents = true, closed = new Set(), selected, highlight = new Set(), route = [] } = o;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#080c22';
    ctx.fillRect(0, 0, this.cssW, this.cssH);

    const b = venue.world.bounds;
    const [gx0, gy0] = this.toScreen(b.minX, b.maxZ), [gx1, gy1] = this.toScreen(b.maxX, b.minZ);
    ctx.fillStyle = '#0e1740';
    ctx.strokeStyle = 'rgba(241,194,75,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(gx0, gy0, gx1 - gx0, gy1 - gy0, 14) : ctx.rect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    ctx.fill();
    ctx.stroke();

    if (this.scale > 3) {
      ctx.strokeStyle = 'rgba(180,196,255,0.06)';
      ctx.beginPath();
      for (let x = Math.ceil(b.minX / 10) * 10; x <= b.maxX; x += 10) { const [sx] = this.toScreen(x, 0); ctx.moveTo(sx, gy0); ctx.lineTo(sx, gy1); }
      for (let z = Math.ceil(b.minZ / 10) * 10; z <= b.maxZ; z += 10) { const [, sy] = this.toScreen(0, z); ctx.moveTo(gx0, sy); ctx.lineTo(gx1, sy); }
      ctx.stroke();
    }

    ctx.lineCap = 'round';
    const pathwayState = new Map((frame?.pathways || []).map((p) => [p.id, p]));
    for (const e of venue.edges) {
      const a = this.nodeById.get(e.from), c = this.nodeById.get(e.to);
      const [x1, y1] = this.toScreen(a.position.x, a.position.z), [x2, y2] = this.toScreen(c.position.x, c.position.z);
      const isClosed = closed.has(e.id);
      const state = pathwayState.get(e.id);
      const congestion = state?.congestion || 0;
      const isSel = selected?.type === 'edge' && selected.id === e.id;
      ctx.setLineDash([]);
      ctx.lineWidth = Math.max(2, e.width * this.scale);
      ctx.strokeStyle = isClosed ? 'rgba(251,113,133,0.5)' : congestion > 0.75 ? 'rgba(251,113,133,0.85)'
        : congestion > 0.45 ? 'rgba(245,158,11,0.8)' : congestion > 0.15 ? 'rgba(52,211,153,0.72)'
          : isSel ? 'rgba(241,194,75,0.55)' : 'rgba(233,223,195,0.2)';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (showGraph) {
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = isClosed ? '#fb7185' : e.accessible ? 'rgba(233,223,195,0.6)' : '#f59e0b';
        ctx.setLineDash(isClosed ? [6, 5] : e.accessible ? [] : [3, 4]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.setLineDash([]);
      }
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      if (isClosed) {
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(mx - 6, my - 6); ctx.lineTo(mx + 6, my + 6); ctx.moveTo(mx + 6, my - 6); ctx.lineTo(mx - 6, my + 6); ctx.stroke();
      } else if (e.tags?.includes('bottleneck')) {
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2); ctx.stroke();
      }
    }

    if (route.length > 1) {
      ctx.strokeStyle = '#f1c24b'; ctx.lineWidth = 4; ctx.beginPath();
      route.forEach((id, i) => { const n = this.nodeById.get(id); const [x, y] = this.toScreen(n.position.x, n.position.z); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    for (const n of venue.nodes) {
      const st = NODE_STYLE[n.type];
      const [x, y] = this.toScreen(n.position.x, n.position.z);
      const r = Math.max(st.r * this.scale, n.type === 'junction' ? 3 : 9);
      if (n.type === 'junction' && !showGraph) continue;
      const isSel = selected?.type === 'node' && selected.id === n.id;
      ctx.fillStyle = st.fill;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (isSel || highlight.has(n.id)) {
        ctx.strokeStyle = isSel ? '#fff0bf' : '#34d399'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke();
      }
      const att = this.attrByNode.get(n.id);
      if (n.type === 'attraction' && att) {
        ctx.font = `${Math.round(r * 1.15)}px "Segoe UI Emoji","Apple Color Emoji",sans-serif`;
        ctx.fillStyle = '#080c22'; ctx.textBaseline = 'middle';
        ctx.fillText(GLYPH[att.type] ?? '\u2605', x, y + 1);
      } else if (st.label) {
        ctx.font = `700 ${Math.round(r * 0.7)}px "Plus Jakarta Sans Variable",sans-serif`;
        ctx.fillStyle = '#080c22'; ctx.textBaseline = 'middle';
        ctx.fillText(st.label, x, y + 1);
      }
      if (showLabels && n.type !== 'junction') {
        ctx.font = '600 11px "Plus Jakarta Sans Variable",system-ui,sans-serif';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,12,34,0.9)';
        ctx.strokeText(n.name, x, y + r + 4);
        ctx.fillStyle = '#fbf7ec';
        ctx.fillText(n.name, x, y + r + 4);
      }
    }

    if (showAgents && frame && frame.agentCount > 0) {
      ctx.fillStyle = '#fff0bf';
      const { x: ax, z: az } = frame.agents;
      for (let i = 0; i < frame.agentCount; i++) { const [sx, sy] = this.toScreen(ax[i], az[i]); ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3); }
    }

    if (frame?.queues?.length) {
      ctx.fillStyle = '#fb7185';
      ctx.font = '700 10px "Plus Jakarta Sans Variable",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const queue of frame.queues) {
        const n = this.nodeById.get(queue.nodeId);
        if (!n) continue;
        const [sx, sy] = this.toScreen(n.position.x, n.position.z);
        ctx.beginPath(); ctx.arc(sx + 10, sy - 10, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#080c22'; ctx.fillText(String(queue.count), sx + 10, sy - 10);
        ctx.fillStyle = '#fb7185';
      }
    }

    // 10 m scale bar
    const len = 10 * this.scale, bx = 16, by = this.cssH - 18;
    ctx.strokeStyle = '#fbf7ec'; ctx.lineWidth = 2; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + len, by); ctx.lineTo(bx + len, by - 4); ctx.stroke();
    ctx.font = '600 11px "Plus Jakarta Sans Variable",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#fbf7ec'; ctx.fillText('10 m', bx + len + 8, by + 3);
  }
}
