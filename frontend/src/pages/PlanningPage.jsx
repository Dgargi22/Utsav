import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Brain, CloudOff, Lightbulb, Loader2 } from 'lucide-react';
import { Badge, Card, EmptyState, SectionHeading } from '../components/ui.jsx';
import { useEngine } from '../sim/EngineProvider.jsx';
import { computeLayoutInsights, venueStats } from '../sim/analysis/layoutInsights.js';
import { selectClosedEdges } from '../features/simulation/simulationSlice.js';
import { fetchRecommendations } from '../features/planning/planningSlice.js';
import { useSimClock } from '../sim/useSimClock.js';
import { edgeName } from '../lib/format.js';

export default function PlanningPage() {
  const { venue, graph, engine } = useEngine();
  const dispatch = useDispatch();
  const closed = useSelector(selectClosedEdges(venue.venue.id));
  const visitorCount = useSelector((s) => s.simulation.visitorCount);
  const { status, recommendations, source, modelId, warning, error } = useSelector((s) => s.planning);
  const clock = useSimClock(engine);
  const insights = useMemo(() => computeLayoutInsights(venue, graph, closed), [venue, graph, closed]);
  const stats = useMemo(() => venueStats(venue), [venue]);
  const priorityRank = { high: 0, medium: 1, low: 2 };
  const orderedRecommendations = useMemo(
    () => [...recommendations].sort((a, b) => (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1)),
    [recommendations],
  );

  const request = () => {
    const hotspots = [...engine.edgeOccupancy.entries()].map(([edgeId, occupancy]) => {
      const edge = venue.edges.find((e) => e.id === edgeId);
      return {
        edgeId,
        label: edge ? edgeName(venue, edge) : edgeId,
        occupancy,
        capacity: edge?.capacity,
        ratio: edge ? occupancy / Math.max(1, edge.capacity) : 0,
      };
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
        requestedVisitors: visitorCount,
        totalAttractionCapacity: venue.attractions.reduce((sum, a) => sum + a.capacity, 0),
        stepFreeShare: stats.stepFreeShare,
        entranceNodes: graph.nodeIdsByType('entrance').map((id) => ({ id, name: graph.getNode(id).name })),
        exitNodes: graph.nodeIdsByType('exit').map((id) => ({ id, name: graph.getNode(id).name })),
      },
    }));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <SectionHeading eyebrow="Rule-based analysis" title="Layout observations">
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
        <SectionHeading eyebrow="Actionable recommendations" title="Prioritized planning recommendations">
          Uses live simulation metrics, congestion hotspots, closures and venue capacity.
          In AWS mode, successful Bedrock responses are shown; unavailable cloud requests fall back here.
        </SectionHeading>
        <Card className="p-5">
          <button type="button" onClick={request} disabled={status === 'loading'} className="btn-gold disabled:opacity-60">
            {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <Brain size={16} />}Get recommendations
          </button>
          <div className="mt-5">
            {status === 'idle' && <EmptyState icon={Lightbulb} title="No recommendations requested">Request recommendations to see rule-based suggestions for this layout.</EmptyState>}
            {status === 'failed' && (
              <EmptyState icon={CloudOff} title={error?.code === 'API_NOT_CONFIGURED' ? 'AWS service not connected' : 'Request failed'}>
                {error?.message}
              </EmptyState>
            )}
            {status === 'succeeded' && recommendations.length === 0 && <EmptyState icon={Lightbulb} title="No recommendations returned">The service responded without suggestions for this layout.</EmptyState>}
            {status === 'succeeded' && (
              <div>
                <p className="mb-3 text-xs text-ivory-300/70">
                  Source: <span className="text-emerald-300">{source === 'aws-bedrock' ? 'AWS Bedrock' : source?.startsWith('local') ? 'Local rule-based' : source}</span>
                  {modelId && <> · Model {modelId}</>}
                </p>
                {warning && <p className="mb-3 rounded-lg bg-rose-400/10 p-3 text-sm text-rose-200">{warning}</p>}
                <ul className="space-y-3">
                  {orderedRecommendations.map((r) => (
                    <li key={r.id ?? r.title} className="recommendation-card flex gap-4 border border-white/10 bg-white/[.025] p-4">
                      <span className="recommendation-priority" aria-hidden="true">{(r.priority || 'medium').slice(0, 1).toUpperCase()}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-semibold text-ivory-50">{r.title}</p>
                          <Badge tone={r.priority === 'high' ? 'rose' : r.priority === 'low' ? 'slate' : 'gold'}>
                            {r.priority || 'medium'} priority
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-ivory-300/85">{r.detail}</p>
                      </div>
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
