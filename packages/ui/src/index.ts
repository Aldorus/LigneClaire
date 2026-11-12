/**
 * Ligne Claire's design system — layer (tokens/theme + business components)
 * on top of Mantine, shared by `web` and `admin`.
 *
 * To come: theme provider, components (reliability badge,
 * item card, etc.). See "Technical architecture" §3-4.
 */
export const UI_VERSION = '0.0.0';

// "Ligne Claire editorial" color & typography tokens (source of truth).
export * from './tokens.js';

// Logo (emblem) shared by the web and admin headers.
export { LogoMark } from './logo.js';
