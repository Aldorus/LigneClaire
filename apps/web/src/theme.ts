import { createTheme } from '@mantine/core';
import { accent, ink, primaryShade, sage, semanticColors, typography } from '@ligne-claire/ui';

/**
 * "Ligne Claire editorial" Mantine theme — applies the shared tokens
 * (`packages/ui`): cream paper, slate-green ink, brick accent, Newsreader
 * serif for the brand/headings, Inter for the interface.
 */
export const theme = createTheme({
  primaryColor: 'brick',
  primaryShade,
  colors: {
    brick: accent,
    ink: ink,
    sage: sage,
  },
  white: semanticColors.surface,
  black: semanticColors.ink,
  fontFamily: typography.sans,
  headings: {
    fontFamily: typography.serif,
    fontWeight: '600',
  },
  defaultRadius: 'md',
  radius: {
    md: '8px',
  },
  components: {
    Paper: {
      defaultProps: {
        bg: semanticColors.surface,
      },
    },
  },
});
