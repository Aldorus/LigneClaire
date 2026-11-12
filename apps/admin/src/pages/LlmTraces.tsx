import { useState } from 'react';
import {
  Alert,
  Anchor,
  Badge,
  Group,
  Pagination,
  Select,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { IconExternalLink } from '@tabler/icons-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { AGENTS, agentLabel } from '../lib/agents';
import { fmtCost, fmtDate, fmtLatency } from '../lib/format';

const LlmTracesQuery = graphql(`
  query LlmTraces($page: PageInput, $filter: LlmTraceFilter) {
    llmTraces(page: $page, filter: $filter) {
      configured
      totalCount
      nodes {
        id
        agent
        name
        timestamp
        latency
        totalCost
        fluxId
        url
      }
    }
    fluxes {
      id
      name
    }
  }
`);

const PAGE_SIZE = 25;

/** LLM traces (Langfuse) of the pipeline agents — filterable by agent and by flux. */
export const LlmTraces = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const agent = params.get('agent');
  const fluxId = params.get('flux');
  const [page, setPage] = useState(1);
  const [result] = useQuery({
    query: LlmTracesQuery,
    variables: {
      page: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
      filter: agent || fluxId ? { agent, fluxId } : undefined,
    },
  });

  const setFilter = (key: 'agent' | 'flux', value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setPage(1);
  };

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>LLM traces</Title>
        <Group>
          <Select
            placeholder="All agents"
            clearable
            data={AGENTS.map((a) => ({ value: a.value, label: a.label }))}
            value={agent}
            onChange={(v) => setFilter('agent', v)}
            w={220}
          />
          <Select
            placeholder="All fluxes"
            clearable
            searchable
            data={(result.data?.fluxes ?? []).map((f) => ({ value: f.id, label: f.name }))}
            value={fluxId}
            onChange={(v) => setFilter('flux', v)}
            w={260}
          />
        </Group>
      </Group>
      <Async result={result}>
        {(d) => {
          if (!d.llmTraces.configured) {
            return (
              <Alert color="gray" title="Langfuse not configured">
                Set <code>LANGFUSE_PUBLIC_KEY</code> and <code>LANGFUSE_SECRET_KEY</code> (and{' '}
                <code>LANGFUSE_BASE_URL</code> if needed) on the aggregator to trace the LLM calls.
              </Alert>
            );
          }
          const fluxName = new Map(d.fluxes.map((f) => [f.id, f.name]));
          return (
            <>
              <Text size="sm" c="dimmed">
                {d.llmTraces.totalCount} trace(s)
              </Text>
              <Table.ScrollContainer minWidth={820}>
                <Table highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Date</Table.Th>
                      <Table.Th>Agent</Table.Th>
                      <Table.Th>Flux</Table.Th>
                      <Table.Th>Latency</Table.Th>
                      <Table.Th>Cost</Table.Th>
                      <Table.Th>Langfuse</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {d.llmTraces.nodes.map((tr) => (
                      <Table.Tr
                        key={tr.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/llm/${tr.id}`)}
                      >
                        <Table.Td>{fmtDate(tr.timestamp)}</Table.Td>
                        <Table.Td>
                          <Badge variant="light">{agentLabel(tr.agent ?? tr.name)}</Badge>
                        </Table.Td>
                        <Table.Td onClick={(e) => e.stopPropagation()}>
                          {tr.fluxId ? (
                            <Anchor component={Link} to={`/flux/${tr.fluxId}`} size="sm">
                              {fluxName.get(tr.fluxId) ?? tr.fluxId.slice(0, 8)}
                            </Anchor>
                          ) : (
                            '—'
                          )}
                        </Table.Td>
                        <Table.Td>{fmtLatency(tr.latency)}</Table.Td>
                        <Table.Td>{fmtCost(tr.totalCost)}</Table.Td>
                        <Table.Td onClick={(e) => e.stopPropagation()}>
                          {tr.url && (
                            <Anchor href={tr.url} target="_blank" rel="noreferrer">
                              <IconExternalLink size={16} />
                            </Anchor>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              <Group justify="center">
                <Pagination
                  total={Math.max(1, Math.ceil(d.llmTraces.totalCount / PAGE_SIZE))}
                  value={page}
                  onChange={setPage}
                />
              </Group>
            </>
          );
        }}
      </Async>
    </Stack>
  );
};
