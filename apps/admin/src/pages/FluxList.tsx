import { useState } from 'react';
import {
  Anchor,
  Badge,
  Button,
  Group,
  SegmentedControl,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPlayerPlay, IconPlus, IconSearch } from '@tabler/icons-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { fmtDate, statusColor } from '../lib/format';

const FluxListQuery = graphql(`
  query FluxList {
    fluxes {
      id
      name
      kind
      enabled
      status
      lastRunAt
      lastError
      stats {
        totalRuns
        eventsProduced
      }
    }
  }
`);

const SetFluxEnabledMutation = graphql(`
  mutation SetFluxEnabled($id: ID!, $enabled: Boolean!) {
    setFluxEnabled(id: $id, enabled: $enabled) {
      id
      enabled
      status
    }
  }
`);

const RunFluxNowMutation = graphql(`
  mutation RunFluxNow($id: ID!) {
    runFluxNow(id: $id) {
      id
      status
      fetchedCount
      eventsCreated
      skippedCount
    }
  }
`);

type EnabledFilter = 'all' | 'active' | 'inactive';
const ENABLED_FILTERS: EnabledFilter[] = ['all', 'active', 'inactive'];

export const FluxList = () => {
  const [result, reexecute] = useQuery({ query: FluxListQuery });
  const [, setEnabled] = useMutation(SetFluxEnabledMutation);
  const [, runNow] = useMutation(RunFluxNowMutation);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  // Active / inactive filter, kept in the URL (`?state=active`) to survive a refresh.
  const [params, setParams] = useSearchParams();
  const state = params.get('state');
  const enabledFilter: EnabledFilter = ENABLED_FILTERS.includes(state as EnabledFilter)
    ? (state as EnabledFilter)
    : 'all';
  const setEnabledFilter = (value: EnabledFilter) => {
    const next = new URLSearchParams(params);
    if (value === 'all') next.delete('state');
    else next.set('state', value);
    setParams(next, { replace: true });
  };
  // Optimistic toggle state: the wanted value while the mutation is in flight.
  const [pending, setPending] = useState<Record<string, boolean>>({});

  const refresh = () => reexecute({ requestPolicy: 'network-only' });

  async function handleToggle(id: string, next: boolean) {
    setPending((p) => ({ ...p, [id]: next })); // the Switch flips immediately
    const res = await setEnabled({ id, enabled: next });
    setPending((p) => {
      const rest = { ...p };
      delete rest[id]; // release the override: the cache now reflects the server state
      return rest;
    });
    if (res.error) {
      notifications.show({ color: 'red', title: 'Failed', message: res.error.message });
    }
  }

  async function handleRun(id: string) {
    setBusyId(id);
    const res = await runNow({ id });
    setBusyId(null);
    if (res.error) {
      notifications.show({ color: 'red', title: 'Run failed', message: res.error.message });
    } else if (res.data) {
      const r = res.data.runFluxNow;
      notifications.show({
        color: r.status === 'ERROR' ? 'red' : 'green',
        title: `Run ${r.status}`,
        message: `${r.fetchedCount} fetched · ${r.eventsCreated} created · ${r.skippedCount} already seen`,
      });
      refresh();
    }
  }

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Flux</Title>
        <Group gap="sm">
          <TextInput
            placeholder="Search by name…"
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={260}
          />
          <Button component={Link} to="/flux/new" leftSection={<IconPlus size={16} />}>
            New flux
          </Button>
        </Group>
      </Group>
      <Async result={result}>
        {(d) => {
          const activeCount = d.fluxes.filter((f) => f.enabled).length;
          const fluxes = d.fluxes.filter(
            (f) =>
              (enabledFilter === 'all' || f.enabled === (enabledFilter === 'active')) &&
              f.name.toLowerCase().includes(search.trim().toLowerCase()),
          );
          return d.fluxes.length === 0 ? (
            <Text c="dimmed">No flux yet. Create one to start ingesting.</Text>
          ) : (
            <>
              <Group justify="space-between">
                <SegmentedControl
                  value={enabledFilter}
                  onChange={(v) => setEnabledFilter(v as EnabledFilter)}
                  data={[
                    { value: 'all', label: `All (${d.fluxes.length})` },
                    { value: 'active', label: `Active (${activeCount})` },
                    { value: 'inactive', label: `Inactive (${d.fluxes.length - activeCount})` },
                  ]}
                />
                <Text size="sm" c="dimmed">
                  {fluxes.length} flux(es) shown
                </Text>
              </Group>
              {fluxes.length === 0 ? (
                <Text c="dimmed">No flux matches these filters.</Text>
              ) : (
                <Table.ScrollContainer minWidth={800}>
                  <Table highlightOnHover verticalSpacing="sm">
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Name</Table.Th>
                        <Table.Th>Kind</Table.Th>
                        <Table.Th>Active</Table.Th>
                        <Table.Th>Status</Table.Th>
                        <Table.Th>Runs</Table.Th>
                        <Table.Th>Events</Table.Th>
                        <Table.Th>Last run</Table.Th>
                        <Table.Th />
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {fluxes.map((f) => (
                        <Table.Tr key={f.id}>
                          <Table.Td>
                            <Anchor component={Link} to={`/flux/${f.id}`}>
                              {f.name}
                            </Anchor>
                            {f.lastError && (
                              <Text size="xs" c="red" lineClamp={1}>
                                {f.lastError}
                              </Text>
                            )}
                          </Table.Td>
                          <Table.Td>
                            <Badge variant="light">{f.kind}</Badge>
                          </Table.Td>
                          <Table.Td>
                            <Switch
                              // Optimistic: reflects the click right away, the mutation follows in the background.
                              checked={pending[f.id] ?? f.enabled}
                              onChange={(e) => void handleToggle(f.id, e.currentTarget.checked)}
                            />
                          </Table.Td>
                          <Table.Td>
                            <Badge color={statusColor(f.status)} variant="light">
                              {f.status}
                            </Badge>
                          </Table.Td>
                          <Table.Td>{f.stats.totalRuns}</Table.Td>
                          <Table.Td>{f.stats.eventsProduced}</Table.Td>
                          <Table.Td>{fmtDate(f.lastRunAt)}</Table.Td>
                          <Table.Td>
                            <Button
                              size="xs"
                              variant="light"
                              leftSection={<IconPlayerPlay size={14} />}
                              loading={busyId === f.id}
                              onClick={() => void handleRun(f.id)}
                            >
                              Run
                            </Button>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              )}
            </>
          );
        }}
      </Async>
    </Stack>
  );
};
