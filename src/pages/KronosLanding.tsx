import { useState, useEffect, useRef } from 'react';
import { Shield, Cpu, Activity, AlertTriangle, Zap, Globe, Lock, BarChart3, Network, Eye, BrainCircuit, Layers, ArrowRight, Radar, Orbit, Sun, Moon, Languages, Settings, Clock } from 'lucide-react';
import { Theme, Language, Page } from '../types';

interface Props {
  theme: Theme;
  language: Language;
  onNavigate: (page: Page) => void;
  toggleTheme?: () => void;
  toggleLanguage?: () => void;
  onOpenSettings?: () => void;
}

const MODULES = [
  {
    id: 'mac3' as const,
    name: 'MAC3',
    subtitle: 'Project Delivery Intelligence',
    subtitleFR: 'Intelligence de Livraison Projet',
    description: 'AI-powered PMO orchestration. Monitor JIRA-driven delivery, SLA compliance, chiffrage governance, and deliverable health across all perimeters.',
    descriptionFR: 'Orchestration PMO pilotee par IA. Surveillez les livraisons JIRA, la conformite SLA, la gouvernance des chiffrages et la sante des livrables.',
    color: '#00e5ff',
    gradient: 'from-cyan-500/20 to-cyan-900/5',
    borderColor: 'border-cyan-500/30',
    glowColor: 'rgba(0, 229, 255, 0.15)',
    icon: BarChart3,
    kpis: [
      { label: 'Active Tickets', value: '1,247' },
      { label: 'SLA Compliance', value: '87%' },
      { label: 'Deliverables', value: '10,482' },
    ],
    agents: 7,
    status: 'operational' as const,
    page: 'mac3' as Page,
  },
  {
    id: 'mac2' as const,
    name: 'MAC2',
    subtitle: 'Evolution Intelligence',
    subtitleFR: 'Intelligence d\'Evolution',
    description: 'Track evolution lifecycle, deployment readiness, and governance compliance. Surface blockers, dependency chains, and mandays burn rate.',
    descriptionFR: 'Suivez le cycle de vie des evolutions, la preparation au deploiement et la conformite de gouvernance.',
    color: '#10b981',
    gradient: 'from-emerald-500/20 to-emerald-900/5',
    borderColor: 'border-emerald-500/30',
    glowColor: 'rgba(16, 185, 129, 0.15)',
    icon: Layers,
    kpis: [
      { label: 'Evolutions', value: '15' },
      { label: 'Ready to Deploy', value: '2' },
      { label: 'Blocked', value: '1' },
    ],
    agents: 5,
    status: 'operational' as const,
    page: 'mac2' as Page,
    comingSoon: true,
    readiness: 65,
    launch: 'Q4 2026',
  },
  {
    id: 'mac1' as const,
    name: 'MAC1',
    subtitle: 'Incident Intelligence',
    subtitleFR: 'Intelligence des Incidents',
    description: 'Production operations command center. P1-P4 incident tracking, SLA breach detection, escalation governance, and root cause analysis.',
    descriptionFR: 'Centre de commande des operations. Suivi des incidents P1-P4, detection de breches SLA et analyse des causes racines.',
    color: '#f59e0b',
    gradient: 'from-amber-500/20 to-amber-900/5',
    borderColor: 'border-amber-500/30',
    glowColor: 'rgba(245, 158, 11, 0.15)',
    icon: AlertTriangle,
    kpis: [
      { label: 'Active Incidents', value: '15' },
      { label: 'P1 Open', value: '2' },
      { label: 'MTTR', value: '4.2h' },
    ],
    agents: 6,
    status: 'operational' as const,
    page: 'mac1' as Page,
    comingSoon: true,
    readiness: 78,
    launch: 'Q3 2026',
  },
];

function ParticleField({ theme }: { theme: Theme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    const particles: { x: number; y: number; vx: number; vy: number; size: number; opacity: number; color: string }[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#00e5ff', '#10b981', '#f59e0b', '#94a3b8'];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: Math.random() * 2 + 0.5,
        opacity: Math.random() * 0.5 + 0.1,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = theme === 'dark' ? p.opacity : p.opacity * 0.4;
        ctx.fill();

        particles.slice(i + 1).forEach(p2 => {
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = p.color;
            ctx.globalAlpha = (1 - dist / 150) * (theme === 'dark' ? 0.08 : 0.04);
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });
      ctx.globalAlpha = 1;
      animationId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
    };
  }, [theme]);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }} />;
}

function HexGrid({ theme }: { theme: Theme }) {
  const isDark = theme === 'dark';
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
      <svg width="100%" height="100%" className="opacity-[0.03]">
        <defs>
          <pattern id="hex" width="56" height="100" patternUnits="userSpaceOnUse" patternTransform="scale(2)">
            <path d="M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100" fill="none" stroke={isDark ? '#00e5ff' : '#0891b2'} strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hex)" />
      </svg>
    </div>
  );
}

export default function KronosLanding({ theme, language, onNavigate, toggleTheme, toggleLanguage, onOpenSettings }: Props) {
  const [hoveredModule, setHoveredModule] = useState<string | null>(null);
  const [animPhase, setAnimPhase] = useState(0);
  const [agentCount, setAgentCount] = useState(0);
  const isFR = language === 'FR';
  const isDark = theme === 'dark';

  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase(1), 200);
    const t2 = setTimeout(() => setAnimPhase(2), 600);
    const t3 = setTimeout(() => setAnimPhase(3), 1000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  useEffect(() => {
    if (animPhase < 2) return;
    const target = 18;
    let current = 0;
    const interval = setInterval(() => {
      current++;
      setAgentCount(current);
      if (current >= target) clearInterval(interval);
    }, 60);
    return () => clearInterval(interval);
  }, [animPhase]);

  const bgClass = isDark ? 'bg-[#050810]' : 'bg-slate-50';
  const textPrimary = isDark ? 'text-white' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-500';
  const cardBg = isDark ? 'bg-[#0a0f1a]/80' : 'bg-white/90';
  const cardBorder = isDark ? 'border-white/[0.06]' : 'border-slate-200';

  return (
    <div className={`min-h-screen ${bgClass} relative overflow-hidden`}>
      <ParticleField theme={theme} />
      <HexGrid theme={theme} />

      {/* Radial gradient backdrop */}
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 0 }}>
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full" style={{ background: isDark ? 'radial-gradient(circle, rgba(0,229,255,0.04) 0%, transparent 70%)' : 'radial-gradient(circle, rgba(8,145,178,0.03) 0%, transparent 70%)' }} />
      </div>

      <div className="relative" style={{ zIndex: 1 }}>
        {/* Top Header Bar */}
        <header className="w-full px-6 md:px-10 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Shield className="w-8 h-8" style={{ color: '#00e5ff' }} />
              <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 pulse-dot" />
            </div>
            <div>
              <div className={`text-lg font-bold tracking-wider ${textPrimary}`} style={{ fontFamily: 'system-ui' }}>
                KRONOS
              </div>
              <div className={`text-[10px] tracking-[0.2em] uppercase ${textSecondary}`}>
                {isFR ? 'Orchestration Intelligente' : 'Smart Agent Orchestration'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
              {agentCount} {isFR ? 'Agents Actifs' : 'Agents Live'}
            </div>
            {toggleLanguage && (
              <button
                onClick={toggleLanguage}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 hover:scale-105 ${isDark ? 'bg-white/[0.06] text-slate-300 border border-white/[0.08] hover:bg-white/[0.1] hover:text-cyan-400 hover:border-cyan-500/30' : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 hover:text-teal-700'}`}
              >
                <Languages className="w-3.5 h-3.5" />
                {language}
              </button>
            )}
            {toggleTheme && (
              <button
                onClick={toggleTheme}
                className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 hover:scale-110 ${isDark ? 'bg-white/[0.06] text-amber-400 border border-white/[0.08] hover:bg-white/[0.1]' : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 hover:text-amber-500'}`}
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                className={`flex items-center justify-center w-8 h-8 rounded-full transition-all duration-200 hover:scale-110 hover:rotate-45 ${isDark ? 'bg-white/[0.06] text-slate-400 border border-white/[0.08] hover:bg-white/[0.1] hover:text-cyan-400 hover:border-cyan-500/30' : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200 hover:text-teal-700'}`}
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* Hero Section */}
        <section className="px-6 md:px-10 pt-8 pb-4 max-w-7xl mx-auto">
          <div className={`transition-all duration-700 ${animPhase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            <div className="flex items-center gap-2 mb-4">
              <BrainCircuit className="w-4 h-4" style={{ color: '#00e5ff' }} />
              <span className={`text-xs font-medium tracking-wider uppercase ${textSecondary}`}>
                {isFR ? 'Plateforme d\'Intelligence Enterprise' : 'Enterprise Intelligence Platform'}
              </span>
            </div>
            <h1 className={`text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4 ${textPrimary}`} style={{ letterSpacing: '-0.02em' }}>
              {isFR ? 'Raisonnement Cinetique &' : 'Kinetic Reasoning &'}{' '}
              <span style={{ color: '#00e5ff' }}>
                {isFR ? 'Orchestration' : 'Orchestration'}
              </span>
              <br />
              <span className={textSecondary} style={{ fontSize: '0.65em', fontWeight: 400 }}>
                {isFR ? 'Reseau d\'Agents Intelligents' : 'Network of Smart Agents'}
              </span>
            </h1>
            <p className={`text-base md:text-lg max-w-2xl leading-relaxed mb-8 ${textSecondary}`}>
              {isFR
                ? 'Transformez les donnees operationnelles en intelligence strategique. Trois modules alimentes par IA pour la gouvernance d\'entreprise, la livraison de projets et l\'excellence operationnelle.'
                : 'Transform operational data into strategic intelligence. Three AI-powered modules for enterprise governance, project delivery, and operational excellence.'}
            </p>
          </div>

          {/* Platform Stats Bar */}
          <div className={`transition-all duration-700 delay-300 ${animPhase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
            <div className={`inline-flex items-center gap-6 px-6 py-3 rounded-xl border ${cardBorder} ${cardBg} backdrop-blur-sm mb-12`}>
              {[
                { icon: Radar, label: isFR ? 'Agents IA' : 'AI Agents', value: '18', color: '#00e5ff' },
                { icon: Activity, label: isFR ? 'Actions/heure' : 'Actions/Hour', value: '2,400+', color: '#10b981' },
                { icon: Eye, label: isFR ? 'Perimetres' : 'Perimeters', value: '11', color: '#f59e0b' },
                { icon: Globe, label: isFR ? 'Disponibilite' : 'Uptime', value: '99.97%', color: '#10b981' },
              ].map((stat, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <stat.icon className="w-4 h-4" style={{ color: stat.color }} />
                  <div>
                    <div className={`text-sm font-semibold ${textPrimary}`}>{stat.value}</div>
                    <div className={`text-[10px] ${textSecondary}`}>{stat.label}</div>
                  </div>
                  {i < 3 && <div className={`w-px h-8 ml-4 ${isDark ? 'bg-white/[0.06]' : 'bg-slate-200'}`} />}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Module Cards */}
        <section className={`px-6 md:px-10 pb-16 max-w-7xl mx-auto transition-all duration-700 delay-500 ${animPhase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MODULES.map((mod) => {
              const isHovered = hoveredModule === mod.id;
              const Icon = mod.icon;
              const cs = (mod as any).comingSoon as boolean | undefined;
              return (
                <button
                  key={mod.id}
                  onClick={() => onNavigate(mod.page)}
                  onMouseEnter={() => setHoveredModule(mod.id)}
                  onMouseLeave={() => setHoveredModule(null)}
                  className={`group relative text-left rounded-2xl border transition-all duration-300 overflow-hidden ${cardBorder} ${cardBg} backdrop-blur-sm`}
                  style={{
                    boxShadow: isHovered ? `0 0 40px ${mod.glowColor}, 0 20px 60px rgba(0,0,0,0.3)` : 'none',
                    transform: isHovered ? 'translateY(-4px)' : 'translateY(0)',
                    borderColor: isHovered ? mod.color + '40' : undefined,
                  }}
                >
                  {/* Gradient overlay on hover */}
                  <div className={`absolute inset-0 bg-gradient-to-b ${mod.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

                  {/* Scan line effect on hover */}
                  {isHovered && (
                    <div className="absolute inset-0 overflow-hidden pointer-events-none">
                      <div className="absolute left-0 right-0 h-px opacity-20" style={{ background: mod.color, animation: 'scanline 2s linear infinite' }} />
                    </div>
                  )}

                  {/* Coming Soon diagonal ribbon */}
                  {cs && (
                    <div className="absolute top-4 right-[-28px] rotate-45 z-10 pointer-events-none">
                      <div className="px-10 py-0.5 text-[8px] font-black tracking-widest uppercase"
                        style={{ background: mod.color, color: isDark ? '#000' : '#fff', boxShadow: `0 2px 10px ${mod.color}60` }}>
                        SOON
                      </div>
                    </div>
                  )}

                  <div className="relative p-6 pb-5">
                    {/* Module Header */}
                    <div className="flex items-start justify-between mb-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: mod.color + '15', border: `1px solid ${mod.color}30` }}>
                          <Icon className="w-5 h-5" style={{ color: mod.color }} />
                        </div>
                        <div>
                          <div className={`text-xl font-bold tracking-wide ${textPrimary}`}>{mod.name}</div>
                          <div className="text-xs font-medium" style={{ color: mod.color }}>
                            {isFR ? mod.subtitleFR : mod.subtitle}
                          </div>
                        </div>
                      </div>
                      {cs ? (
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium"
                          style={{ background: mod.color + '12', color: mod.color, border: `1px solid ${mod.color}30` }}>
                          <Clock className="w-2.5 h-2.5" />
                          {isFR ? 'Bientôt' : 'Coming Soon'}
                        </div>
                      ) : (
                        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-medium ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>
                          <div className="w-1 h-1 rounded-full bg-emerald-500 pulse-dot" />
                          {isFR ? 'Operationnel' : 'Operational'}
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    <p className={`text-sm leading-relaxed mb-5 ${textSecondary}`}>
                      {isFR ? mod.descriptionFR : mod.description}
                    </p>

                    {/* KPI Row — dimmed for coming soon */}
                    <div className={`grid grid-cols-3 gap-3 mb-5 p-3 rounded-xl ${isDark ? 'bg-black/20' : 'bg-slate-50'}`}
                      style={{ opacity: cs ? 0.45 : 1, filter: cs ? 'blur(0.5px)' : 'none', transition: 'opacity 0.3s' }}>
                      {mod.kpis.map((kpi, i) => (
                        <div key={i} className="text-center">
                          <div className={`text-lg font-bold ${textPrimary}`}>{kpi.value}</div>
                          <div className={`text-[10px] ${textSecondary}`}>{kpi.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Readiness bar for coming-soon modules */}
                    {cs && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-[10px] font-semibold ${textSecondary}`}>
                            {isFR ? 'Progression' : 'Readiness'}
                          </span>
                          <span className="text-[10px] font-bold" style={{ color: mod.color }}>
                            {(mod as any).readiness}% · {isFR ? 'Lancement' : 'Launch'} {(mod as any).launch}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)' }}>
                          <div className="h-full rounded-full" style={{ width: `${(mod as any).readiness}%`, background: `linear-gradient(90deg, ${mod.color}90, ${mod.color})`, transition: 'width 1s ease' }} />
                        </div>
                      </div>
                    )}

                    {/* Agent Count & CTA */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-3.5 h-3.5" style={{ color: mod.color }} />
                        <span className={`text-xs ${textSecondary}`}>
                          {mod.agents} {isFR ? 'Agents Actifs' : 'Active Agents'}
                        </span>
                      </div>
                      {cs ? (
                        <div className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: mod.color + 'aa' }}>
                          <Clock className="w-3 h-3" />
                          {isFR ? 'Aperçu disponible' : 'Preview available'}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-xs font-medium transition-all duration-300" style={{ color: mod.color, transform: isHovered ? 'translateX(4px)' : 'translateX(0)' }}>
                          {isFR ? 'Acceder' : 'Enter Module'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom accent bar */}
                  <div className="h-0.5 w-full transition-all duration-500" style={{ background: isHovered ? `linear-gradient(to right, transparent, ${mod.color}, transparent)` : 'transparent' }} />
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Agent Feed */}
        <section className={`px-6 md:px-10 pb-16 max-w-7xl mx-auto transition-all duration-700 delay-700 ${animPhase >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
          <div className={`rounded-2xl border ${cardBorder} ${cardBg} backdrop-blur-sm overflow-hidden`}>
            <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'}` }}>
              <div className="flex items-center gap-2.5">
                <Network className="w-4 h-4" style={{ color: '#00e5ff' }} />
                <span className={`text-sm font-semibold ${textPrimary}`}>
                  {isFR ? 'Flux d\'Activite Agent en Direct' : 'Live Agent Activity Feed'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 pulse-dot" />
                <span className={`text-[10px] font-medium ${textSecondary}`}>
                  {isFR ? 'Mise a jour en temps reel' : 'Real-time updates'}
                </span>
              </div>
            </div>
            <div className="px-6 py-3 space-y-0">
              {[
                { time: '09:50', module: 'MAC1', agent: 'Orchestrator', action: isFR ? 'Chaine d\'escalation P1 activee' : 'P1 escalation chain activated', target: 'INC-7002', color: '#f59e0b', severity: 'critical' },
                { time: '09:45', module: 'MAC3', agent: 'SLA Monitor', action: isFR ? 'Prevision de breche SLA 24h' : '24h SLA breach prediction', target: '3 Tickets', color: '#00e5ff', severity: 'warning' },
                { time: '09:40', module: 'MAC2', agent: 'Risk Detector', action: isFR ? 'Analyse de la chaine de dependances' : 'Dependency chain analysis', target: 'EVO-4501', color: '#10b981', severity: 'info' },
                { time: '09:35', module: 'MAC3', agent: 'Reminder Agent', action: isFR ? 'Rappels automatiques envoyes' : 'Auto-reminders sent', target: '5 Consultants', color: '#00e5ff', severity: 'info' },
                { time: '09:30', module: 'MAC1', agent: 'Compliance Agent', action: isFR ? 'Verification des sous-taches' : 'Subtask compliance check', target: '3 Incidents', color: '#f59e0b', severity: 'warning' },
              ].map((event, i) => (
                <div key={i} className={`flex items-center gap-4 py-2.5 ${i > 0 ? `border-t ${isDark ? 'border-white/[0.04]' : 'border-slate-100'}` : ''}`}>
                  <span className={`text-[10px] font-mono w-10 ${textSecondary}`}>{event.time}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ color: event.color, background: event.color + '15' }}>{event.module}</span>
                  <span className={`text-xs font-medium w-28 ${textPrimary}`}>{event.agent}</span>
                  <span className={`text-xs flex-1 ${textSecondary}`}>{event.action}</span>
                  <span className={`text-[10px] font-mono ${textSecondary}`}>{event.target}</span>
                  <div className={`w-1.5 h-1.5 rounded-full ${event.severity === 'critical' ? 'bg-red-500' : event.severity === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture Footer */}
        <section className={`px-6 md:px-10 pb-12 max-w-7xl mx-auto`}>
          <div className={`text-center py-8 border-t ${isDark ? 'border-white/[0.06]' : 'border-slate-200'}`}>
            <div className="flex items-center justify-center gap-6 mb-3">
              {[
                { icon: Lock, label: isFR ? 'Securise Enterprise' : 'Enterprise Secured' },
                { icon: Zap, label: isFR ? 'Temps Reel' : 'Real-Time' },
                { icon: Orbit, label: isFR ? 'Multi-Agent' : 'Multi-Agent' },
                { icon: Globe, label: isFR ? 'Multi-Perimetre' : 'Multi-Perimeter' },
              ].map((item, i) => (
                <div key={i} className={`flex items-center gap-1.5 text-[10px] ${textSecondary}`}>
                  <item.icon className="w-3 h-3" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
            <div className={`text-[10px] ${textSecondary}`}>
              KRONOS v2.0 | {isFR ? 'Raisonnement Cinetique & Reseau d\'Orchestration d\'Agents Intelligents' : 'Kinetic Reasoning & Orchestration Network of Smart Agents'}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
