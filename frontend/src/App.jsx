import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Footer, Navbar } from './components/SiteChrome.jsx';
import FestivalBackground from './components/FestivalBackground.jsx';
import { Loader2 } from 'lucide-react';

const FestivalSelect = lazy(() => import('./pages/FestivalSelect.jsx'));
const FestivalLayout = lazy(() => import('./pages/FestivalLayout.jsx'));
const OrganizerDashboard = lazy(() => import('./pages/OrganizerDashboard.jsx'));
const VisitorDashboard = lazy(() => import('./pages/VisitorDashboard.jsx'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage.jsx'));
const PlanningPage = lazy(() => import('./pages/PlanningPage.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function RouteLoader() {
  return (
    <div className="grid min-h-[55vh] place-items-center" role="status" aria-label="Loading page">
      <Loader2 className="animate-spin text-gold-400" size={28} />
    </div>
  );
}

export default function App() {
  const selectedFestivalId = useSelector((state) => state.festival.selectedFestivalId);
  const location = useLocation();
  const festivalId = selectedFestivalId || 'christmas-market';
  const dashboard = location.pathname.startsWith('/festival/');

  return (
    <div
      className="app-shell flex min-h-screen flex-col"
      data-festival={festivalId}
    >
      <FestivalBackground fixed compact={dashboard} />
      <Navbar />
      <main className="relative z-10 flex-1">
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Navigate to="/festivals" replace />} />
            <Route path="/festivals" element={<FestivalSelect />} />
            <Route path="/festival/:festivalId" element={<FestivalLayout />}>
              <Route index element={<Navigate to="organizer" replace />} />
              <Route path="organizer" element={<OrganizerDashboard />} />
              <Route path="visitor" element={<VisitorDashboard />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="planning" element={<PlanningPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
