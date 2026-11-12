import type { ReactNode } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';
import { PostHogErrorBoundary, PostHogProvider } from 'posthog-js/react';
import { useTranslation } from 'react-i18next';
import { analyticsEnabled, posthog } from '../lib/analytics';

const Fallback = () => {
  const { t } = useTranslation();
  return (
    <Center h="100vh">
      <Stack align="center" gap="sm">
        <Text fw={600}>{t('common.crash')}</Text>
        <Button variant="light" onClick={() => window.location.reload()}>
          {t('common.reload')}
        </Button>
      </Stack>
    </Center>
  );
};

/** Provides PostHog to the tree and captures React render errors (fallback screen). */
export const AppErrorBoundary = ({ children }: { children: ReactNode }) => {
  if (!analyticsEnabled) return <>{children}</>;
  return (
    <PostHogProvider client={posthog}>
      <PostHogErrorBoundary fallback={<Fallback />}>{children}</PostHogErrorBoundary>
    </PostHogProvider>
  );
};
