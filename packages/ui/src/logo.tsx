/**
 * Ligne Claire emblem: a globe with a meridian crossed top to bottom by the blue
 * "clear line". Single source of the logo (web and admin headers); the static
 * icons (favicon.svg, apple-touch-icon.png, icon-512.png) and the OG image
 * reproduce exactly this drawing (viewBox 32×32).
 *
 * The globe takes the text color (`currentColor`) to follow the theme;
 * the vertical stroke keeps the accent.
 */
export const LogoMark = ({
  size = 28,
  accent = '#2563eb',
  title,
}: {
  size?: number;
  /** Color of the vertical line (default: `semanticColors.primary`). */
  accent?: string;
  /** Alternative text; without a title, the logo is decorative (aria-hidden). */
  title?: string;
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <g stroke="currentColor" strokeWidth="1.8">
        <circle cx="16" cy="16" r="9.5" />
        <ellipse cx="16" cy="16" rx="4" ry="9.5" />
        <path d="M6.9 12.8h18.2M6.9 19.2h18.2" />
      </g>
      <path d="M16 3v26" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};
