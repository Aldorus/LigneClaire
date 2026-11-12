import type { ReactNode } from 'react';
import { Button, Center, Stack, Text } from '@mantine/core';
import { PostHogErrorBoundary, PostHogProvider } from 'posthog-js/react';
import { analyticsEnabled, posthog } from '../lib/analytics';

const fallback = (
  <Center h="100vh">
    <Stack align="center" gap="sm">
      <Text fw={600}>An unexpected error occurred.</Text>
      <Button variant="light" onClick={() => window.location.reload()}>
        Reload the page
      </Button>
    </Stack>
  </Center>
);

/** Provides PostHog to the tree and captures React render errors (fallback screen). */
export const AppErrorBoundary = ({ children }: { children: ReactNode }) => {
  if (!analyticsEnabled) return <>{children}</>;
  return (
    <PostHogProvider client={posthog}>
      <PostHogErrorBoundary fallback={fallback}>{children}</PostHogErrorBoundary>
    </PostHogProvider>
  );
};
