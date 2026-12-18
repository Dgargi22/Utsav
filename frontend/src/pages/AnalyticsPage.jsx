import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { LineChart } from 'lucide-react';
import { Card, EmptyState, SectionHeading } from '../components/ui.jsx';
import { useEngine } from '../sim/EngineProvider.jsx';
import { edgeName } from '../lib/format.js';

const AXIS = { stroke: '#b3bde6', fontSize: 11 };
const TIP = { contentStyle: { background: '#0d1432', border: '1px solid rgba(255,255,255,.15)', borderRadius: 8, color: '#fbf7ec' } };

export default function AnalyticsPage() {
  const { venue } = useEngine();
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

  return (
    <div className="space-y-8">
      <SectionHeading title="Venue capacity profile">
        Figures below come straight from the venue file (distance x width x design density). They describe the layout, not simulated crowds.
      </SectionHeading>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold">Pathway capacity (top 12, persons)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pathways} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} />
                <XAxis type="number" {...AXIS} /><YAxis type="category" dataKey="name" width={150} {...AXIS} />
                <Tooltip {...TIP} cursor={{ fill: 'rgba(255,255,255,.05)' }} />
                <Bar dataKey="capacity" radius={[0, 4, 4, 0]}>{pathways.map((p) => <Cell key={p.name} fill={p.accessible ? '#34d399' : '#f59e0b'} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-ivory-300/70">Green pathways are step-free; amber ones have steps.</p>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-semibold">Attraction capacity (persons)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attractions} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} />
                <XAxis type="number" {...AXIS} /><YAxis type="category" dataKey="name" width={150} {...AXIS} />
                <Tooltip {...TIP} cursor={{ fill: 'rgba(255,255,255,.05)' }} />
                <Bar dataKey="capacity" fill="#f1c24b" radius={[0, 4, 4, 0]} />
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
                <Bar dataKey="count" fill="#34d399" radius={[4, 4, 0, 0]} /><Bar dataKey="length" fill="#5668b3" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-ivory-300/70">Green: number of pathways. Blue: total length in metres.</p>
        </Card>
      </div>

      <SectionHeading title="Baseline and optimized runs">Compare a baseline simulation with an optimized one once runs exist.</SectionHeading>
      <Card className="p-5">
        {!(baseline && optimized) ? (
          <EmptyState icon={LineChart} title="No simulation runs yet">
            Run results will appear here after the agent simulation is built or when runs are loaded from the AWS API.
          </EmptyState>
        ) : (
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
        )}
      </Card>
    </div>
  );
}
