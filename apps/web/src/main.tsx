import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import './i18n';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MantineProvider } from '@mantine/core';
import { BrowserRouter } from 'react-router-dom';
import { Provider as UrqlProvider } from 'urql';
import { App } from './App';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { initAnalytics } from './lib/analytics';
import { AuthProvider } from './lib/auth';
import { urqlClient } from './lib/urql';
import { theme } from './theme';

initAnalytics();

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Cannot find #root element');

createRoot(rootEl).render(
  <StrictMode>
    <MantineProvider theme={theme} forceColorScheme="light">
      <AppErrorBoundary>
        <UrqlProvider value={urqlClient}>
          <AuthProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </AuthProvider>
        </UrqlProvider>
      </AppErrorBoundary>
    </MantineProvider>
  </StrictMode>,
);
