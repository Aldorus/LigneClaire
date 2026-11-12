import { Badge, Card, Group, Stack, Text } from '@mantine/core';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { elevation } from '@ligne-claire/ui';
import { fmtDate } from '../lib/format';
import { ReliabilityBadge } from './ReliabilityBadge';

export interface FeedItem {
  id: string;
  type: string;
  title: string;
  summary?: string | null;
  publishedAt: string;
  coverageCount: number;
  tags: string[];
  reliability: { displayScore?: number | null; primarySourceName?: string | null };
}

/**
 * `floating`: variant for the floating list on top of the map — translucent
 * background + slight blur ("invisible" drawer, the map shows through a little).
 */
export const ItemCard = ({ item, floating = false }: { item: FeedItem; floating?: boolean }) => {
  const { t } = useTranslation();
  const location = useLocation();
  return (
    <Card
      component={Link}
      to={`/event/${item.id}`}
      state={{ background: location }}
      withBorder
      padding="md"
      style={{
        textDecoration: 'none',
        color: 'inherit',
        ...(floating
          ? {
              // "Invisible" drawer: left→right gradient background (10% → 50%),
              // slight blur for readability; the map shows through under the cards.
              background:
                'linear-gradient(to right, rgba(251, 250, 246, 0.1), rgba(251, 250, 246, 0.5))',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              boxShadow: elevation.cardShadow,
            }
          : {}),
      }}
    >
      <Stack gap="xs">
        <Group gap="xs">
          <Badge variant="light">{t(`media.${item.type}`)}</Badge>
          <ReliabilityBadge
            score={item.reliability.displayScore}
            sourceName={item.reliability.primarySourceName}
          />
          <Text size="xs" c="dimmed">
            {fmtDate(item.publishedAt)}
          </Text>
        </Group>
        <Text fw={600} lineClamp={2}>
          {item.title}
        </Text>
        {item.summary && (
          <Text size="sm" c="dimmed" lineClamp={2}>
            {item.summary}
          </Text>
        )}
        <Group gap="xs" justify="space-between">
          <Text size="xs" c="dimmed">
            {item.reliability.primarySourceName ?? '—'} ·{' '}
            {t('card.coverages', { count: item.coverageCount })}
          </Text>
          {item.tags.length > 0 && (
            <Group gap={4}>
              {item.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} size="xs" variant="dot">
                  {tag}
                </Badge>
              ))}
            </Group>
          )}
        </Group>
      </Stack>
    </Card>
  );
};
