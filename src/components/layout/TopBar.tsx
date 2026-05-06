import { Shield, Moon, Sun, LogOut, ArrowLeft, BarChart3, Layers, AlertTriangle, Settings } from 'lucide-react';
import { Theme, Language, Page, UserRole, ActiveModule } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { getPalette } from '../../utils/theme';

interface TopBarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  theme: Theme;
  toggleTheme: () => void;
  language: Language;
  toggleLanguage: () => void;
  activeModule?: ActiveModule;
  onOpenSettings?: () => void;
}

const mac3NavItems: { id: Page; label: string; labelFR: string }[] = [
  { id: 'mac3', label: 'Overview', labelFR: 'Vue d\'ensemble' },
  { id: 'mac3-dashboard', label: 'Dashboard', labelFR: 'Tableau de Bord' },
  { id: 'mac3-critical-risks', label: 'Critical Risks', labelFR: 'Risques Critiques' },
  { id: 'mac3-tickets', label: 'Tickets', labelFR: 'Tickets' },
  { id: 'mac3-deliverables', label: 'Deliverables', labelFR: 'Livrables' },
  { id: 'mac3-audit', label: 'Audit', labelFR: 'Audit' },
];

function getRoleMeta(isDark: boolean): Record<UserRole, { label: string; labelFR: string; color: string }> {
  const p = getPalette(isDark);
  return {
    'pmo': { label: 'PMO', labelFR: 'PMO', color: p.cyan },
    'moa-lead': { label: 'MOA Lead', labelFR: 'Chef MOA', color: p.green },
    'moe-team-lead': { label: 'MOE Team Lead', labelFR: 'Chef MOE', color: p.amber },
    'business-analyst': { label: 'Business Analyst', labelFR: 'Analyste', color: p.amber },
    'moe-consultant': { label: 'MOE Consultant', labelFR: 'Consultant MOE', color: p.red },
  };
}

function getModuleMeta(isDark: boolean): Record<string, { label: string; color: string; icon: typeof BarChart3 }> {
  const p = getPalette(isDark);
  return {
    'mac3': { label: 'MAC3', color: p.cyan, icon: BarChart3 },
    'mac2': { label: 'MAC2', color: p.green, icon: Layers },
    'mac1': { label: 'MAC1', color: p.amber, icon: AlertTriangle },
  };
}

export default function TopBar({ currentPage, setCurrentPage, theme, toggleTheme, language, toggleLanguage, activeModule, onOpenSettings }: TopBarProps) {
  const isDark = theme === 'dark';
  const isEN = language === 'EN';
  const { user, logout } = useAuth();
  const isPMO = !user || user.role === 'pmo';
  const roleMeta = user ? getRoleMeta(isDark)[user.role] : null;
  const isLanding = activeModule === 'landing';
  const moduleMeta = activeModule && activeModule !== 'landing' ? getModuleMeta(isDark)[activeModule] : null;
  const showMac3Nav = activeModule === 'mac3' && isPMO;

  return (
    <header
      style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, height: '64px' }}
      className={isDark
        ? 'bg-[#080c14]/95 backdrop-blur-md border-b border-white/[0.06]'
        : 'bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm'
      }
    >
      <div className="h-full flex items-center justify-between px-4 gap-4">
        {/* Left: Logo + Module Indicator */}
        <div className="flex items-center gap-3 min-w-0 flex-shrink-0">
          {/* Back to Landing button when in a module */}
          {!isLanding && (
            <button onClick={() => setCurrentPage('landing')} className={`p-1.5 rounded-md transition-all ${isDark ? 'hover:bg-white/[0.05] text-slate-500 hover:text-white' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'}`}>
              <ArrowLeft size={16} />
            </button>
          )}
          <button onClick={() => setCurrentPage('landing')} className="flex items-center gap-2.5">
            <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${isDark ? 'bg-cyan-500/10 border border-cyan-500/20' : 'bg-teal-50 border border-teal-200'}`}>
              <Shield size={18} className={isDark ? 'text-cyan-400' : 'text-teal-600'} />
            </div>
            <div>
              <div className={`text-sm font-bold tracking-wider ${isDark ? 'text-white' : 'text-slate-800'}`}>
                KRONOS
              </div>
              <div className={`text-[8px] tracking-[0.15em] uppercase ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Smart Agent Orchestration
              </div>
            </div>
          </button>

          {/* Active Module Badge */}
          {moduleMeta && (
            <div className="flex items-center gap-1.5 ml-2">
              <div className={`w-px h-5 ${isDark ? 'bg-white/[0.08]' : 'bg-slate-200'}`} />
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold" style={{ color: moduleMeta.color, background: moduleMeta.color + '12', border: `1px solid ${moduleMeta.color}25` }}>
                <moduleMeta.icon size={12} />
                {moduleMeta.label}
              </div>
            </div>
          )}

          <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ml-1 flex-shrink-0 ${isDark ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border border-emerald-200 text-emerald-700'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot inline-block" />
            18 AGENTS
          </div>
        </div>

        {/* Center: Navigation — MAC3 sub-pages for PMO */}
        {showMac3Nav && (
          <nav className="hidden lg:flex items-center gap-0.5">
            {mac3NavItems.map(item => (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md transition-all duration-150 ${
                  currentPage === item.id
                    ? isDark
                      ? 'text-cyan-400 bg-cyan-500/10'
                      : 'text-teal-600 bg-teal-50'
                    : isDark
                      ? 'text-slate-500 hover:text-cyan-400 hover:bg-cyan-500/5'
                      : 'text-slate-400 hover:text-teal-600 hover:bg-teal-50'
                }`}
              >
                {language === 'EN' ? item.label : item.labelFR}
              </button>
            ))}
          </nav>
        )}

        {/* Right: Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {user && roleMeta && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '4px 10px', borderRadius: '7px', background: `${roleMeta.color}12`, border: `1px solid ${roleMeta.color}30` }}>
              <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: `${roleMeta.color}20`, border: `1px solid ${roleMeta.color}40`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '8px', fontWeight: 800, color: roleMeta.color }}>{user.avatar}</div>
              <div>
                <div style={{ color: roleMeta.color, fontSize: '9px', fontWeight: 700 }}>{user.name}</div>
                <div style={{ color: isDark ? '#6b7fa3' : '#5a6a88', fontSize: '7px' }}>{isEN ? roleMeta.label : roleMeta.labelFR}</div>
              </div>
            </div>
          )}

          <button
            onClick={toggleLanguage}
            className={`flex items-center gap-0.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all ${
              isDark
                ? 'bg-white/[0.03] border border-white/[0.08] text-slate-400 hover:border-cyan-500/30 hover:text-cyan-400'
                : 'bg-slate-50 border border-slate-200 text-slate-500 hover:border-teal-300 hover:text-teal-700'
            }`}
          >
            <span className={language === 'EN' ? (isDark ? 'text-cyan-400' : 'text-teal-600') : ''}>EN</span>
            <span className={isDark ? 'text-slate-600' : 'text-slate-300'}>/</span>
            <span className={language === 'FR' ? (isDark ? 'text-cyan-400' : 'text-teal-600') : ''}>FR</span>
          </button>

          <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold ${isDark ? 'bg-red-500/10 border border-red-500/20 text-red-400' : 'bg-red-50 border border-red-200 text-red-600'}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 pulse-dot inline-block" />
            LIVE
          </div>

          <button
            onClick={toggleTheme}
            className={`p-1.5 rounded-md transition-all ${isDark ? 'hover:bg-white/[0.05] text-slate-500 hover:text-white' : 'hover:bg-teal-50 text-slate-400 hover:text-teal-600'}`}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              title="Settings"
              className={`p-1.5 rounded-md transition-all hover:rotate-45 ${isDark ? 'hover:bg-white/[0.05] text-slate-500 hover:text-cyan-400' : 'hover:bg-teal-50 text-slate-400 hover:text-teal-600'}`}
              style={{ transition: 'all 0.3s ease' }}
            >
              <Settings size={15} />
            </button>
          )}
          {user && (
            <button
              onClick={logout}
              title="Sign out"
              className={`p-1.5 rounded-md transition-all ${isDark ? 'hover:bg-red-500/10 text-slate-500 hover:text-red-400' : 'hover:bg-red-50 text-slate-400 hover:text-red-500'}`}
            >
              <LogOut size={15} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
