import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/layout/Header';
import { NavGuardProvider } from './components/NavGuard';
import HomePage from './pages/HomePage';
import NewTaskPage from './pages/NewTaskPage';
import MatchcraftFlowPage from './pages/MatchcraftFlowPage';
import ManualFlowPage from './pages/ManualFlowPage';
import MetaFlowPage from './pages/MetaFlowPage';
import OutputPage from './pages/OutputPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <NavGuardProvider>
        <div className="min-h-screen flex flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/new" element={<NewTaskPage />} />
              <Route path="/new/matchcraft" element={<MatchcraftFlowPage />} />
              <Route path="/new/manual" element={<ManualFlowPage />} />
              <Route path="/new/meta" element={<MetaFlowPage />} />
              <Route path="/output/:taskId" element={<OutputPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/history" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </NavGuardProvider>
    </BrowserRouter>
  );
}
