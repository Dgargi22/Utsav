import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Canvas2DRenderer } from './Canvas2DRenderer.js';
import { attractionLabel, typeLabel } from '../lib/format.js';

export default function Canvas2DViewport({
  venue, engine = null, className = '', interactive = true, closedEdgeIds = [], selection = null, onSelect,
  highlightNodeIds = [], routeNodeIds = [], showGraph = true, showLabels = true, showAgents = true, showLegend = true,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const dirty = useRef(true);
  const drag = useRef(null);
  const [tip, setTip] = useState(null);

  const closed = useMemo(() => new Set(closedEdgeIds), [closedEdgeIds]);
  const highlight = useMemo(() => new Set(highlightNodeIds), [highlightNodeIds]);
  const optsRef = useRef({});
  optsRef.current = { engine, interactive, closed, selected: selection, highlight, route: routeNodeIds, showGraph, showLabels, showAgents };

  useEffect(() => { dirty.current = true; }, [closed, selection, highlight, routeNodeIds, showGraph, showLabels, showAgents]);

  useEffect(() => {
    const canvas = canvasRef.current, wrap = wrapRef.current;
    const r = new Canvas2DRenderer(canvas);
    rendererRef.current = r;
    const ro = new ResizeObserver(() => {
      const { width, height } = wrap.getBoundingClientRect();
      r.resize(Math.max(1, width), Math.max(1, height), window.devicePixelRatio || 1);
      dirty.current = true;
    });
    ro.observe(wrap);
    const onWheel = (e) => {
      if (!optsRef.current.interactive) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      r.zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.0015));
      dirty.current = true;
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    let raf = 0;
    const loop = () => {
      const o = optsRef.current;
      if (dirty.current || o.engine?.status === 'running') { dirty.current = false; r.render(o.engine?.getFrame() ?? null, o); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); canvas.removeEventListener('wheel', onWheel); };
  }, []);

  useEffect(() => { rendererRef.current?.setVenue(venue); dirty.current = true; }, [venue]);

  const local = (e) => { const rect = canvasRef.current.getBoundingClientRect(); return [e.clientX - rect.left, e.clientY - rect.top]; };
  const describe = (hit) => {
    if (!hit) return null;
    if (hit.type === 'node') {
      const n = venue.nodes.find((x) => x.id === hit.id);
      const a = venue.attractions.find((x) => x.nodeId === hit.id);
      return { title: n.name, lines: [a ? attractionLabel(a.type) : typeLabel(n.type), `Capacity ${n.capacity}`] };
    }
    const e = venue.edges.find((x) => x.id === hit.id);
    return { title: 'Pathway', lines: [`${e.distance} m long, ${e.width} m wide`, e.accessible ? 'Step-free' : 'Has steps', closed.has(e.id) ? 'Closed' : 'Open'] };
  };

  const onPointerDown = (e) => {
    if (!interactive) return;
    canvasRef.current.setPointerCapture(e.pointerId);
    const [x, y] = local(e);
    drag.current = { x, y, moved: false };
  };
  const onPointerMove = (e) => {
    const [x, y] = local(e);
    const d = drag.current;
    if (d) {
      const dx = x - d.x, dy = y - d.y;
      if (d.moved || Math.hypot(dx, dy) > 3) {
        d.moved = true; d.x = x; d.y = y;
        rendererRef.current.panBy(dx, dy);
        dirty.current = true; setTip(null);
      }
      return;
    }
    const hit = rendererRef.current.hitTest(x, y);
    const next = describe(hit);
    setTip((prev) => (next ? { ...next, x, y } : prev ? null : prev));
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && onSelect) { const [x, y] = local(e); onSelect(rendererRef.current.hitTest(x, y)); }
  };
  const zoomBtn = (f) => { const r = rendererRef.current; r.zoomAt(r.cssW / 2, r.cssH / 2, f); dirty.current = true; };

  return (
    <div ref={wrapRef} className={`relative overflow-hidden rounded-xl bg-midnight-950 ${className}`}>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full touch-none ${interactive ? 'cursor-crosshair' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerLeave={() => setTip(null)}
        role="img" aria-label={`${venue.venue.name} venue map`}
      />
      {tip && (
        <div className="pointer-events-none absolute z-10 max-w-52 rounded-lg border border-white/10 bg-midnight-900/95 px-3 py-2 text-xs shadow-lg" style={{ left: Math.min(tip.x + 14, 9999), top: tip.y + 14 }}>
          <p className="font-semibold text-ivory-100">{tip.title}</p>
          {tip.lines.map((l) => <p key={l} className="text-ivory-300/80">{l}</p>)}
        </div>
      )}
      {interactive && (
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          {[[ZoomIn, 'Zoom in', () => zoomBtn(1.3)], [ZoomOut, 'Zoom out', () => zoomBtn(1 / 1.3)], [Maximize2, 'Fit venue', () => { rendererRef.current.fit(); dirty.current = true; }]].map(([Icon, label, fn]) => (
            <button key={label} type="button" onClick={fn} aria-label={label} title={label}
              className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-midnight-900/80 text-ivory-200 transition hover:border-gold-400/50 hover:text-gold-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400">
              <Icon size={16} />
            </button>
          ))}
        </div>
      )}
      {showLegend && (
        <div className="pointer-events-none absolute bottom-3 right-3 hidden gap-3 rounded-lg bg-midnight-900/80 px-3 py-2 text-[11px] text-ivory-200 sm:flex">
          {[['#34d399', 'Entrance'], ['#fb7185', 'Exit'], ['#f1c24b', 'Attraction'], ['#f59e0b', 'Steps']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: c }} />{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}
