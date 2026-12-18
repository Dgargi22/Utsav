import { Navigate, Route, Routes } from 'react-router-dom';
import { Footer, Navbar } from './components/SiteChrome.jsx';
import Landing from './pages/Landing.jsx';
import FestivalSelect from './pages/FestivalSelect.jsx';
import FestivalLayout from './pages/FestivalLayout.jsx';
import OrganizerDashboard from './pages/OrganizerDashboard.jsx';
import VisitorDashboard from './pages/VisitorDashboard.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import PlanningPage from './pages/PlanningPage.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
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
      </main>
      <Footer />
    </div>
  );
}
