import { Theme } from '../../types';
import { deliverablesByMonth } from '../../data/mockData';
import { useState } from 'react';

interface DeliverableBarChartProps {
  theme: Theme;
  language: string;
}

export default function DeliverableBarChart({ theme, language }: DeliverableBarChartProps) {
  const isDark = theme === 'dark';
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const svgWidth = 480;
  const svgHeight = 200;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 40;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const maxVal = Math.max(...deliverablesByMonth.map(d => d.total)) + 5;
  const barGroupWidth = chartWidth / deliverablesByMonth.length;
  const barWidth = barGroupWidth * 0.6;
  const barOffset = (barGroupWidth - barWidth) / 2;

  const gridLines = [0, 10, 20, 30, 40, 50, 60];

  const getY = (val: number) => paddingTop + chartHeight - (val / maxVal) * chartHeight;
  const getBarHeight = (val: number) => (val / maxVal) * chartHeight;

  const colors = {
    delivered: isDark ? '#00e5ff' : '#0891b2',
    atRisk: isDark ? '#f59e0b' : '#d97706',
    breached: isDark ? '#ef4444' : '#dc2626',
    forecast: isDark ? 'rgba(0,229,255,0.3)' : 'rgba(8,145,178,0.25)',
  };

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="flex gap-4 mb-3 flex-wrap">
        {[
          { color: colors.delivered, label: language === 'EN' ? 'Delivered' : 'Livré' },
          { color: colors.atRisk, label: language === 'EN' ? 'At Risk' : 'À risque' },
          { color: colors.breached, label: language === 'EN' ? 'Breached' : 'Dépassé' },
        ].map((item, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
            <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{item.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-sm border" style={{ borderColor: isDark ? 'rgba(0,229,255,0.4)' : 'rgba(8,145,178,0.4)', backgroundColor: 'transparent' }} />
          <span className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{language === 'EN' ? 'Forecast' : 'Prévision'}</span>
        </div>
      </div>

      <svg width="100%" viewBox={`0 0 ${svgWidth} ${svgHeight}`} style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="bar-grad-delivered" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.delivered} stopOpacity="1" />
            <stop offset="100%" stopColor={colors.delivered} stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="bar-grad-atrisk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.atRisk} stopOpacity="1" />
            <stop offset="100%" stopColor={colors.atRisk} stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="bar-grad-breached" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.breached} stopOpacity="1" />
            <stop offset="100%" stopColor={colors.breached} stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {gridLines.map(val => (
          <g key={val}>
            <line
              x1={paddingLeft} y1={getY(val)}
              x2={paddingLeft + chartWidth} y2={getY(val)}
              stroke={isDark ? 'rgba(148,163,184,0.1)' : 'rgba(100,116,139,0.15)'}
              strokeWidth="1"
              strokeDasharray={val === 0 ? 'none' : '3,3'}
            />
            <text
              x={paddingLeft - 8} y={getY(val) + 4}
              textAnchor="end"
              fill={isDark ? '#4b5563' : '#94a3b8'}
              fontSize="9"
            >{val}</text>
          </g>
        ))}

        {/* Bars */}
        {deliverablesByMonth.map((month, i) => {
          const x = paddingLeft + i * barGroupWidth + barOffset;
          const isForecast = !!month.forecast;
          const isCurrent = !!month.current;
          const isHovered = hoveredIndex === i;

          const delivH = getBarHeight(month.delivered);
          const riskH = getBarHeight(month.atRisk);
          const breachH = getBarHeight(month.breached);

          const delivY = getY(month.delivered);
          const riskY = getY(month.delivered + month.atRisk);
          const breachY = getY(month.delivered + month.atRisk + month.breached);

          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Hover highlight */}
              {isHovered && (
                <rect
                  x={paddingLeft + i * barGroupWidth}
                  y={paddingTop}
                  width={barGroupWidth}
                  height={chartHeight}
                  fill={isDark ? 'rgba(0,229,255,0.05)' : 'rgba(8,145,178,0.05)'}
                />
              )}

              {/* Forecast outline */}
              {isForecast && (
                <rect
                  x={x - 2} y={getY(month.total) - 2}
                  width={barWidth + 4} height={getBarHeight(month.total) + 2}
                  fill="none"
                  stroke={isDark ? 'rgba(0,229,255,0.3)' : 'rgba(8,145,178,0.3)'}
                  strokeWidth="1.5"
                  strokeDasharray="4,2"
                  rx="3"
                />
              )}

              {/* Current month highlight */}
              {isCurrent && (
                <rect
                  x={x - 3} y={getY(month.total) - 3}
                  width={barWidth + 6} height={getBarHeight(month.total) + 3}
                  fill="none"
                  stroke={isDark ? 'rgba(0,229,255,0.5)' : 'rgba(8,145,178,0.5)'}
                  strokeWidth="2"
                  rx="3"
                />
              )}

              {/* Breached segment (bottom) */}
              {month.breached > 0 && (
                <rect
                  x={x} y={breachY}
                  width={barWidth} height={breachH}
                  fill={isForecast ? `url(#bar-grad-breached)` : `url(#bar-grad-breached)`}
                  opacity={isForecast ? 0.4 : 1}
                  rx="2"
                />
              )}

              {/* At-risk segment */}
              {month.atRisk > 0 && (
                <rect
                  x={x} y={riskY}
                  width={barWidth} height={riskH}
                  fill={`url(#bar-grad-atrisk)`}
                  opacity={isForecast ? 0.4 : 1}
                />
              )}

              {/* Delivered segment (top) */}
              <rect
                x={x} y={delivY}
                width={barWidth} height={delivH}
                fill={`url(#bar-grad-delivered)`}
                opacity={isForecast ? 0.4 : 1}
                rx="2"
              />

              {/* Total label */}
              <text
                x={x + barWidth / 2} y={getY(month.total) - 6}
                textAnchor="middle"
                fill={isDark ? '#94a3b8' : '#64748b'}
                fontSize="9"
                fontWeight={isCurrent ? 'bold' : 'normal'}
              >{month.total}</text>

              {/* Month label */}
              <text
                x={x + barWidth / 2}
                y={paddingTop + chartHeight + 16}
                textAnchor="middle"
                fill={isCurrent ? (isDark ? '#00e5ff' : '#0891b2') : (isDark ? '#64748b' : '#94a3b8')}
                fontSize="10"
                fontWeight={isCurrent ? 'bold' : 'normal'}
              >
                {month.month}
                {isCurrent ? ' ●' : ''}
              </text>
            </g>
          );
        })}

        {/* Tooltip */}
        {hoveredIndex !== null && (() => {
          const month = deliverablesByMonth[hoveredIndex];
          const tx = paddingLeft + hoveredIndex * barGroupWidth + barGroupWidth / 2;
          const ty = getY(month.total) - 50;
          const tw = 110;
          const tx2 = Math.min(Math.max(tx - tw / 2, paddingLeft), paddingLeft + chartWidth - tw);
          return (
            <g>
              <rect x={tx2} y={ty} width={tw} height={44} rx="6" fill={isDark ? '#0d1525' : '#ffffff'} stroke={isDark ? 'rgba(0,229,255,0.3)' : '#e2e8f0'} strokeWidth="1" />
              <text x={tx2 + 8} y={ty + 13} fill={isDark ? '#f0f9ff' : '#0f172a'} fontSize="10" fontWeight="bold">{month.month} 2026</text>
              <text x={tx2 + 8} y={ty + 26} fill={isDark ? '#00e5ff' : '#0891b2'} fontSize="9">Delivered: {month.delivered}</text>
              <text x={tx2 + 8} y={ty + 38} fill="#f59e0b" fontSize="9">At Risk: {month.atRisk} | Breached: {month.breached}</text>
            </g>
          );
        })()}
      </svg>
    </div>
  );
}
