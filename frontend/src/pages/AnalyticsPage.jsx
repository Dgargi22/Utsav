import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Gauge, LineChart, Timer, Users } from 'lucide-react';
import { Card, EmptyState, SectionHeading, StatCard } from '../components/ui.jsx';
import { useEngine } from '../sim/EngineProvider.jsx';
import { edgeName } from '../lib/format.js';
import { runScenarioComparison } from '../sim/engine/SimulationEngine.js';
import { runAdded } from '../features/analytics/analyticsSlice.js';

const AXIS = { stroke: 'var(--festival-text-muted)', fontSize: 11 };
const TIP = { contentStyle: { background: 'var(--festival-panel)', border: '1px solid var(--festival-border)', borderRadius: 8, color: 'var(--festival-text)' } };

export default function AnalyticsPage() {
  const { venue } = useEngine();
  const dispatch = useDispatch();
  const simulation = useSelector((s) => s.simulation);
  const runs = useSelector((s) => s.analytics.runs).filter((r) => r.festivalId === venue.venue.id);
  const baseline = [...runs].reverse().find((r) => r.label === 'baseline');
  const optimized = [...runs].reverse().find((r) => r.label === 'optimized');

  const pathways = useMemo(() => [...venue.edges].sort((a, b) => b.capacity - a.capacity).slice(0, 12)
    .map((e) => ({ name: edgeName(venue, e).replace(' to ', ' > '), capacity: e.capacity, accessible: e.accessible })), [venue]);
  const attractions = useMemo(() => [...venue.attractions].sort((a, b) => b.capacity - a.capacity).map((a) => ({ name: a.name, capacity: a.capacity })), [venue]);
  const widths = useMemo(() => {
    const bins = [['up to 2.5 m', 2.5], ['up to 3.5 m', 3.5], ['up to 4.5 m', 4.5], ['wider', Infinity]];
    let prev = 0;
    return bins.map(([label, max]) => { const m = venue.edges.filter((e) => e.width > prev && e.width <= max); prev = max; return { label, count: m.length, length: Math.round(m.reduce((s, e) => s + e.distance, 0)) }; });
  }, [venue]);
  const metricKeys = baseline && optimized ? [...new Set([...Object.keys(baseline.metrics), ...Object.keys(optimized.metrics)])] : [];
  const runComparison = () => {
    const result = runScenarioComparison(venue, {
      count: simulation.visitorCount, seed: 42, duration: 300, scenario: simulation.scenario,
    });
    const createdAt = new Date().toISOString();
    const id = `${venue.venue.id}-${Date.now()}`;
    dispatch(runAdded({ id: `${id}-baseline`, festivalId: venue.venue.id, label: 'baseline', createdAt, metrics: result.baseline }));
    dispatch(runAdded({ id: `${id}-optimized`, festivalId: venue.venue.id, label: 'optimized', createdAt, metrics: result.optimized }));
  };
  const exportRuns = (format) => {
    const rows = [baseline, optimized].filter(Boolean);
    const content = format === 'json' ? JSON.stringify(rows, null, 2)
      : ['label,metric,value', ...rows.flatMap((run) => Object.entries(run.metrics).map(([key, value]) => `${run.label},${key},${value}`))].join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${venue.venue.id}-routing.${format}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className="space-y-8">
      <SectionHeading eyebrow="Analytics" title="Venue capacity profile">
        Figures below come straight from the venue file (distance x width x design density). They describe the layout, not simulated crowds.
      </SectionHeading>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold">Pathway capacity (top 12, persons)</h3>
          <div className="h-[34rem]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pathways} layout="vertical" margin={{ top: 8, right: 38, bottom: 8, left: 4 }}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} />
                <XAxis type="number" {...AXIS} tickCount={5} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={190}
                  {...AXIS}
                  interval={0}
                  tickFormatter={(name) => name.length > 26 ? `${name.slice(0, 25)}…` : name}
                />
                <Tooltip
                  {...TIP}
                  cursor={{ fill: 'rgba(255,255,255,.05)' }}
                  formatter={(value) => [`${value} persons`, 'Pathway capacity']}
                />
                <Bar dataKey="capacity" radius={[0, 4, 4, 0]} minPointSize={2}>
                  {pathways.map((p) => <Cell key={p.name} fill={p.accessible ? 'var(--festival-accent-soft)' : 'var(--festival-accent)'} />)}
                  <LabelList dataKey="capacity" position="right" fill="var(--festival-text)" fontSize={10} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-ivory-300/70">Light bars are step-free; accent bars have steps. Hover a bar for the full pathway name.</p>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-semibold">Attraction capacity (persons)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attractions} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} />
                <XAxis type="number" {...AXIS} /><YAxis type="category" dataKey="name" width={150} {...AXIS} />
                <Tooltip {...TIP} cursor={{ fill: 'rgba(255,255,255,.05)' }} />
                <Bar dataKey="capacity" fill="var(--festival-accent-soft)" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-3 font-semibold">Pathways by width</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={widths}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} />
                <XAxis dataKey="label" {...AXIS} /><YAxis allowDecimals={false} {...AXIS} />
                <Tooltip {...TIP} cursor={{ fill: 'rgba(255,255,255,.05)' }} formatter={(v, n) => [v, n === 'count' ? 'pathways' : 'metres of path']} />
                <Bar dataKey="count" fill="var(--festival-accent-soft)" radius={[4, 4, 0, 0]} /><Bar dataKey="length" fill="var(--festival-accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-ivory-300/70">Green: number of pathways. Blue: total length in metres.</p>
        </Card>
      </div>

      <SectionHeading eyebrow="Routing comparison" title="Baseline and optimized runs">
        Compare identical pre-generated demand (seed 42, 300 s, current visitor count and scenario).
      </SectionHeading>
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" className="btn-gold" onClick={runComparison}>Run comparison</button>
          {baseline && optimized && (
            <>
              <button type="button" className="btn-ghost" onClick={() => exportRuns('csv')}>Export CSV</button>
              <button type="button" className="btn-ghost" onClick={() => exportRuns('json')}>Export JSON</button>
            </>
          )}
        </div>
        {!(baseline && optimized) ? (
          <EmptyState icon={LineChart} title="No simulation runs yet">
            Run the comparison to calculate baseline and congestion-aware metrics for the current scenario.
          </EmptyState>
        ) : (
          <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard icon={Gauge} label="Optimized completion" value={`${Math.round(optimized.metrics.completionRate * 100)}%`} hint="of generated demand" />
            <StatCard icon={Timer} label="Optimized average wait" value={`${optimized.metrics.averageWaitSeconds.toFixed(1)} s`} hint="per arrived visitor" />
            <StatCard icon={Users} label="Optimized peak occupancy" value={optimized.metrics.peakOccupancy} hint="persons on one pathway" />
          </div>
          <table className="w-full text-left text-sm">
            <thead className="text-ivory-300/70"><tr><th className="py-2 font-medium">Metric</th><th className="font-medium">Baseline</th><th className="font-medium">Optimized</th><th className="text-right font-medium">Change</th></tr></thead>
            <tbody>
              {metricKeys.map((k) => {
                const a = baseline.metrics[k], b = optimized.metrics[k];
                const pct = a ? ((b - a) / a) * 100 : null;
                return <tr key={k} className="border-t border-white/5"><td className="py-2">{k}</td><td>{a ?? '-'}</td><td>{b ?? '-'}</td><td className="text-right">{pct === null ? '-' : `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`}</td></tr>;
              })}
            </tbody>
          </table>
          </>
        )}
      </Card>
    </div>
  );
}
