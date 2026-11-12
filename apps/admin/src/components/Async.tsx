import type { ReactNode } from 'react';
import { Alert, Center, Loader } from '@mantine/core';
import type { CombinedError } from 'urql';

interface AsyncResult<T> {
  fetching: boolean;
  error?: CombinedError;
  data?: T;
}

/**
 * Renders the states of an urql query. Once there is data, it stays
 * displayed DURING a background refetch (toggle, pagination, filter…):
 * the full-screen loader only appears on the very first load — no flash.
 */
export function Async<T>({
  result,
  children,
}: {
  result: AsyncResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (result.data != null) {
    return <>{children(result.data)}</>;
  }
  if (result.fetching) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (result.error) {
    return (
      <Alert color="red" title="Error">
        {result.error.message}
      </Alert>
    );
  }
  return null;
}
