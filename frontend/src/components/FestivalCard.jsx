import { Link } from 'react-router-dom';
import { Gauge, MapPinned, Users } from 'lucide-react';
import VenueMiniMap from './VenueMiniMap.jsx';
import { Card } from './ui.jsx';
import { venueStats } from '../sim/analysis/layoutInsights.js';
import { fmtInt } from '../lib/format.js';

export default function FestivalCard({ venue }) {
  const s = venueStats(venue);
  const id = venue.venue.id;
  const christmas = venue.venue.festivalType === 'christmas';
  return (
    <Card className="group flex flex-col overflow-hidden">
      <div className={`relative p-5 ${christmas ? 'bg-gradient-to-br from-emerald-900/60 to-midnight-900' : 'bg-gradient-to-br from-midnight-600/60 to-midnight-900'}`}>
        <VenueMiniMap venue={venue} className="h-44 w-full" />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-2xl font-semibold text-ivory-50">{venue.venue.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-ivory-300/80">{venue.venue.tagline}</p>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          {[[MapPinned, s.attractionCount, 'attractions'], [Gauge, s.edgeCount, 'pathways'], [Users, fmtInt(s.attractionCapacity), 'total capacity']].map(([Icon, v, l]) => (
            <div key={l}><Icon size={14} className="mb-1 text-gold-400" /><dt className="sr-only">{l}</dt><dd className="font-semibold text-ivory-100">{v}</dd><p className="text-xs text-ivory-300/60">{l}</p></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/festival/${id}/organizer`} className="btn-gold">Open organizer view</Link>
          <Link to={`/festival/${id}/visitor`} className="btn-ghost">Visitor view</Link>
        </div>
      </div>
    </Card>
  );
}
