import { Badge, Divider, Group, Progress, Stack, Text } from '@mantine/core';
import { IconCircleCheck, IconCircleDashed } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import { semanticColors } from '@ligne-claire/ui';
import { reliabilityLevel } from '../lib/format';

/** One factor of the "why this score" as exposed by `core`. */
export interface Factor {
  key: string;
  applicable: boolean;
  value?: number | null;
  weight: number;
  reason?: string | null;
  detail?: unknown;
}

export interface ReliabilityDetails {
  displayScore?: number | null;
  confidence?: string | null;
  evaluatedOn?: string | null;
  factors: Factor[];
}

const pct = (v?: number | null) => (v == null ? '—' : `${Math.round(v * 100)} %`);
const num = (detail: unknown, k: string): number => {
  const v = (detail as Record<string, unknown> | null)?.[k];
  return typeof v === 'number' ? v : 0;
};

/** Sentence explaining a factor (or why it does not apply). */
const FactorLine = ({ factor, scope }: { factor: Factor; scope: 'article' | 'source' }) => {
  const { t } = useTranslation();
  const d = factor.detail;
  let text: string;
  if (factor.key === 'manualOverride') {
    text = t('reliability.factor.manualOverride', { reason: factor.reason ?? '—' });
  } else if (!factor.applicable) {
    text = t(`reliability.reason.${factor.reason ?? 'INSUFFICIENT_DATA'}`, {
      count: num(d, 'count'),
      required: num(d, 'required'),
    });
  } else if (scope === 'article' && factor.key === 'signals') {
    text = t('reliability.factor.article.signals', {
      sensationalism: pct(num(d, 'sensationalism')),
      attribution: pct(num(d, 'attribution')),
      factuality: pct(num(d, 'factuality')),
    });
  } else if (scope === 'article' && factor.key === 'corroboration') {
    text = t('reliability.factor.article.corroboration', { count: num(d, 'sources') });
  } else if (scope === 'article' && factor.key === 'source') {
    text = t('reliability.factor.article.source');
  } else {
    text = t(`reliability.factor.source.${factor.key}`, {
      corroborated: num(d, 'corroborated'),
      primary: num(d, 'primary'),
      total: num(d, 'total'),
      analyzed: num(d, 'analyzed'),
    });
  }
  const label = t(`reliability.label.${scope}.${factor.key}`);
  return (
    <Group gap="xs" wrap="nowrap" align="flex-start">
      {factor.applicable ? (
        <IconCircleCheck
          size={16}
          color={semanticColors.primary}
          style={{ flexShrink: 0, marginTop: 2 }}
        />
      ) : (
        <IconCircleDashed
          size={16}
          color={semanticColors.inkMuted}
          style={{ flexShrink: 0, marginTop: 2 }}
        />
      )}
      <Stack gap={2} style={{ flex: 1 }}>
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" fw={600}>
            {label}
          </Text>
          {factor.applicable && factor.key !== 'manualOverride' && (
            <Text size="xs" c="dimmed">
              {pct(factor.value)}
            </Text>
          )}
        </Group>
        {factor.applicable && factor.value != null && factor.key !== 'manualOverride' && (
          <Progress value={factor.value * 100} size="xs" />
        )}
        <Text size="xs" c={factor.applicable ? undefined : 'dimmed'}>
          {text}
        </Text>
      </Stack>
    </Group>
  );
};

const ScoreHeader = ({ title, details }: { title: string; details: ReliabilityDetails }) => {
  const { t } = useTranslation();
  const { key, color } = reliabilityLevel(details.displayScore);
  return (
    <Group justify="space-between" wrap="nowrap" align="flex-start">
      <Text size="sm" fw={700} style={{ flex: 1, minWidth: 0 }}>
        {title}
      </Text>
      <Group gap={6} wrap="nowrap" style={{ flexShrink: 0 }}>
        <Badge color={color} variant="light" size="sm" style={{ overflow: 'visible' }}>
          {details.displayScore == null
            ? t('reliability.notRated')
            : `${t(`reliability.${key}`)} · ${pct(details.displayScore)}`}
        </Badge>
        {details.confidence && (
          <Text size="xs" c="dimmed">
            {t(`reliability.confidence.${details.confidence}`)}
          </Text>
        )}
      </Group>
    </Group>
  );
};

/**
 * "Why this score?" (BR-011/012): score of the article then of its newsroom,
 * each factor with its value and a sentence — including those that do not apply.
 */
export function ReliabilityExplainer({
  article,
  source,
  sourceName,
}: {
  article: ReliabilityDetails;
  source?: ReliabilityDetails | null;
  sourceName?: string | null;
}) {
  const { t } = useTranslation();
  return (
    <Stack gap="sm" w={340}>
      <Text size="xs" tt="uppercase" fw={700} c="dimmed">
        {t('reliability.why')}
      </Text>
      <ScoreHeader title={t('reliability.articleTitle')} details={article} />
      {article.factors.map((f) => (
        <FactorLine key={`a-${f.key}`} factor={f} scope="article" />
      ))}
      <Text size="xs" c="dimmed" fs="italic">
        {t('reliability.evaluatedOn.EXCERPT')}
      </Text>
      {source && (
        <>
          <Divider />
          <ScoreHeader
            title={t('reliability.sourceTitle', { name: sourceName ?? '' })}
            details={source}
          />
          {source.factors.map((f) => (
            <FactorLine key={`s-${f.key}`} factor={f} scope="source" />
          ))}
        </>
      )}
    </Stack>
  );
}
