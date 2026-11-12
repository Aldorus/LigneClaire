import { AppShell, Badge, Button, Group, NavLink, ScrollArea, Text, Title } from '@mantine/core';
import {
  IconBuildingBroadcastTower,
  IconHistory,
  IconLayoutDashboard,
  IconLogout,
  IconNews,
  IconRss,
  IconSettings,
  IconSparkles,
} from '@tabler/icons-react';
import { NavLink as RouterNavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { LogoMark } from '@ligne-claire/ui';

const ROLE_COLOR: Record<string, string> = { ADMIN: 'teal', OPERATOR: 'blue', VIEWER: 'gray' };

const AuthStatus = () => {
  const { viewer, signIn, signOut, configured } = useAuth();
  if (viewer) {
    return (
      <Group gap="xs">
        <Badge color={ROLE_COLOR[viewer.role] ?? 'gray'} variant="light">
          {viewer.role}
        </Badge>
        <Text size="sm">{viewer.name ?? viewer.email}</Text>
        <Button
          size="xs"
          variant="subtle"
          color="gray"
          leftSection={<IconLogout size={14} />}
          onClick={signOut}
        >
          Sign out
        </Button>
      </Group>
    );
  }
  if (!configured) {
    return (
      <Text size="xs" c="dimmed">
        auth not configured (dev)
      </Text>
    );
  }
  return (
    <Button size="xs" onClick={signIn}>
      Sign in (Google)
    </Button>
  );
};

const LINKS = [
  { to: '/', label: 'Dashboard', icon: IconLayoutDashboard, end: true },
  { to: '/flux', label: 'Flux', icon: IconRss, end: false },
  { to: '/runs', label: 'Runs', icon: IconHistory, end: false },
  { to: '/sources', label: 'Sources', icon: IconBuildingBroadcastTower, end: false },
  { to: '/events', label: 'Events', icon: IconNews, end: false },
  { to: '/llm', label: 'LLM traces', icon: IconSparkles, end: false },
  { to: '/settings', label: 'Reliability settings', icon: IconSettings, end: false },
];

export const Layout = () => {
  const { pathname } = useLocation();
  return (
    <AppShell header={{ height: 56 }} navbar={{ width: 220, breakpoint: 'xs' }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="xs">
            <LogoMark size={26} />
            <Title order={4}>Ligne Claire</Title>
            <Badge variant="light" color="gray">
              admin
            </Badge>
          </Group>
          <AuthStatus />
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="xs">
        <ScrollArea>
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              component={RouterNavLink}
              to={l.to}
              end={l.end}
              label={l.label}
              leftSection={<l.icon size={18} />}
              active={l.end ? pathname === l.to : pathname.startsWith(l.to)}
            />
          ))}
        </ScrollArea>
      </AppShell.Navbar>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
};
