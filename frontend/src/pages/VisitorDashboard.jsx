import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Accessibility, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import SimulationViewport from '../viewport/SimulationViewport.jsx';
import { Badge, Card } from '../components/ui.jsx';
import { useEngine } from '../sim/EngineProvider.jsx';
import { selectClosedEdges } from '../features/simulation/simulationSlice.js';
import { setAccessibleOnly, setDestination } from '../features/ui/uiSlice.js';
import { attractionLabel, fmtInt } from '../lib/format.js';

export default function VisitorDashboard() {
  const { venue, engine, graph } = useEngine();
  const dispatch = useDispatch();
  const closed = useSelector(selectClosedEdges(venue.venue.id));
  const { accessibleOnly, destinationNodeId } = useSelector((s) => s.ui.visitor);
  const entrances = useMemo(() => graph.nodeIdsByType('entrance'), [graph]);

  const reach = useMemo(() => graph.reachableFrom(entrances, { accessibleOnly, blocked: new Set(closed) }), [graph, entrances, accessibleOnly, closed]);
  const dest = venue.attractions.find((a) => a.nodeId === destinationNodeId);
  const destNode = dest && venue.nodes.find((n) => n.id === dest.nodeId);
  const start = venue.nodes.find((n) => n.id === entrances[0]);
  const straight = destNode ? Math.hypot(destNode.position.x - start.position.x, destNode.position.z - start.position.z) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <Card className="p-3">
        <SimulationViewport
          venue={venue} engine={engine} closedEdgeIds={closed} showGraph={false} showLegend
          highlightNodeIds={destinationNodeId ? [destinationNodeId] : []}
          selection={destinationNodeId ? { type: 'node', id: destinationNodeId } : null}
          onSelect={(hit) => { if (hit?.type === 'node' && venue.attractions.some((a) => a.nodeId === hit.id)) dispatch(setDestination(hit.id)); }}
          className="h-[26rem] sm:h-[36rem]"
        />
      </Card>

      <div className="space-y-4">
        <Card className="p-5">
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-1 accent-amber-400" checked={accessibleOnly} onChange={(e) => dispatch(setAccessibleOnly(e.target.checked))} />
            <span>
              <span className="flex items-center gap-2 font-semibold text-ivory-50"><Accessibility size={16} className="text-gold-400" />Step-free routes only</span>
              <span className="text-sm text-ivory-300/75">Avoid pathways with steps when checking what you can reach.</span>
            </span>
          </label>
          {closed.length > 0 && (
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-rose-400/10 p-3 text-sm text-rose-200">
              <TriangleAlert size={16} className="mt-0.5 shrink-0" />{closed.length} pathway{closed.length > 1 ? 's are' : ' is'} closed by the organizer.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Where do you want to go?</h2>
          <ul className="mt-3 max-h-[22rem] space-y-1.5 overflow-auto pr-1">
            {venue.attractions.map((a) => {
              const ok = reach.has(a.nodeId);
              const active = a.nodeId === destinationNodeId;
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => dispatch(setDestination(a.nodeId))}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${active ? 'border-gold-400 bg-gold-400/10' : 'border-white/10 hover:border-white/25'}`}>
                    <span>
                      <span className="block text-sm font-semibold text-ivory-50">{a.name}</span>
                      <span className="text-xs text-ivory-300/70">{attractionLabel(a.type)}, holds {fmtInt(a.capacity)}</span>
                    </span>
                    <Badge tone={ok ? 'emerald' : 'rose'}>{ok ? 'Reachable' : 'No route'}</Badge>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-xl font-semibold">Your route</h2>
          {!dest && <p className="mt-2 text-sm text-ivory-300/70">Pick an attraction to see details.</p>}
          {dest && (
            <div className="mt-2 space-y-1.5 text-sm text-ivory-200">
              <p className="flex items-center gap-2"><CheckCircle2 size={15} className={reach.has(dest.nodeId) ? 'text-emerald-400' : 'text-rose-400'} />
                {reach.has(dest.nodeId) ? `You can reach ${dest.name} from ${start.name}.` : `No open ${accessibleOnly ? 'step-free ' : ''}route to ${dest.name}.`}</p>
              <p>Straight-line distance from the entrance: {fmtInt(straight)} m</p>
              <p>Most visitors stay {Math.round(dest.dwellSeconds.min / 60)}-{Math.round(dest.dwellSeconds.max / 60)} minutes.</p>
            </div>
          )}
          <p className="mt-3 flex items-start gap-2 text-xs text-ivory-300/65">
            <Info size={14} className="mt-0.5 shrink-0 text-gold-400" />
            Turn-by-turn and congestion-aware routes arrive with the routing engine.
          </p>
        </Card>
      </div>
    </div>
  );
}
