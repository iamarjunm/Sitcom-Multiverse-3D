'use client';

import type { CSSProperties } from 'react';
import type { SceneId } from '@/types/sitcom';

interface LoaderTheme {
  accent: string;
  secondary: string;
  bg: string;
  pattern: string;
  badge: string;
  quote: string;
  emblem: (accent: string, secondary: string) => React.ReactNode;
}

const LOADER_THEMES: Record<SceneId, LoaderTheme> = {
  hub: {
    accent: '#f6b73c',
    secondary: '#ef4444',
    bg: 'radial-gradient(ellipse at 50% 42%, #291c12 0%, #10121a 56%, #050609 100%)',
    pattern: 'repeating-linear-gradient(90deg, rgba(246,183,60,0.03) 0 2px, transparent 2px 54px)',
    badge: 'SOUNDSTAGE CONCOURSE · 7 UNIVERSES',
    quote: '“Cue the studio lights — pick a door to step inside.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <polygon points="48,10 58,36 86,36 63,52 72,78 48,62 24,78 33,52 10,36 38,36" fill="none" stroke={a} strokeWidth="3.2" strokeLinejoin="round" />
        <circle cx="48" cy="48" r="38" fill="none" stroke={s} strokeWidth="1.4" strokeDasharray="6 6" className="loader-spin" />
        <circle cx="48" cy="48" r="8" fill={a} opacity="0.85" />
      </svg>
    ),
  },
  office: {
    accent: '#3b82f6',
    secondary: '#cbd5e1',
    bg: 'radial-gradient(ellipse at 50% 40%, #15253f 0%, #0b1220 58%, #05070c 100%)',
    pattern: 'linear-gradient(rgba(59,130,246,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.06) 1px, transparent 1px)',
    badge: 'SCRANTON, PA · SUITE 200',
    quote: '“I love inside jokes. I’d love to be a part of one someday.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <rect x="20" y="20" width="46" height="58" rx="4" fill="none" stroke={s} strokeWidth="2.8" />
        <rect x="30" y="14" width="46" height="58" rx="4" fill="rgba(59,130,246,0.14)" stroke={a} strokeWidth="3" />
        <line x1="38" y1="30" x2="68" y2="30" stroke={s} strokeWidth="2.5" strokeLinecap="round" />
        <line x1="38" y1="42" x2="62" y2="42" stroke={s} strokeWidth="2.5" strokeLinecap="round" />
        <line x1="38" y1="54" x2="66" y2="54" stroke={a} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  friends: {
    accent: '#c084fc',
    secondary: '#facc15',
    bg: 'radial-gradient(ellipse at 50% 40%, #3a1f5c 0%, #170d26 56%, #07050c 100%)',
    pattern: 'radial-gradient(rgba(250,204,21,0.07) 1.5px, transparent 1.5px)',
    badge: 'GREENWICH VILLAGE · APT #20',
    quote: '“Welcome to the real world. It sucks. You’re gonna love it.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <rect x="26" y="16" width="44" height="64" rx="6" fill="rgba(192,132,252,0.12)" stroke={s} strokeWidth="5" />
        <rect x="34" y="24" width="28" height="48" rx="3" fill="none" stroke={s} strokeWidth="2" />
        <circle cx="48" cy="48" r="5" fill={a} />
        <circle cx="32" cy="22" r="2.5" fill={s} />
        <circle cx="64" cy="22" r="2.5" fill={s} />
        <circle cx="32" cy="74" r="2.5" fill={s} />
        <circle cx="64" cy="74" r="2.5" fill={s} />
      </svg>
    ),
  },
  newgirl: {
    accent: '#10b981',
    secondary: '#f4a261',
    bg: 'radial-gradient(ellipse at 50% 42%, #133834 0%, #1b1715 58%, #070908 100%)',
    pattern: 'linear-gradient(rgba(244,162,97,0.045) 2px, transparent 2px), linear-gradient(90deg, rgba(16,185,129,0.05) 2px, transparent 2px)',
    badge: '837 TRACTION AVE · LA ARTS DISTRICT · LOFT 4D',
    quote: '“Who’s that girl? It’s Jess! Mind the Douchebag Jar.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <rect x="16" y="20" width="64" height="54" rx="4" fill="rgba(16,185,129,0.09)" stroke={s} strokeWidth="2.8" />
        <line x1="48" y1="20" x2="48" y2="74" stroke={s} strokeWidth="2.2" />
        <line x1="16" y1="47" x2="80" y2="47" stroke={s} strokeWidth="2.2" />
        <rect x="37" y="42" width="22" height="28" rx="6" fill="rgba(16,185,129,0.22)" stroke={a} strokeWidth="2.8" />
        <line x1="40" y1="38" x2="56" y2="38" stroke={a} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="48" cy="56" r="3" fill="#fde68a" />
      </svg>
    ),
  },
  b99: {
    accent: '#38bdf8',
    secondary: '#fbbf24',
    bg: 'radial-gradient(ellipse at 50% 38%, #102a46 0%, #091322 58%, #04070d 100%)',
    pattern: 'linear-gradient(rgba(56,189,248,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.06) 1px, transparent 1px)',
    badge: 'BROOKLYN, NY · 99TH PRECINCT & HOLDING JAIL',
    quote: '“Cool, cool, cool, cool, cool. No doubt, no doubt.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <path d="M48 12 L78 24 L74 58 C70 72 58 80 48 84 C38 80 26 72 22 58 L18 24 Z" fill="rgba(56,189,248,0.14)" stroke={s} strokeWidth="3.2" />
        <text x="48" y="57" textAnchor="middle" fill={a} fontSize="28" fontWeight="800" fontFamily="monospace">99</text>
      </svg>
    ),
  },
  tbbt: {
    accent: '#f59e0b',
    secondary: '#fef3c7',
    bg: 'radial-gradient(ellipse at 50% 42%, #3a230b 0%, #14100b 58%, #060504 100%)',
    pattern: 'radial-gradient(rgba(245,158,11,0.065) 1.5px, transparent 1.5px)',
    badge: 'PASADENA, CA · FLOOR 4 · ELEVATOR OUT OF ORDER',
    quote: '“That’s my spot. Always warm, never drafty.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <g className="loader-spin">
          <ellipse cx="48" cy="48" rx="36" ry="14" fill="none" stroke={a} strokeWidth="2.4" />
          <ellipse cx="48" cy="48" rx="36" ry="14" fill="none" stroke={s} strokeWidth="2.2" transform="rotate(60 48 48)" />
          <ellipse cx="48" cy="48" rx="36" ry="14" fill="none" stroke={a} strokeWidth="2.2" transform="rotate(120 48 48)" />
        </g>
        <circle cx="48" cy="48" r="7" fill={s} />
      </svg>
    ),
  },
  himym: {
    accent: '#eab308',
    secondary: '#60a5fa',
    bg: 'radial-gradient(ellipse at 50% 42%, #3a1920 0%, #12101a 56%, #050508 100%)',
    pattern: 'repeating-linear-gradient(135deg, rgba(234,179,8,0.03) 0 1px, transparent 1px 28px)',
    badge: 'WEST 81ST STREET · NEW YORK CITY · 3 DOORS',
    quote: '“Kids, this is the foyer where it all begins…”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <path d="M18 48 C18 28 32 16 48 16 C64 16 78 28 78 48 Z" fill="rgba(234,179,8,0.2)" stroke={a} strokeWidth="3.2" />
        <path d="M48 48 L48 72 C48 78 40 78 40 72" fill="none" stroke={a} strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="68" cy="24" r="5" fill="none" stroke={s} strokeWidth="2.4" />
      </svg>
    ),
  },
  himym_bar: {
    accent: '#ef4444',
    secondary: '#f59e0b',
    bg: 'radial-gradient(ellipse at 50% 44%, #3d1616 0%, #160e0b 58%, #060404 100%)',
    pattern: 'radial-gradient(rgba(245,158,11,0.07) 2px, transparent 2px)',
    badge: 'MACLAREN’S PUB · RED BOOTH & JUKEBOX',
    quote: '“It’s gonna be legend — wait for it…”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <rect x="28" y="26" width="34" height="48" rx="6" fill="rgba(245,158,11,0.16)" stroke={s} strokeWidth="3" />
        <path d="M62 36 L74 36 C78 36 78 58 74 58 L62 58" fill="none" stroke={s} strokeWidth="3" />
        <path d="M28 36 C36 30 52 30 62 36" fill="none" stroke={a} strokeWidth="3" />
        <circle cx="45" cy="20" r="6" fill="#fef3c7" opacity="0.8" />
      </svg>
    ),
  },
  himym_ted: {
    accent: '#eab308',
    secondary: '#38bdf8',
    bg: 'radial-gradient(ellipse at 50% 42%, #1d2c4a 0%, #14121b 58%, #06060b 100%)',
    pattern: 'linear-gradient(rgba(56,189,248,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(234,179,8,0.05) 1px, transparent 1px)',
    badge: 'APARTMENT 4C · UPPER WEST SIDE',
    quote: '“Nothing good happens after 2 A.M. — except exploring 4C.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <line x1="22" y1="22" x2="74" y2="74" stroke={a} strokeWidth="3.6" strokeLinecap="round" />
        <line x1="74" y1="22" x2="22" y2="74" stroke={a} strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="48" cy="48" r="22" fill="rgba(56,189,248,0.14)" stroke={s} strokeWidth="2.8" />
      </svg>
    ),
  },
  himym_barney: {
    accent: '#818cf8',
    secondary: '#38bdf8',
    bg: 'radial-gradient(ellipse at 50% 40%, #1d1c48 0%, #0a0b1d 58%, #04040a 100%)',
    pattern: 'repeating-linear-gradient(45deg, rgba(129,140,248,0.045) 0 1px, transparent 1px 26px)',
    badge: 'FORTRESS OF BARNITUDE · PENTHOUSE',
    quote: '“…DARY! Suit up and mind the security lasers.”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <polygon points="48,14 60,26 54,76 48,84 42,76 36,26" fill="rgba(129,140,248,0.2)" stroke={a} strokeWidth="3" strokeLinejoin="round" />
        <line x1="16" y1="40" x2="80" y2="40" stroke={s} strokeWidth="2" strokeDasharray="8 6" />
        <line x1="22" y1="58" x2="74" y2="58" stroke="#f43f5e" strokeWidth="1.6" strokeDasharray="5 5" />
      </svg>
    ),
  },
  psych: {
    accent: '#22c55e',
    secondary: '#facc15',
    bg: 'radial-gradient(ellipse at 50% 42%, #0e3824 0%, #0c191b 58%, #040907 100%)',
    pattern: 'radial-gradient(rgba(34,197,94,0.08) 1.6px, transparent 1.6px)',
    badge: 'SANTA BARBARA BOARDWALK · PSYCH AGENCY',
    quote: '“I’ve heard it both ways. Spot the pineapple!”',
    emblem: (a, s) => (
      <svg viewBox="0 0 96 96" className="loader-emblem-svg">
        <path d="M48 16 L40 32 M48 14 L48 34 M48 16 L56 32 M36 22 L44 33 M60 22 L52 33" stroke={a} strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="48" cy="56" rx="18" ry="24" fill="rgba(250,204,21,0.22)" stroke={s} strokeWidth="3.2" />
        <path d="M36 46 L60 66 M36 66 L60 46" stroke={s} strokeWidth="1.8" opacity="0.7" />
      </svg>
    ),
  },
};

export function UniverseLoader({
  active,
  sceneId,
  title,
  tagline,
}: {
  active: boolean;
  sceneId: SceneId;
  title: string;
  tagline: string;
}) {
  const theme = LOADER_THEMES[sceneId] ?? LOADER_THEMES.hub;
  const bgSize = sceneId === 'friends' || sceneId === 'tbbt' || sceneId === 'himym_bar' || sceneId === 'psych' ? '28px 28px' : '44px 44px';

  return (
    <div
      className={`fade-curtain universe-loader ${active ? 'is-active' : ''}`}
      style={
        {
          background: theme.bg,
          '--loader-accent': theme.accent,
          '--loader-secondary': theme.secondary,
        } as CSSProperties
      }
    >
      <div
        className="universe-loader-pattern"
        style={{ backgroundImage: theme.pattern, backgroundSize: bgSize }}
      />
      <div className="universe-loader-card">
        <div className="loader-emblem-ring">{theme.emblem(theme.accent, theme.secondary)}</div>
        <div className="on-air-badge" style={{ borderColor: `${theme.accent}88`, background: `${theme.accent}1f`, color: theme.accent }}>
          <span className="on-air-dot" style={{ background: theme.accent, boxShadow: `0 0 12px ${theme.accent}` }} />
          <span>{theme.badge}</span>
        </div>
        <div className="curtain-title" style={{ textShadow: `0 0 32px ${theme.accent}55` }}>
          {title}
        </div>
        <div className="universe-loader-quote">{theme.quote}</div>
        <div className="curtain-tag" style={{ color: theme.accent }}>
          {tagline}
        </div>
        <div className="load-track" style={{ marginTop: 10, width: 'min(360px, 76vw)' }}>
          <div
            className="load-fill loader-shimmer"
            style={{
              width: active ? '88%' : '100%',
              background: `linear-gradient(90deg, ${theme.secondary}, ${theme.accent}, #ffffff, ${theme.accent})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
