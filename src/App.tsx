import { useState } from 'react';
import TopBar from './components/layout/TopBar';
import SettingsPanel from './components/layout/SettingsPanel';
import KronosLanding from './pages/KronosLanding';
import MAC3Hub from './pages/MAC3Hub';
import Dashboard from './pages/Dashboard';
import CriticalRisks from './pages/CriticalRisks';
import Tickets from './pages/Tickets';
import Deliverables from './pages/Deliverables';
import Audit from './pages/Audit';
import MAC2Module from './pages/MAC2Module';
import MAC1Module from './pages/MAC1Module';
import Login from './pages/Login';
import LeadWorkspacePage from './pages/LeadWorkspacePage';
import DeliveryWorkspacePage from './pages/DeliveryWorkspacePage';
import MOALeadWorkspace from './pages/MOALeadWorkspace';
import MOELeadWorkspace from './pages/MOELeadWorkspace';
import BAWorkspace from './pages/BAWorkspace';
import MOEWorkspace from './pages/MOEWorkspace';
import KronosChat from './components/chatbot/KronosChat';
import { Page, ActiveModule, SLAStatus } from './types';
import { useTheme } from './hooks/useTheme';
import { useLanguage } from './hooks/useLanguage';
import { useAuth } from './context/AuthContext';

function getActiveModule(page: Page): ActiveModule {
  if (page === 'landing') return 'landing';
  if (page.startsWith('mac3')) return 'mac3';
  if (page === 'mac2') return 'mac2';
  if (page === 'mac1') return 'mac1';
  return 'landing';
}

function App() {
  const [currentPage, setCurrentPage] = useState<Page>('landing');
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage } = useLanguage();
  const [chatOpen, setChatOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [slaFilter, setSLAFilter] = useState<SLAStatus | null>(null);
  const { user } = useAuth();

  const navigateTo = (page: Page, filter?: SLAStatus) => {
    setSLAFilter(filter ?? null);
    setCurrentPage(page);
  };

  if (!user) return <Login theme={theme} />;

  const activeModule = getActiveModule(currentPage);
  const isLanding = currentPage === 'landing';

  if (user.role === 'moa-lead') return (
    <div className={theme === 'dark' ? 'dark-theme' : 'light-theme'} style={{ minHeight: '100vh' }}>
      <TopBar currentPage={currentPage} setCurrentPage={navigateTo} theme={theme} toggleTheme={toggleTheme} language={language} toggleLanguage={toggleLanguage} activeModule={activeModule} onOpenSettings={() => setSettingsOpen(true)} />
      <main style={{ paddingTop: '64px', minHeight: '100vh' }}><MOALeadWorkspace theme={theme} language={language} /></main>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} theme={theme} language={language} toggleTheme={toggleTheme} toggleLanguage={toggleLanguage} />
    </div>
  );
  if (user.role === 'moe-team-lead') return (
    <div className={theme === 'dark' ? 'dark-theme' : 'light-theme'} style={{ minHeight: '100vh' }}>
      <TopBar currentPage={currentPage} setCurrentPage={navigateTo} theme={theme} toggleTheme={toggleTheme} language={language} toggleLanguage={toggleLanguage} activeModule={activeModule} onOpenSettings={() => setSettingsOpen(true)} />
      <main style={{ paddingTop: '64px', minHeight: '100vh' }}><MOELeadWorkspace theme={theme} language={language} /></main>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} theme={theme} language={language} toggleTheme={toggleTheme} toggleLanguage={toggleLanguage} />
    </div>
  );
  if (user.role === 'business-analyst') return (
    <div className={theme === 'dark' ? 'dark-theme' : 'light-theme'} style={{ minHeight: '100vh' }}>
      <TopBar currentPage={currentPage} setCurrentPage={navigateTo} theme={theme} toggleTheme={toggleTheme} language={language} toggleLanguage={toggleLanguage} activeModule={activeModule} onOpenSettings={() => setSettingsOpen(true)} />
      <main style={{ paddingTop: '64px', minHeight: '100vh' }}><BAWorkspace theme={theme} language={language} /></main>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} theme={theme} language={language} toggleTheme={toggleTheme} toggleLanguage={toggleLanguage} />
    </div>
  );
  if (user.role === 'moe-consultant') return (
    <div className={theme === 'dark' ? 'dark-theme' : 'light-theme'} style={{ minHeight: '100vh' }}>
      <TopBar currentPage={currentPage} setCurrentPage={navigateTo} theme={theme} toggleTheme={toggleTheme} language={language} toggleLanguage={toggleLanguage} activeModule={activeModule} onOpenSettings={() => setSettingsOpen(true)} />
      <main style={{ paddingTop: '64px', minHeight: '100vh' }}><MOEWorkspace theme={theme} language={language} /></main>
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} theme={theme} language={language} toggleTheme={toggleTheme} toggleLanguage={toggleLanguage} />
    </div>
  );

  return (
    <div className={theme === 'dark' ? 'dark-theme' : 'light-theme'} style={{ minHeight: '100vh' }}>
      {/* Hide TopBar on landing — the landing has its own header */}
      {!isLanding && (
        <TopBar currentPage={currentPage} setCurrentPage={navigateTo} theme={theme} toggleTheme={toggleTheme} language={language} toggleLanguage={toggleLanguage} activeModule={activeModule} onOpenSettings={() => setSettingsOpen(true)} />
      )}

      {/* Landing Page */}
      {currentPage === 'landing' && <KronosLanding theme={theme} language={language} onNavigate={navigateTo} toggleTheme={toggleTheme} toggleLanguage={toggleLanguage} onOpenSettings={() => setSettingsOpen(true)} />}

      {/* MAC3 Module */}
      {currentPage === 'mac3' && <MAC3Hub theme={theme} language={language} onNavigate={navigateTo} />}
      {currentPage === 'mac3-dashboard' && <Dashboard theme={theme} language={language} setCurrentPage={navigateTo} />}
      {currentPage === 'mac3-critical-risks' && <CriticalRisks theme={theme} language={language} initialSLAFilter={slaFilter} setCurrentPage={navigateTo} />}
      {currentPage === 'mac3-tickets' && <Tickets theme={theme} language={language} initialSLAFilter={slaFilter} setCurrentPage={navigateTo} />}
      {currentPage === 'mac3-deliverables' && <Deliverables theme={theme} language={language} />}
      {currentPage === 'mac3-audit' && <Audit theme={theme} language={language} />}
      {currentPage === 'mac3-lead-workspace' && <LeadWorkspacePage theme={theme} language={language} setCurrentPage={navigateTo} />}
      {currentPage === 'mac3-delivery-workspace' && <DeliveryWorkspacePage theme={theme} language={language} setCurrentPage={navigateTo} />}

      {/* MAC2 Module */}
      {currentPage === 'mac2' && <MAC2Module theme={theme} language={language} onNavigate={navigateTo} />}

      {/* MAC1 Module */}
      {currentPage === 'mac1' && <MAC1Module theme={theme} language={language} onNavigate={navigateTo} />}

      {/* Floating Chat */}
      <KronosChat open={chatOpen} setOpen={setChatOpen} theme={theme} language={language} />

      {/* Settings Panel */}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} theme={theme} language={language} toggleTheme={toggleTheme} toggleLanguage={toggleLanguage} />
    </div>
  );
}

export default App;
