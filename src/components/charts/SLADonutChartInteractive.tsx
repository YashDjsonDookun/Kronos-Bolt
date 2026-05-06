import { useState } from 'react';
import { Theme } from '../../types';

interface SLADonutChartInteractiveProps {
  theme: Theme;
  language: string;
  onSegmentClick?: (status: 'ontime' | 'atrisk' | 'breached') => void;
}

export default function SLADonutChartInteractive({ theme, language, onSegmentClick }: SLADonutChartInteractiveProps) {
  const isDark = theme === 'dark';
  const [hoveredSegment, setHoveredSegment] = useState<number | null>(null);

  const data = [
    { label: language === 'EN' ? 'On Time' : 'Dans les délais', value: 70, color: '#00e5ff', lightColor: '#0891b2', glow: 'rgba(0,229,255,0.4)', status: 'ontime' as const, count: 700 },
    { label: language === 'EN' ? 'At Risk' : 'À risque', value: 20, color: '#f59e0b', lightColor: '#d97706', glow: 'rgba(245,158,11,0.4)', status: 'atrisk' as const, count: 200 },
    { label: language === 'EN' ? 'Breached' : 'Dépassé', value: 10, color: '#ef4444', lightColor: '#dc2626', glow: 'rgba(239,68,68,0.4)', status: 'breached' as const, count: 100 },
  ];

  const cx = 120;
  const cy = 120;
  const outerR = 90;
  const innerR = 58;
  const size = 240;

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

  const textColor = isDark ? '#f0f9ff' : '#0f172a';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <defs>
            {segments.map((seg, i) => (
              <radialGradient key={i} id={`grad-${i}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={isDark ? seg.color : seg.lightColor} stopOpacity={hoveredSegment === i ? '1' : '0.9'} />
                <stop offset="100%" stopColor={isDark ? seg.color : seg.lightColor} stopOpacity={hoveredSegment === i ? '0.9' : '0.7'} />
              </radialGradient>
            ))}
            <filter id="glow-filter" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="shadow">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.5" />
            </filter>
          </defs>

          {/* Outer shadow ring */}
          <circle cx={cx} cy={cy} r={outerR + 4} fill="none" stroke={isDark ? 'rgba(0,229,255,0.08)' : 'rgba(8,145,178,0.1)'} strokeWidth="8" />

          {/* Segments - Made clickable */}
          {segments.map((seg, i) => (
            <g key={i} style={{ cursor: 'pointer' }} onMouseEnter={() => setHoveredSegment(i)} onMouseLeave={() => setHoveredSegment(null)} onClick={() => onSegmentClick?.(seg.status)}>
              {/* Shadow layer */}
              <path
                d={getArcPath(seg.startDeg + 1, seg.endDeg - 1, outerR + 2, innerR - 2)}
                fill={isDark ? seg.color : seg.lightColor}
                opacity="0.15"
                filter="url(#shadow)"
              />

              {/* Main segment */}
              <path
                d={getArcPath(seg.startDeg, seg.endDeg, outerR, innerR)}
                fill={`url(#grad-${i})`}
                opacity={hoveredSegment === i ? 1 : 0.85}
                filter={hoveredSegment === i ? 'url(#glow-filter)' : undefined}
                style={{
                  transition: 'all 0.3s ease',
                  transform: hoveredSegment === i ? `scale(1.02)` : 'scale(1)',
                  transformOrigin: `${cx}px ${cy}px`,
                }}
              />

              {/* Hover border */}
              {hoveredSegment === i && (
                <path
                  d={getArcPath(seg.startDeg - 1, seg.endDeg + 1, outerR + 3, innerR - 3)}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="2"
                  opacity="0.6"
                />
              )}

              {/* Glow effect on hover */}
              {hoveredSegment === i && (
                <circle cx={cx} cy={cy} r={outerR + 8} fill="none" stroke={seg.color} strokeWidth="1" opacity="0.3" />
              )}
            </g>
          ))}

          {/* Center text */}
          <text x={cx} y={cy - 8} textAnchor="middle" fontSize="32" fontWeight="800" fill={textColor}>
            {language === 'EN' ? 'SLA' : 'SLA'}
          </text>
          <text x={cx} y={cy + 20} textAnchor="middle" fontSize="14" fill={isDark ? '#94a3b8' : '#64748b'}>
            {language === 'EN' ? 'Health' : 'Santé'}
          </text>
        </svg>

        {/* Legend overlay */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          padding: '12px',
          background: isDark ? 'rgba(8,12,20,0.8)' : 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(8px)',
          borderRadius: '8px',
          fontSize: '11px',
          fontWeight: 600,
        }}>
          {segments.map((seg, i) => (
            <div
              key={i}
              onClick={() => onSegmentClick?.(seg.status)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 8px',
                borderRadius: '6px',
                background: hoveredSegment === i ? (isDark ? `${seg.color}20` : `${seg.color}15`) : 'transparent',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ width: '12px', height: '12px', borderRadius: '2px', background: seg.color }} />
              <span style={{ color: textColor }}>{seg.label}</span>
              <span style={{ color: isDark ? '#94a3b8' : '#64748b', marginLeft: 'auto' }}>{seg.value}% ({seg.count})</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
