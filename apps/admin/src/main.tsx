import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { RouterProvider } from 'react-router-dom';
import { Provider as UrqlProvider } from 'urql';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { initAnalytics } from './lib/analytics';
import { AuthProvider } from './lib/auth';
import { urqlClient } from './lib/urql';
import { router } from './router';

initAnalytics();

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element not found');

createRoot(rootEl).render(
  <StrictMode>
    <MantineProvider defaultColorScheme="auto">
      <Notifications />
      <AppErrorBoundary>
        <UrqlProvider value={urqlClient}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </UrqlProvider>
      </AppErrorBoundary>
    </MantineProvider>
  </StrictMode>,
);
