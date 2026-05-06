import { Theme } from '../../types';

interface SLADonutChartProps {
  theme: Theme;
  language: string;
}

export default function SLADonutChart({ theme, language }: SLADonutChartProps) {
  const isDark = theme === 'dark';

  const data = [
    { label: language === 'EN' ? 'On Time' : 'Dans les délais', labelShort: language === 'EN' ? 'On Time' : 'Délais OK', value: 70, color: '#00e5ff', lightColor: '#0891b2', glow: 'rgba(0,229,255,0.4)' },
    { label: language === 'EN' ? 'At Risk' : 'À risque', labelShort: language === 'EN' ? 'At Risk' : 'À risque', value: 20, color: '#f59e0b', lightColor: '#d97706', glow: 'rgba(245,158,11,0.4)' },
    { label: language === 'EN' ? 'Breached' : 'Dépassé', labelShort: language === 'EN' ? 'Breached' : 'Dépassé', value: 10, color: '#ef4444', lightColor: '#dc2626', glow: 'rgba(239,68,68,0.4)' },
  ];

  const cx = 120;
  const cy = 120;
  const outerR = 90;
  const innerR = 58;
  const size = 240;

  // Calculate SVG arc paths
  const toRad = (deg: number) => (deg - 90) * (Math.PI / 180);
  const getArcPath = (startDeg: number, endDeg: number, r: number, ri: number) => {
    const start = toRad(startDeg);
    const end = toRad(endDeg);
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    const ix1 = cx + ri * Math.cos(end);
    const iy1 = cy + ri * Math.sin(end);
    const ix2 = cx + ri * Math.cos(start);
    const iy2 = cy + ri * Math.sin(start);
    const large = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${ri} ${ri} 0 ${large} 0 ${ix2} ${iy2} Z`;
  };

  let currentDeg = 0;
  const segments = data.map(d => {
    const startDeg = currentDeg;
    const endDeg = currentDeg + d.value * 3.6;
    currentDeg = endDeg;
    return { ...d, startDeg, endDeg };
  });

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            {segments.map((seg, i) => (
              <radialGradient key={i} id={`grad-${i}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={isDark ? seg.color : seg.lightColor} stopOpacity="0.9" />
                <stop offset="100%" stopColor={isDark ? seg.color : seg.lightColor} stopOpacity="0.7" />
              </radialGradient>
            ))}
            <filter id="glow-filter">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="shadow">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.5" />
            </filter>
          </defs>

          {/* Outer shadow ring */}
          <circle cx={cx} cy={cy} r={outerR + 4} fill="none" stroke={isDark ? 'rgba(0,229,255,0.08)' : 'rgba(8,145,178,0.1)'} strokeWidth="8" />

          {/* Segments */}
          {segments.map((seg, i) => (
            <g key={i}>
              {/* Shadow layer */}
              <path
                d={getArcPath(seg.startDeg + 1, seg.endDeg - 1, outerR + 2, innerR - 2)}
                fill={isDark ? seg.color : seg.lightColor}
                opacity="0.15"
                filter="url(#shadow)"
              />
              {/* Main segment */}
              <path
                d={getArcPath(seg.startDeg + 1.5, seg.endDeg - 1.5, outerR, innerR)}
                fill={`url(#grad-${i})`}
                opacity={isDark ? 0.9 : 0.85}
                style={{ transition: 'opacity 0.2s' }}
                className="cursor-pointer hover:opacity-100"
              />
              {/* Inner glow edge */}
              <path
                d={getArcPath(seg.startDeg + 1.5, seg.endDeg - 1.5, outerR, outerR - 6)}
                fill={isDark ? seg.color : seg.lightColor}
                opacity="0.3"
              />
            </g>
          ))}

          {/* Center circle */}
          <circle cx={cx} cy={cy} r={innerR - 2} fill={isDark ? '#0d1525' : '#f8fafc'} />
          <circle cx={cx} cy={cy} r={innerR - 2} fill="none" stroke={isDark ? 'rgba(0,229,255,0.2)' : 'rgba(8,145,178,0.2)'} strokeWidth="1.5" />

          {/* Center text */}
          <text x={cx} y={cy - 12} textAnchor="middle" fill={isDark ? '#00e5ff' : '#0891b2'} fontSize="26" fontWeight="bold" fontFamily="monospace">70%</text>
          <text x={cx} y={cy + 8} textAnchor="middle" fill={isDark ? '#94a3b8' : '#475569'} fontSize="10" fontFamily="sans-serif">{language === 'EN' ? 'On Time' : 'Dans les délais'}</text>
          <text x={cx} y={cy + 22} textAnchor="middle" fill={isDark ? '#64748b' : '#94a3b8'} fontSize="9" fontFamily="sans-serif">SLA Compliance</text>
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-4 mt-2">
        {data.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: isDark ? item.color : item.lightColor, boxShadow: isDark ? `0 0 6px ${item.glow}` : 'none' }} />
            <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {item.labelShort}: <span style={{ color: isDark ? item.color : item.lightColor }} className="font-bold">{item.value}%</span>
            </span>
          </div>
        ))}
      </div>

      {/* Stats row */}
      <div className={`mt-3 flex gap-4 text-center border-t pt-3 w-full justify-around ${isDark ? 'border-slate-700/50' : 'border-slate-200'}`}>
        <div>
          <div className={`text-lg font-bold ${isDark ? 'text-cyan-400' : 'text-teal-600'}`}>700</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{language === 'EN' ? 'On Time' : 'OK'}</div>
        </div>
        <div>
          <div className="text-lg font-bold text-amber-400">200</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{language === 'EN' ? 'At Risk' : 'Risque'}</div>
        </div>
        <div>
          <div className="text-lg font-bold text-red-400">100</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>{language === 'EN' ? 'Breached' : 'Dépassé'}</div>
        </div>
        <div>
          <div className={`text-lg font-bold ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>1,000</div>
          <div className={`text-[10px] ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Total</div>
        </div>
      </div>
    </div>
  );
}
