import { Link } from 'react-router-dom';
import { Accessibility, Brain, Cpu, Map, Route, ShieldAlert, Box } from 'lucide-react';
import VenueMiniMap from '../components/VenueMiniMap.jsx';
import { Badge, Card, SectionHeading } from '../components/ui.jsx';
import { VENUE_LIST } from '../venues/registry.js';

const FEATURES = [
  { icon: Map, title: 'Venues as walkable graphs', text: 'Gates, attractions and junctions connected by pathways with real length, width, capacity and step-free status.', ready: true },
  { icon: ShieldAlert, title: 'Pathway closures', text: 'Close a pathway on the map and see which attractions and exits lose their connection.', ready: true },
  { icon: Accessibility, title: 'Step-free reachability', text: 'Check every attraction against the step-free network from the entrance.', ready: true },
  { icon: Cpu, title: 'Agent-based crowd simulation', text: 'Thousands of visitors walking the graph, with surges at the countdown stage.', ready: false },
  { icon: Route, title: 'Congestion-aware routing', text: 'Dijkstra routes that react to crowded and closed pathways.', ready: false },
  { icon: Brain, title: 'AI planning advice', text: 'Recommendations from AWS Bedrock, compared against a baseline run.', ready: false },
  { icon: Box, title: '3D view in Unity', text: 'The same venue and crowd streamed into a WebGL 3D scene.', ready: false },
];

export default function Landing() {
  const hero = VENUE_LIST[0];
  return (
    <>
      <section className="stars relative overflow-hidden">
        <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-gold-400/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] text-ivory-50 sm:text-6xl">
              Know where the crowd will go before the gates open.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ivory-200/85">
              Utsav turns a festival site into a map of pathways, capacities and attractions, so organizers can find
              bottlenecks early and visitors can find their way.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/festivals" className="btn-gold">Choose a festival</Link>
              <a href="#platform" className="btn-ghost">See what is built</a>
            </div>
          </div>
          <div className="rounded-3xl border border-gold-400/20 bg-midnight-900/60 p-5 shadow-2xl shadow-black/40">
            <VenueMiniMap venue={hero} animate className="h-auto w-full" />
            <p className="mt-3 text-center text-sm text-ivory-300/70">{hero.venue.name}: drawn from the venue file at true pathway widths.</p>
          </div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading title="What works now and what comes next">
          The foundation is in place: shared venue files, the organizer and visitor dashboards, and the simulation core they will plug into.
        </SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text, ready }) => (
            <Card key={title} className="p-5">
              <div className="flex items-start justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-400/10 text-gold-400"><Icon size={20} /></span>
                <Badge tone={ready ? 'emerald' : 'slate'}>{ready ? 'Available' : 'Planned'}</Badge>
              </div>
              <h3 className="mt-4 font-semibold text-ivory-50">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ivory-300/75">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <Card className="flex flex-col items-start justify-between gap-6 bg-gradient-to-r from-emerald-900/40 to-midnight-800/60 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-ivory-50">Two venues are ready to explore.</h2>
            <p className="mt-1 text-ivory-300/80">A Christmas market with a narrow central lane, and a New Year site with a countdown-stage bottleneck.</p>
          </div>
          <Link to="/festivals" className="btn-gold shrink-0">Open the venues</Link>
        </Card>
      </section>
    </>
  );
}
