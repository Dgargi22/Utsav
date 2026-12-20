import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Info, Pause, Play, RotateCcw, Ruler, Route, Users, Footprints } from 'lucide-react';
import SimulationViewport from '../viewport/SimulationViewport.jsx';
import { Badge, Card, SectionHeading, StatCard } from '../components/ui.jsx';
import { useEngine } from '../sim/EngineProvider.jsx';
import { useSimClock } from '../sim/useSimClock.js';
import { venueStats } from '../sim/analysis/layoutInsights.js';
import {
  selectClosedEdges, setRoutingMode, setScenario, setSpeed, setStatus, setVisitorCount, toggleEdgeClosed,
} from '../features/simulation/simulationSlice.js';
import { setSelection, toggleViewportOption } from '../features/ui/uiSlice.js';
import { edgeName, fmtInt, fmtM, fmtTime, nodeName } from '../lib/format.js';

export default function OrganizerDashboard() {
  const { venue, engine } = useEngine();
  const dispatch = useDispatch();
  const festivalId = venue.venue.id;
  const status = useSelector((s) => s.simulation.status);
  const speed = useSelector((s) => s.simulation.speed);
  const visitorCount = useSelector((s) => s.simulation.visitorCount);
  const routingMode = useSelector((s) => s.simulation.routingMode);
  const scenario = useSelector((s) => s.simulation.scenario);
  const closed = useSelector(selectClosedEdges(festivalId));
  const { viewport, selection } = useSelector((s) => s.ui);
  const clock = useSimClock(engine);
  const stats = useMemo(() => venueStats(venue), [venue]);
  const selEdge = selection.type === 'edge' ? venue.edges.find((e) => e.id === selection.id) : null;
  const selNode = selection.type === 'node' ? venue.nodes.find((n) => n.id === selection.id) : null;
  const selAtt = selNode && venue.attractions.find((a) => a.nodeId === selNode.id);
  const toggle = (edgeId) => dispatch(toggleEdgeClosed({ festivalId, edgeId }));
  const metrics = clock.metrics;
  const scenarioOptions = festivalId === 'christmas-market'
    ? [['none', 'Normal demand'], ['tree-crowding', 'Christmas tree crowding'], ['food-queue', 'Food queues'], ['exit-surge', 'Exit surge']]
    : [['none', 'Normal demand'], ['countdown-surge', 'Countdown surge'], ['food-queue', 'Food queues'], ['exit-surge', 'Exit surge']];

  return (
    <div className="space-y-6">
      <SectionHeading eyebrow="Live operations" title="Run the festival, then respond">
        Start the simulation, inspect live crowd pressure and close a pathway from the map or the compact operations table.
      </SectionHeading>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Route} label="Pathways" value={stats.edgeCount} hint={`${fmtInt(stats.totalPathLength)} m in total`} />
        <StatCard icon={Ruler} label="Narrowest pathway" value={fmtM(stats.narrowestWidth, 1)} />
        <StatCard icon={Users} label="Attraction capacity" value={fmtInt(stats.attractionCapacity)} hint={`${stats.attractionCount} attractions`} />
        <StatCard icon={Footprints} label="Step-free pathways" value={`${Math.round(stats.stepFreeShare * 100)}%`} />
      </div>

      {metrics && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard icon={Users} label="Arrived" value={fmtInt(metrics.arrived)} hint={`${visitorCount} visitors requested`} />
          <StatCard icon={Footprints} label="Completed" value={fmtInt(metrics.completed)} hint={`${Math.round(metrics.completionRate * 100)}% completion`} />
          <StatCard icon={Route} label="Average wait" value={`${metrics.averageWaitSeconds.toFixed(1)} s`} hint={`${fmtInt(metrics.queued)} queue entries`} />
          <StatCard icon={Ruler} label="Peak occupancy" value={fmtInt(metrics.peakOccupancy)} hint="persons on one pathway" />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-white/[.025] p-3">
            {status === 'running'
              ? <button type="button" className="btn-gold" onClick={() => dispatch(setStatus('paused'))}><Pause size={16} />Pause</button>
              : <button type="button" className="btn-gold" onClick={() => dispatch(setStatus('running'))}><Play size={16} />{status === 'paused' ? 'Resume' : 'Start'}</button>}
            <button type="button" className="btn-ghost" onClick={() => dispatch(setStatus('idle'))}><RotateCcw size={16} />Reset</button>
            <label className="flex items-center gap-2 text-sm text-ivory-200">
              Speed
              <select value={speed} onChange={(e) => dispatch(setSpeed(Number(e.target.value)))} className="rounded-lg border border-white/15 bg-midnight-800 px-2 py-1.5">
                {[1, 2, 5, 10].map((v) => <option key={v} value={v}>{v}x</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-ivory-200">
              Visitors
              <select value={visitorCount} onChange={(e) => dispatch(setVisitorCount(Number(e.target.value)))} className="rounded-lg border border-white/15 bg-midnight-800 px-2 py-1.5">
                {[50, 100, 150, 200].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-ivory-200">
              Routing
              <select value={routingMode} onChange={(e) => dispatch(setRoutingMode(e.target.value))} className="rounded-lg border border-white/15 bg-midnight-800 px-2 py-1.5">
                <option value="baseline">Shortest distance</option>
                <option value="congestion">Congestion-aware</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-ivory-200">
              Scenario
              <select value={scenario} onChange={(e) => dispatch(setScenario(e.target.value))} className="rounded-lg border border-white/15 bg-midnight-800 px-2 py-1.5">
                {scenarioOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
              <Badge tone={status === 'running' ? 'emerald' : 'slate'}>{status}</Badge>
              <span className="text-ivory-300/80">Time {fmtTime(clock.time)}</span>
              <span className="text-ivory-300/80">Visitors {clock.agentCount}</span>
            </div>
          </div>
          <div className="mb-2 flex items-center justify-between">
            <p className="panel-kicker">Live festival map</p>
            <span className="text-xs text-ivory-300/60">Select a pathway to manage closure</span>
          </div>
          <SimulationViewport
            venue={venue} engine={engine} closedEdgeIds={closed} selection={selection.type ? selection : null}
            onSelect={(hit) => dispatch(setSelection(hit))} showGraph={viewport.showGraph} showLabels={viewport.showLabels} showAgents={viewport.showAgents}
            className="h-[26rem] sm:h-[34rem]"
          />
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ivory-200">
            {[['showGraph', 'Pathway graph'], ['showLabels', 'Labels'], ['showAgents', 'Visitors']].map(([k, l]) => (
              <label key={k} className="flex items-center gap-2"><input type="checkbox" className="accent-amber-400" checked={viewport[k]} onChange={() => dispatch(toggleViewportOption(k))} />{l}</label>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-2 text-xs text-ivory-300/70">
            <Info size={14} className="mt-0.5 shrink-0 text-gold-400" />
            Crowd values are calculated by the JavaScript engine. Select a pathway on the map to close or reopen it.
          </p>
        </Card>

        <Card className="p-5">
          <p className="panel-kicker">Map selection</p>
          <h2 className="mt-2 font-display text-xl font-semibold">Selection details</h2>
          {!selNode && !selEdge && <p className="mt-3 text-sm text-ivory-300/70">Click a node or pathway on the map.</p>}
          {selNode && (
            <div className="mt-3 space-y-1 text-sm">
              <p className="font-semibold text-ivory-50">{selNode.name}</p>
              <p className="text-ivory-300/80">Capacity {selNode.capacity} persons</p>
              <p className="text-ivory-300/80">At ({selNode.position.x}, {selNode.position.z}) m</p>
              {selAtt && <p className="text-ivory-300/80">Dwell {selAtt.dwellSeconds.min}-{selAtt.dwellSeconds.max} s</p>}
              <p className="break-all pt-1 text-xs text-ivory-300/50">{selNode.id}</p>
            </div>
          )}
          {selEdge && (
            <div className="mt-3 space-y-1 text-sm">
              <p className="font-semibold text-ivory-50">{edgeName(venue, selEdge)}</p>
              <p className="text-ivory-300/80">{selEdge.distance} m long, {selEdge.width} m wide</p>
              <p className="text-ivory-300/80">Capacity {selEdge.capacity} persons, {selEdge.flowCapacity} persons/s</p>
              <p className="text-ivory-300/80">{selEdge.accessible ? 'Step-free' : 'Has steps'}</p>
              <button type="button" onClick={() => toggle(selEdge.id)} className={`mt-3 ${closed.includes(selEdge.id) ? 'btn-gold' : 'btn-ghost'}`}>
                {closed.includes(selEdge.id) ? 'Reopen pathway' : 'Close pathway'}
              </button>
            </div>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-display text-xl font-semibold">All pathways</h2>
        <div className="mt-3 max-h-80 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-midnight-900 text-ivory-300/70"><tr>
              <th className="py-2 pr-3 font-medium">Pathway</th><th className="px-3 font-medium">Length</th><th className="px-3 font-medium">Width</th>
              <th className="px-3 font-medium">Capacity</th><th className="px-3 font-medium">Access</th><th className="pl-3 text-right font-medium">Status</th>
            </tr></thead>
            <tbody>
              {venue.edges.map((e) => (
                <tr key={e.id} className="border-t border-white/5">
                  <td className="py-2 pr-3 text-ivory-100">{nodeName(venue, e.from)} to {nodeName(venue, e.to)}</td>
                  <td className="px-3">{e.distance} m</td><td className="px-3">{e.width} m</td><td className="px-3">{e.capacity}</td>
                  <td className="px-3">{e.accessible ? 'Step-free' : 'Steps'}</td>
                  <td className="pl-3 text-right">
                    <button type="button" onClick={() => toggle(e.id)} className={closed.includes(e.id) ? 'text-rose-300 underline' : 'text-ivory-300/70 underline hover:text-gold-300'}>
                      {closed.includes(e.id) ? 'Closed - reopen' : 'Open - close'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
