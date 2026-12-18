import FestivalCard from '../components/FestivalCard.jsx';
import { SectionHeading } from '../components/ui.jsx';
import { VENUE_LIST } from '../venues/registry.js';

export default function FestivalSelect() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading title="Which festival are you planning?">
        Each festival has its own venue layout. Switching festivals resets the simulation and any pathway closures.
      </SectionHeading>
      <div className="grid gap-6 md:grid-cols-2">
        {VENUE_LIST.map((v) => <FestivalCard key={v.venue.id} venue={v} />)}
      </div>
      <p className="mt-8 text-sm text-ivory-300/60">More festivals are added by dropping a new venue file into the shared folder.</p>
    </section>
  );
}
