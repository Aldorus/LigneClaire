import { Badge, Popover, Tooltip, UnstyledButton, type MantineSize } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { reliabilityLevel } from '../lib/format';
import { ReliabilityExplainer, type ReliabilityDetails } from './ReliabilityExplainer';

export function ReliabilityBadge({
  score,
  sourceName,
  size,
  details,
}: {
  score?: number | null;
  sourceName?: string | null;
  size?: MantineSize;
  /** If provided, the badge opens the "why this score" on click (BR-011/012). */
  details?: { article: ReliabilityDetails; source?: ReliabilityDetails | null };
}) {
  const { t } = useTranslation();
  const { key, color } = reliabilityLevel(score);
  const badge = (
    <Badge
      color={color}
      variant="light"
      size={size}
      style={details ? { cursor: 'pointer' } : undefined}
    >
      {t('reliability.badge', { level: t(`reliability.${key}`) })}
    </Badge>
  );

  if (details) {
    return (
      <Popover
        position="bottom-start"
        shadow="md"
        withArrow
        width={372}
        // Stays on screen: flips, shifts and caps the height to the available space.
        middlewares={{ flip: true, shift: { padding: 8 }, size: { padding: 8 } }}
      >
        <Popover.Target>
          <UnstyledButton aria-label={t('reliability.why')}>{badge}</UnstyledButton>
        </Popover.Target>
        <Popover.Dropdown style={{ overflowY: 'auto' }}>
          <ReliabilityExplainer
            article={details.article}
            source={details.source}
            sourceName={sourceName}
          />
        </Popover.Dropdown>
      </Popover>
    );
  }

  const source = sourceName ?? t('reliability.unknownSource');
  const tip =
    score == null
      ? t('reliability.tipNotRated', { source })
      : t('reliability.tipScored', { pct: (score * 100).toFixed(0), source });
  return (
    <Tooltip label={tip} withArrow>
      {badge}
    </Tooltip>
  );
}
