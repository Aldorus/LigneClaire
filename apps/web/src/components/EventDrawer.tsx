import { useEffect, useState } from 'react';
import { Drawer } from '@mantine/core';
import { useLocation, useNavigate } from 'react-router-dom';
import { semanticColors } from '@ligne-claire/ui';
import { EventDetail } from '../pages/EventDetail';

/**
 * Event page in a drawer (70%) on top of the map (clean `/event/:id` URL).
 * The map stays mounted underneath (light overlay).
 *
 * Opening/closing is driven by local state so that the transitions
 * actually play: mount closed then open (enter animation), and on
 * close animate first, then navigate (unmount) once the animation is done.
 */
export const EventDrawer = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const hasBackground = Boolean((location.state as { background?: unknown } | null)?.background);

  const [opened, setOpened] = useState(false);
  useEffect(() => setOpened(true), []);

  const leave = () => (hasBackground ? navigate(-1) : navigate('/'));

  return (
    <Drawer
      opened={opened}
      onClose={() => setOpened(false)}
      onExitTransitionEnd={leave}
      position="right"
      size="70%"
      withCloseButton={false}
      overlayProps={{ backgroundOpacity: 0.2, blur: 1 }}
      transitionProps={{
        transition: 'slide-left',
        duration: 320,
        timingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      styles={{
        body: { padding: 0 },
        content: { background: semanticColors.paper },
      }}
    >
      <EventDetail onClose={() => setOpened(false)} />
    </Drawer>
  );
};
