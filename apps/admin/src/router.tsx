import { createBrowserRouter } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { EventDetail } from './pages/EventDetail';
import { Events } from './pages/Events';
import { FluxDetail } from './pages/FluxDetail';
import { FluxList } from './pages/FluxList';
import { FluxNew } from './pages/FluxNew';
import { LlmTraceDetail } from './pages/LlmTraceDetail';
import { LlmTraces } from './pages/LlmTraces';
import { Runs } from './pages/Runs';
import { Settings } from './pages/Settings';
import { SourceDetail } from './pages/SourceDetail';
import { Sources } from './pages/Sources';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'flux', element: <FluxList /> },
      { path: 'flux/new', element: <FluxNew /> },
      { path: 'flux/:id', element: <FluxDetail /> },
      { path: 'runs', element: <Runs /> },
      { path: 'sources', element: <Sources /> },
      { path: 'sources/:id', element: <SourceDetail /> },
      { path: 'events', element: <Events /> },
      { path: 'events/:id', element: <EventDetail /> },
      { path: 'llm', element: <LlmTraces /> },
      { path: 'llm/:id', element: <LlmTraceDetail /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
]);
