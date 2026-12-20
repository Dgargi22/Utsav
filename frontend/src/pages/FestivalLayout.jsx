import { useEffect } from 'react';
import { NavLink, Navigate, Outlet, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { BarChart3, Brain, LayoutDashboard, Navigation } from 'lucide-react';
import { EngineProvider } from '../sim/EngineProvider.jsx';
import { getVenue, VENUE_LIST } from '../venues/registry.js';
import { festivalSelected } from '../features/festival/festivalSlice.js';
import { resetSimulation } from '../features/simulation/simulationSlice.js';
import { resetUi } from '../features/ui/uiSlice.js';
import { planningReset } from '../features/planning/planningSlice.js';

const TABS = [
  ['organizer', 'Organizer', LayoutDashboard],
  ['visitor', 'Visitor', Navigation],
  ['analytics', 'Analytics', BarChart3],
  ['planning', 'Recommendations', Brain],
];

export default function FestivalLayout() {
  const { festivalId } = useParams();
  const venue = getVenue(festivalId);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!venue) return undefined;
    dispatch(festivalSelected(festivalId));
    return () => {
      dispatch(resetSimulation({ festivalId }));
      dispatch(resetUi());
      dispatch(planningReset());
    };
  }, [dispatch, festivalId, venue]);

  if (!venue) return <Navigate to="/festivals" replace />;
  const tab = ({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition ${isActive ? 'bg-gold-400 text-midnight-950 shadow-sm' : 'text-ivory-200 hover:bg-white/5'}`;

  return (
    <EngineProvider festivalId={festivalId}>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="panel-kicker">Digital twin workspace</p>
            <h1 className="font-display text-3xl font-semibold text-ivory-50">{venue.venue.name}</h1>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {VENUE_LIST.filter((v) => v.venue.id !== festivalId).map((v) => (
                <NavLink key={v.venue.id} to={`/festival/${v.venue.id}/organizer`} className="text-ivory-300/70 underline-offset-4 hover:text-gold-300 hover:underline">
                  Switch to {v.venue.name}
                </NavLink>
              ))}
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-midnight-900/80 p-1 shadow-lg shadow-black/15" aria-label="Festival sections">
            {TABS.map(([to, label, Icon]) => (
              <NavLink key={to} to={`/festival/${festivalId}/${to}`} className={tab}><Icon size={16} />{label}</NavLink>
            ))}
          </nav>
        </div>
        <Outlet />
      </div>
    </EngineProvider>
  );
}
