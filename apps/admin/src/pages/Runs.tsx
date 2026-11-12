import { useState } from 'react';
import { Anchor, Badge, Group, Pagination, Select, Stack, Table, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { fmtDate, statusColor } from '../lib/format';

const RunsQuery = graphql(`
  query Runs($page: PageInput, $filter: FluxRunFilter) {
    fluxRuns(page: $page, filter: $filter) {
      totalCount
      nodes {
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
        flux {
          id
          name
        }
      }
    }
  }
`);

const PAGE_SIZE = 25;
const STATUSES = ['SUCCESS', 'PARTIAL', 'ERROR'] as const;

export const Runs = () => {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string | null>(null);
  const [result] = useQuery({
    query: RunsQuery,
    variables: {
      page: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
      filter: status ? { status: status as (typeof STATUSES)[number] } : undefined,
    },
  });

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Runs</Title>
        <Select
          placeholder="All statuses"
          clearable
          data={STATUSES.map((s) => ({ value: s, label: s }))}
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          w={200}
        />
      </Group>
      <Async result={result}>
        {(d) => (
          <>
            <Text size="sm" c="dimmed">
              {d.fluxRuns.totalCount} run(s)
            </Text>
            <Table.ScrollContainer minWidth={820}>
              <Table highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Flux</Table.Th>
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
                  {d.fluxRuns.nodes.map((r) => (
                    <Table.Tr key={r.id}>
                      <Table.Td>
                        <Anchor component={Link} to={`/flux/${r.flux.id}`}>
                          {r.flux.name}
                        </Anchor>
                      </Table.Td>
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
            <Group justify="center">
              <Pagination
                total={Math.max(1, Math.ceil(d.fluxRuns.totalCount / PAGE_SIZE))}
                value={page}
                onChange={setPage}
              />
            </Group>
          </>
        )}
      </Async>
    </Stack>
  );
};
