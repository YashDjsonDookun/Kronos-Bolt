/**
 * Centralized theme-aware color palette.
 *
 * Dark mode: vivid neons on near-black — high contrast, dramatic.
 * Light mode: muted, desaturated mid-tones on white — calm, readable, professional.
 */

export interface ThemePalette {
  cyan: string;
  red: string;
  amber: string;
  green: string;
  blue: string;
  teal: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  bg: string;
  cardBg: string;
  border: string;
  tableHeaderBg: string;
  inputBg: string;
  inputBorder: string;
}

const dark: ThemePalette = {
  cyan: '#00e5ff',
  red: '#ef4444',
  amber: '#f59e0b',
  green: '#10b981',
  blue: '#3b82f6',
  teal: '#0891b2',
  textPrimary: '#f0f9ff',
  textSecondary: '#64748b',
  textMuted: '#374151',
  bg: '#060b14',
  cardBg: 'rgba(13,21,37,0.95)',
  border: 'rgba(255,255,255,0.07)',
  tableHeaderBg: 'rgba(255,255,255,0.03)',
  inputBg: 'rgba(255,255,255,0.04)',
  inputBorder: 'rgba(255,255,255,0.09)',
};

const light: ThemePalette = {
  // Muted mid-tones — readable, calm, not eye-piercing
  cyan: '#0891b2',   // deep teal-cyan
  red: '#dc2626',    // brick red (slightly darker than bright red)
  amber: '#b45309',  // warm brown-amber
  green: '#059669',  // forest green
  blue: '#2563eb',   // calm blue
  teal: '#0e7490',   // deep teal
  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  bg: '#f1f5f9',
  cardBg: '#ffffff',
  border: '#e2e8f0',
  tableHeaderBg: '#f8fafc',
  inputBg: '#f8fafc',
  inputBorder: '#e2e8f0',
};

export function getPalette(isDark: boolean): ThemePalette {
  return isDark ? dark : light;
}

/** Returns a status color appropriate for the current theme */
export function statusColor(
  severity: 'critical' | 'warning' | 'ok' | 'info',
  isDark: boolean
): string {
  const p = getPalette(isDark);
  switch (severity) {
    case 'critical': return p.red;
    case 'warning': return p.amber;
    case 'ok': return p.green;
    case 'info': return p.cyan;
  }
}

/** Translucent bg/border for a colored badge that works in both modes */
export function badgeStyle(
  color: string,
  isDark: boolean
): { background: string; border: string } {
  return {
    background: isDark ? color + '14' : color + '18',
    border: `1px solid ${isDark ? color + '28' : color + '35'}`,
  };
}
