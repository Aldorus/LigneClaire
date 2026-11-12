import type { ReactNode } from 'react';
import { Alert } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import type { CombinedError } from 'urql';
import { LoadingBar } from './Loading';

interface AsyncResult<T> {
  fetching: boolean;
  error?: CombinedError;
  data?: T;
}

/** Renders the fetching / error / data states of an urql query. */
export function Async<T>({
  result,
  children,
}: {
  result: AsyncResult<T>;
  children: (data: T) => ReactNode;
}) {
  const { t } = useTranslation();
  if (result.data != null) {
    return <>{children(result.data)}</>;
  }
  if (result.fetching) {
    return <LoadingBar />;
  }
  if (result.error) {
    return (
      <Alert color="red" title={t('common.error')}>
        {result.error.message}
      </Alert>
    );
  }
  return null;
}
