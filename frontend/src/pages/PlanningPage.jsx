import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Brain, CloudOff, Lightbulb, Loader2 } from 'lucide-react';
import { Badge, Card, EmptyState, SectionHeading } from '../components/ui.jsx';
import { useEngine } from '../sim/EngineProvider.jsx';
import { computeLayoutInsights } from '../sim/analysis/layoutInsights.js';
import { selectClosedEdges } from '../features/simulation/simulationSlice.js';
import { fetchRecommendations } from '../features/planning/planningSlice.js';
import { useSimClock } from '../sim/useSimClock.js';

export default function PlanningPage() {
  const { venue, graph, engine } = useEngine();
  const dispatch = useDispatch();
  const closed = useSelector(selectClosedEdges(venue.venue.id));
  const { status, recommendations, source, modelId, error } = useSelector((s) => s.planning);
  const clock = useSimClock(engine);
  const insights = useMemo(() => computeLayoutInsights(venue, graph, closed), [venue, graph, closed]);

  const request = () => {
    const hotspots = [...engine.edgeOccupancy.entries()].map(([edgeId, occupancy]) => {
      const edge = venue.edges.find((e) => e.id === edgeId);
      return { edgeId, occupancy, capacity: edge?.capacity, ratio: edge ? occupancy / Math.max(1, edge.capacity) : 0 };
    }).sort((a, b) => b.ratio - a.ratio).slice(0, 10);
    dispatch(fetchRecommendations({
      metrics: clock.metrics || {},
      congestionHotspots: hotspots,
      closures: closed,
      festivalContext: {
        festivalId: venue.venue.id,
        festivalName: venue.venue.name,
        festivalType: venue.venue.festivalType,
        schemaVersion: venue.schemaVersion,
        venueRevision: venue.venueRevision,
        layoutInsights: insights.map(({ id, title, detail }) => ({ id, title, detail })),
      },
    }));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <SectionHeading title="Layout observations">
          Calculated from the venue file with fixed rules. This is not AI output, and it updates when you close pathways.
        </SectionHeading>
        <div className="space-y-3">
          {insights.map((i) => (
            <Card key={i.id} className="p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-ivory-50">{i.title}</h3>
                <Badge tone={i.severity === 'watch' ? 'gold' : 'slate'}>{i.severity === 'watch' ? 'Worth a look' : 'Info'}</Badge>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ivory-300/85">{i.detail}</p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="AI planning recommendations">
          Sends the venue summary and your closures to the AWS planning service and shows whatever it returns.
        </SectionHeading>
        <Card className="p-5">
          <button type="button" onClick={request} disabled={status === 'loading'} className="btn-gold disabled:opacity-60">
            {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />}Get recommendations
          </button>
          <div className="mt-5">
            {status === 'idle' && <EmptyState icon={Lightbulb} title="No recommendations requested">Request recommendations to see AI suggestions for this layout.</EmptyState>}
            {status === 'failed' && (
              <EmptyState icon={CloudOff} title={error?.code === 'API_NOT_CONFIGURED' ? 'AWS service not connected' : 'Request failed'}>
                {error?.message}
              </EmptyState>
            )}
            {status === 'succeeded' && recommendations.length === 0 && <EmptyState icon={Lightbulb} title="No recommendations returned">The service responded without suggestions for this layout.</EmptyState>}
            {status === 'succeeded' && (
              <div>
                <p className="mb-3 text-xs text-ivory-300/70">
                  Source: <span className="text-emerald-300">{source === 'aws-bedrock' ? 'AWS Bedrock' : source}</span>
                  {modelId && <> · Model {modelId}</>}
                </p>
                <ul className="space-y-3">
                  {recommendations.map((r) => (
                    <li key={r.id ?? r.title} className="rounded-xl border border-white/10 p-4">
                      <p className="font-semibold text-ivory-50">{r.title}</p>
                      <p className="mt-1 text-sm text-ivory-300/85">{r.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
