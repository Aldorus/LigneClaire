import { Anchor, Badge, Group, Tooltip } from '@mantine/core';
import { IconSparkles } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';

/**
 * AI usage indicators (BR-013) — declarative only: policy published by the
 * newsroom and explicit mention in the article. Nothing is shown without a declaration.
 */
export const AiIndicators = ({
  ai,
}: {
  ai: { sourcePolicy: string; sourcePolicyUrl?: string | null; articleDisclosed: boolean };
}) => {
  const { t } = useTranslation();
  const hasPolicy = ai.sourcePolicy !== 'UNDECLARED';
  if (!hasPolicy && !ai.articleDisclosed) return null;
  const policy = (
    <Badge size="xs" variant="outline" color="grape" leftSection={<IconSparkles size={10} />}>
      {t(`ai.policy.${ai.sourcePolicy}`)}
    </Badge>
  );
  return (
    <Tooltip label={t('ai.tip')} withArrow multiline w={240}>
      <Group gap={4} onClick={(e) => e.stopPropagation()}>
        {ai.articleDisclosed && (
          <Badge size="xs" variant="light" color="grape" leftSection={<IconSparkles size={10} />}>
            {t('ai.articleDisclosed')}
          </Badge>
        )}
        {hasPolicy &&
          (ai.sourcePolicyUrl ? (
            <Anchor
              href={ai.sourcePolicyUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              underline="never"
            >
              {policy}
            </Anchor>
          ) : (
            policy
          ))}
      </Group>
    </Tooltip>
  );
};
