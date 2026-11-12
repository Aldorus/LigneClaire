import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Code,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { IconAlertTriangle, IconPlayerPlay, IconSparkles, IconTrash } from '@tabler/icons-react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { useAuth } from '../lib/auth';
import { fmtDate, statusColor } from '../lib/format';
import React, { type ReactNode } from 'react';

const FluxQuery = graphql(`
  query Flux($id: ID!) {
    flux(id: $id) {
      id
      name
      kind
      schedule
      enabled
      status
      lastRunAt
      lastSuccessAt
      nextRunAt
      lastError
      config
      source {
        id
        name
      }
      recentRuns(limit: 20) {
        id
        startedAt
        finishedAt
        status
        fetchedCount
        eventsCreated
        eventsUpdated
        skippedCount
        trigger
        error
      }
    }
  }
`);

const SetEnabledFromDetail = graphql(`
  mutation SetFluxEnabledFromDetail($id: ID!, $enabled: Boolean!) {
    setFluxEnabled(id: $id, enabled: $enabled) {
      id
      enabled
      status
    }
  }
`);

const RunNowFromDetail = graphql(`
  mutation RunFluxNowFromDetail($id: ID!) {
    runFluxNow(id: $id) {
      id
      status
      fetchedCount
      eventsCreated
      skippedCount
    }
  }
`);

const ResetIngestionMutation = graphql(`
  mutation ResetFluxIngestion($id: ID!) {
    resetFluxIngestion(id: $id) {
      deletedEvents
      deletedCoverages
      deletedRuns
      flux {
        id
        status
      }
    }
  }
`);

const Field = ({ label, children }: { label: string; children: ReactNode }) => {
  return (
    <div>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text>{children}</Text>
    </div>
  );
};

export const FluxDetail = () => {
  const { id = '' } = useParams();
  const { viewer } = useAuth();
  const [result, reexecute] = useQuery({ query: FluxQuery, variables: { id } });
  const [, setEnabled] = useMutation(SetEnabledFromDetail);
  const [runState, runNow] = useMutation(RunNowFromDetail);
  const [resetState, resetIngestion] = useMutation(ResetIngestionMutation);
  const [confirmOpen, confirm] = useDisclosure(false);

  const isAdmin = viewer?.role === 'ADMIN';
  const refresh = () => reexecute({ requestPolicy: 'network-only' });

  async function handleReset() {
    const res = await resetIngestion({ id });
    confirm.close();
    if (res.error) {
      notifications.show({ color: 'red', title: 'Reset failed', message: res.error.message });
    } else if (res.data) {
      const r = res.data.resetFluxIngestion;
      notifications.show({
        color: 'green',
        title: 'Ingestion reset',
        message: `${r.deletedEvents} event(s), ${r.deletedCoverages} coverage(s), ${r.deletedRuns} run(s) deleted`,
      });
      refresh();
    }
  }

  async function handleRun() {
    const res = await runNow({ id });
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
      <Anchor component={Link} to="/flux" size="sm">
        ← Flux
      </Anchor>
      <Async result={result}>
        {(d) =>
          !d.flux ? (
            <Text c="dimmed">Flux not found.</Text>
          ) : (
            <>
              <Group justify="space-between">
                <Title order={2}>{d.flux.name}</Title>
                <Group>
                  <Switch
                    label="Active"
                    checked={d.flux.enabled}
                    onChange={(e) =>
                      void setEnabled({ id, enabled: e.currentTarget.checked }).then(refresh)
                    }
                  />
                  <Button
                    variant="default"
                    leftSection={<IconSparkles size={16} />}
                    component={Link}
                    to={`/llm?flux=${id}`}
                  >
                    LLM traces
                  </Button>
                  <Button
                    leftSection={<IconPlayerPlay size={16} />}
                    loading={runState.fetching}
                    onClick={() => void handleRun()}
                  >
                    Run now
                  </Button>
                </Group>
              </Group>

              <Card withBorder>
                <SimpleGrid cols={{ base: 2, md: 4 }}>
                  <Field label="Kind">
                    <Badge variant="light">{d.flux.kind}</Badge>
                  </Field>
                  <Field label="Status">
                    <Badge color={statusColor(d.flux.status)} variant="light">
                      {d.flux.status}
                    </Badge>
                  </Field>
                  <Field label="Schedule (cron)">
                    <Code>{d.flux.schedule}</Code>
                  </Field>
                  <Field label="Source">
                    {d.flux.source ? (
                      <Anchor component={Link} to={`/sources/${d.flux.source.id}`}>
                        {d.flux.source.name}
                      </Anchor>
                    ) : (
                      '— (aggregator)'
                    )}
                  </Field>
                  <Field label="Last run">{fmtDate(d.flux.lastRunAt)}</Field>
                  <Field label="Last success">{fmtDate(d.flux.lastSuccessAt)}</Field>
                  <Field label="Next run">{fmtDate(d.flux.nextRunAt)}</Field>
                  <Field label="Last error">
                    {d.flux.lastError ? (
                      <Text c="red" size="sm">
                        {d.flux.lastError}
                      </Text>
                    ) : (
                      '—'
                    )}
                  </Field>
                </SimpleGrid>
                <Text size="xs" c="dimmed" mt="md">
                  Config
                </Text>
                <Code block>{JSON.stringify(d.flux.config, null, 2)}</Code>
              </Card>

              <Card withBorder>
                <Title order={5} mb="sm">
                  Recent runs
                </Title>
                <Table.ScrollContainer minWidth={720}>
                  <Table>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Start</Table.Th>
                        <Table.Th>Status</Table.Th>
                        <Table.Th>Fetched</Table.Th>
                        <Table.Th>Created</Table.Th>
                        <Table.Th>Updated</Table.Th>
                        <Table.Th>Already seen</Table.Th>
                        <Table.Th>Trigger</Table.Th>
                        <Table.Th>Error</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {d.flux.recentRuns.map((r) => (
                        <Table.Tr key={r.id}>
                          <Table.Td>{fmtDate(r.startedAt)}</Table.Td>
                          <Table.Td>
                            <Badge color={statusColor(r.status)} variant="light">
                              {r.status}
                            </Badge>
                          </Table.Td>
                          <Table.Td>{r.fetchedCount}</Table.Td>
                          <Table.Td>{r.eventsCreated}</Table.Td>
                          <Table.Td>{r.eventsUpdated}</Table.Td>
                          <Table.Td>{r.skippedCount}</Table.Td>
                          <Table.Td>
                            <Badge variant="outline" color="gray">
                              {r.trigger}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            {r.error ? (
                              <Text size="xs" c="red" lineClamp={1}>
                                {r.error}
                              </Text>
                            ) : (
                              '—'
                            )}
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Card>

              {isAdmin && (
                <Card withBorder style={{ borderColor: 'var(--mantine-color-red-4)' }}>
                  <Group justify="space-between" wrap="nowrap">
                    <div>
                      <Title order={5} c="red">
                        Danger zone
                      </Title>
                      <Text size="sm" c="dimmed">
                        Resets this flux&apos;s ingestion: deletes its events, coverages and runs,
                        and resets its state. Sources are kept. Irreversible.
                      </Text>
                    </div>
                    <Button
                      color="red"
                      variant="light"
                      leftSection={<IconTrash size={16} />}
                      onClick={confirm.open}
                    >
                      Reset ingestion
                    </Button>
                  </Group>
                </Card>
              )}

              <Modal opened={confirmOpen} onClose={confirm.close} title="Confirm the reset">
                <Stack>
                  <Alert color="red" icon={<IconAlertTriangle size={16} />}>
                    This action permanently deletes the events, coverages and runs produced by
                    &ldquo;{d.flux.name}&rdquo;. Please confirm.
                  </Alert>
                  <Group justify="flex-end">
                    <Button variant="default" onClick={confirm.close}>
                      Cancel
                    </Button>
                    <Button
                      color="red"
                      loading={resetState.fetching}
                      onClick={() => void handleReset()}
                    >
                      Reset
                    </Button>
                  </Group>
                </Stack>
              </Modal>
            </>
          )
        }
      </Async>
    </Stack>
  );
};
