import { Anchor, Badge, Card, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { fmtCost, fmtDate } from '../lib/format';

const DashboardQuery = graphql(`
  query Dashboard {
    pipelineHealth {
      activeFluxCount
      runsLast24h
      errorRateLast24h
      eventsCreatedLast24h
      eventsUpdatedLast24h
      recentErrors {
        id
        startedAt
        error
        flux {
          id
          name
        }
      }
    }
  }
`);

const LlmUsageQuery = graphql(`
  query DashboardLlmUsage {
    llmUsage {
      configured
      tracesLast24h
      costLast24h
      costIsPartial
    }
  }
`);

/** LLM cost / volume (Langfuse) — separate query: a Langfuse outage does not break the dashboard. */
const LlmUsageStats = () => {
  const [result] = useQuery({ query: LlmUsageQuery });
  const u = result.data?.llmUsage;
  if (!u?.configured) return null;
  return (
    <SimpleGrid cols={{ base: 2, md: 5 }}>
      <Anchor component={Link} to="/llm" underline="never">
        <Stat label="LLM calls (24 h)" value={u.tracesLast24h} />
      </Anchor>
      <Stat
        label={u.costIsPartial ? 'LLM cost (24 h, partial)' : 'LLM cost (24 h)'}
        value={fmtCost(u.costLast24h)}
      />
    </SimpleGrid>
  );
};

const Stat = ({ label, value }: { label: string; value: string | number }) => {
  return (
    <Card withBorder padding="md">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text fw={700} size="xl">
        {value}
      </Text>
    </Card>
  );
};

export const Dashboard = () => {
  const [result] = useQuery({ query: DashboardQuery });
  return (
    <Stack>
      <Title order={2}>Dashboard</Title>
      <Async result={result}>
        {(d) => {
          const h = d.pipelineHealth;
          return (
            <>
              <SimpleGrid cols={{ base: 2, md: 5 }}>
                <Stat label="Active fluxes" value={h.activeFluxCount} />
                <Stat label="Runs (24 h)" value={h.runsLast24h} />
                <Stat
                  label="Error rate (24 h)"
                  value={`${Math.round(h.errorRateLast24h * 100)}%`}
                />
                <Stat label="Events created (24 h)" value={h.eventsCreatedLast24h} />
                <Stat label="Events updated (24 h)" value={h.eventsUpdatedLast24h} />
              </SimpleGrid>
              <LlmUsageStats />

              <Card withBorder>
                <Title order={5} mb="sm">
                  Latest failed runs
                </Title>
                {h.recentErrors.length === 0 ? (
                  <Text c="dimmed" size="sm">
                    No failed run in the last 24 h.
                  </Text>
                ) : (
                  <Table highlightOnHover>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Flux</Table.Th>
                        <Table.Th>Date</Table.Th>
                        <Table.Th>Error</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {h.recentErrors.map((r) => (
                        <Table.Tr key={r.id}>
                          <Table.Td>
                            <Anchor component={Link} to={`/flux/${r.flux.id}`}>
                              {r.flux.name}
                            </Anchor>
                          </Table.Td>
                          <Table.Td>{fmtDate(r.startedAt)}</Table.Td>
                          <Table.Td>
                            <Badge color="red" variant="light">
                              {r.error ?? 'error'}
                            </Badge>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                )}
              </Card>
            </>
          );
        }}
      </Async>
    </Stack>
  );
};
