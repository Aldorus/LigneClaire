import { Route, Routes, useLocation, type Location } from 'react-router-dom';
import { Layout } from './components/Layout';
import { EventDrawer } from './components/EventDrawer';
import { Home } from './pages/Home';
import { Search } from './pages/Search';

/**
 * Routing with a "background location": an event page opened from
 * the app shows in a drawer ON TOP of the current page (the map stays
 * mounted underneath), while keeping a clean `/event/:id` URL. Opened
 * directly by URL (no background), the map is the backdrop.
 */
export const App = () => {
  const location = useLocation();
  const state = location.state as { background?: Location } | null;
  const background = state?.background;

  return (
    <>
      <Routes location={background ?? location}>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          {/* Backdrop of an event page opened directly by URL: the map. */}
          <Route path="event/:id" element={<Home />} />
        </Route>
      </Routes>

      {/* Event page drawer, overlaid whatever the background page. */}
      <Routes>
        <Route path="/event/:id" element={<EventDrawer />} />
      </Routes>
    </>
  );
};
