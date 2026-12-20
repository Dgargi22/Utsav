import { Link } from 'react-router-dom';
import { Gauge, MapPinned, Users } from 'lucide-react';
import VenueMiniMap from './VenueMiniMap.jsx';
import { Card } from './ui.jsx';
import { venueStats } from '../sim/analysis/layoutInsights.js';
import { fmtInt } from '../lib/format.js';
import FestivalBackground from './FestivalBackground.jsx';

export default function FestivalCard({ venue }) {
  const s = venueStats(venue);
  const id = venue.venue.id;
  const christmas = venue.venue.festivalType === 'christmas';
  return (
    <Card className="group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-gold-400/30">
      <div className={`relative overflow-hidden p-5 ${christmas ? 'bg-emerald-950/70' : 'bg-black/80'}`}>
        <FestivalBackground festivalId={id} compact />
        <div className="absolute right-4 top-4 rounded-full border border-white/10 bg-midnight-950/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-ivory-200">
          {christmas ? 'Christmas' : 'New Year'}
        </div>
        <VenueMiniMap venue={venue} className="relative z-10 h-44 w-full" />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-3xl font-semibold text-ivory-50">{venue.venue.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ivory-300/80">{venue.venue.tagline}</p>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          {[[MapPinned, s.attractionCount, 'attractions'], [Gauge, s.edgeCount, 'pathways'], [Users, fmtInt(s.attractionCapacity), 'total capacity']].map(([Icon, v, l]) => (
            <div key={l}><Icon size={14} className="mb-1 text-gold-400" /><dt className="sr-only">{l}</dt><dd className="font-semibold text-ivory-100">{v}</dd><p className="text-xs text-ivory-300/60">{l}</p></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/festival/${id}/organizer`} className="btn-gold">Plan as organizer</Link>
          <Link to={`/festival/${id}/visitor`} className="btn-ghost">Navigate as visitor</Link>
        </div>
      </div>
    </Card>
  );
}
