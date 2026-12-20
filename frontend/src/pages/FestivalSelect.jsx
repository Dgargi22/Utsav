import FestivalCard from '../components/FestivalCard.jsx';
import { SectionHeading } from '../components/ui.jsx';
import { VENUE_LIST } from '../venues/registry.js';
import { isApiConfigured, isAwsMode } from '../services/apiClient.js';

export default function FestivalSelect() {
  const awsMode = isAwsMode();
  const cloudConfigured = isApiConfigured();
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading eyebrow="Festival workspace" title="Choose a digital twin">
        Each festival has a distinct venue graph, visual identity and crowd scenario. Switching festivals resets simulation state and closures.
      </SectionHeading>
      <div className="grid gap-6 lg:grid-cols-2">
        {VENUE_LIST.map((v) => <FestivalCard key={v.venue.id} venue={v} />)}
      </div>
      <p className="mt-8 rounded-xl border border-white/10 bg-white/[.025] px-4 py-3 text-sm text-ivory-300/70">
        {!awsMode
          ? 'Local mode is active. The JavaScript engine calculates all crowd movement and routing; no cloud credentials are required.'
          : cloudConfigured
            ? 'AWS mode is configured. Cloud requests use API Gateway and fall back to the local engine when unavailable.'
            : 'AWS mode is selected without an API base URL. Local fallback is active and no cloud credentials are required.'}
      </p>
    </section>
  );
}
