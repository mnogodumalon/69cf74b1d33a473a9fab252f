import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import { WorkflowPlaceholders } from '@/components/WorkflowPlaceholders';
import AdminPage from '@/pages/AdminPage';
import RegulatorienVerwaltungPage from '@/pages/RegulatorienVerwaltungPage';
import EsgKategorienKriterienPage from '@/pages/EsgKategorienKriterienPage';
import LieferantenStammdatenPage from '@/pages/LieferantenStammdatenPage';
import EsgDatenmeldungPage from '@/pages/EsgDatenmeldungPage';
import DokumenteZertifikatePage from '@/pages/DokumenteZertifikatePage';

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <ActionsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<><div className="mb-8"><WorkflowPlaceholders /></div><DashboardOverview /></>} />
              <Route path="regulatorien-verwaltung" element={<RegulatorienVerwaltungPage />} />
              <Route path="esg-kategorien-&-kriterien" element={<EsgKategorienKriterienPage />} />
              <Route path="lieferanten-stammdaten" element={<LieferantenStammdatenPage />} />
              <Route path="esg-datenmeldung" element={<EsgDatenmeldungPage />} />
              <Route path="dokumente-&-zertifikate" element={<DokumenteZertifikatePage />} />
              <Route path="admin" element={<AdminPage />} />
            </Route>
          </Routes>
        </ActionsProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}
