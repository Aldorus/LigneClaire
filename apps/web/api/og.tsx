import { ImageResponse } from '@vercel/og';
import { fetchOgEvent, type OgEvent } from '../og/event.js';
import { truncate } from '../og/meta.js';

/**
 * 1200×630 share image (Vercel Function, edge runtime).
 * - `/api/og?id=<event>`: event title, number of newsrooms, place, date;
 * - `/api/og`: the site's default card.
 * Colors = `@ligne-claire/ui` tokens (paper, ink, inkMuted, border, primary), copied
 * here so as not to bundle the design system into the function.
 */
export const config = { runtime: 'edge' };

const PAPER = '#fbfaf6';
const INK = '#232e2d';
const INK_MUTED = '#727a73';
const BORDER = '#d7dbd3';
const PRIMARY = '#2563eb';

/** Loads a Google Fonts font (TTF, subset limited to the displayed text). */
async function googleFont(
  family: string,
  weight: number,
  text: string,
): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return src ? await (await fetch(src)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

function fmtDate(iso: string): string {
  return new Intl.DateTimeFormat('fr-CA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso));
}

function subtitle(event: OgEvent): string {
  const parts = [
    event.coverageCount > 1 ? `Couvert par ${event.coverageCount} rédactions` : '1 rédaction',
    event.places[0],
    fmtDate(event.publishedAt),
  ];
  return parts.filter(Boolean).join(' · ');
}

export default async function handler(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id');
  const event = id ? await fetchOgEvent(id, 2500) : null;

  const title = event ? truncate(event.title, 120) : 'Comprendre un événement dans son contexte';
  const sub = event
    ? subtitle(event)
    : 'La carte de l’actualité · les récits · la fiabilité des sources';
  const brand = 'LIGNE CLAIRE';
  // Smaller title when it is long (≤ 3 lines at 1200 px).
  const titleSize = title.length > 90 ? 52 : title.length > 60 ? 60 : 68;

  const [serif, sans] = await Promise.all([
    googleFont('Newsreader', 600, title),
    googleFont('Inter', 600, `${brand}${sub}`),
  ]);
  const fonts = [
    ...(serif
      ? [{ name: 'Newsreader', data: serif, weight: 600 as const, style: 'normal' as const }]
      : []),
    ...(sans
      ? [{ name: 'Inter', data: sans, weight: 600 as const, style: 'normal' as const }]
      : []),
  ];

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: PAPER,
        color: INK,
        fontFamily: 'Inter',
      }}
    >
      <div style={{ width: 16, height: '100%', background: PRIMARY }} />
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* Site emblem (globe with a meridian), see `Emblem` in src/components/Layout.tsx. */}
          <svg width="52" height="52" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="9.5" stroke={INK} strokeWidth="1.8" />
            <ellipse cx="16" cy="16" rx="4" ry="9.5" stroke={INK} strokeWidth="1.8" />
            <path d="M6.9 12.8h18.2M6.9 19.2h18.2" stroke={INK} strokeWidth="1.8" />
            <path d="M16 3v26" stroke={PRIMARY} strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <div style={{ fontSize: 28, letterSpacing: 6, color: INK }}>{brand}</div>
        </div>
        <div
          style={{
            display: 'flex',
            fontFamily: 'Newsreader',
            fontSize: titleSize,
            lineHeight: 1.15,
            letterSpacing: -0.5,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: 'flex',
            borderTop: `2px solid ${BORDER}`,
            paddingTop: 28,
            fontSize: 28,
            color: INK_MUTED,
          }}
        >
          {sub}
        </div>
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: fonts.length ? fonts : undefined,
      headers: {
        'cache-control': event
          ? 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
          : 'public, max-age=86400, s-maxage=604800',
      },
    },
  );
}
