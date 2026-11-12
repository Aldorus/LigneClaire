import {
  Accordion,
  Anchor,
  Badge,
  Card,
  Code,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconExternalLink } from '@tabler/icons-react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { agentLabel } from '../lib/agents';
import { fmtCost, fmtDate, fmtLatency } from '../lib/format';
import type { ReactNode } from 'react';

const LlmTraceQuery = graphql(`
  query LlmTrace($id: ID!) {
    llmTrace(id: $id) {
      trace {
        id
        agent
        name
        timestamp
        latency
        totalCost
        fluxId
        url
      }
      input
      output
      observations {
        id
        type
        name
        model
        startTime
        latency
        level
        statusMessage
        inputTokens
        outputTokens
        totalCost
        input
        output
      }
    }
  }
`);

const LEVEL_COLOR: Record<string, string> = { ERROR: 'red', WARNING: 'yellow', DEBUG: 'gray' };

/** Readable rendering of a payload (plain text or indented JSON). */
const Payload = ({ value }: { value: unknown }) => {
  if (value == null) return <Text c="dimmed">—</Text>;
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return (
    <Code block style={{ maxHeight: 360, overflow: 'auto', whiteSpace: 'pre-wrap' }}>
      {text}
    </Code>
  );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => {
  return (
    <Stack gap={2}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <div>{children}</div>
    </Stack>
  );
};

export const LlmTraceDetail = () => {
  const { id = '' } = useParams();
  const [result] = useQuery({ query: LlmTraceQuery, variables: { id } });

  return (
    <Stack>
      <Anchor component={Link} to="/llm" size="sm">
        ← Traces LLM
      </Anchor>
      <Async result={result}>
        {(d) => {
          if (!d.llmTrace) return <Text c="dimmed">Trace not found.</Text>;
          const { trace, observations } = d.llmTrace;
          const errors = observations.filter((o) => o.level === 'ERROR');
          return (
            <>
              <Group justify="space-between">
                <Title order={2}>{agentLabel(trace.agent ?? trace.name)}</Title>
                {trace.url && (
                  <Anchor href={trace.url} target="_blank" rel="noreferrer">
                    <Group gap={4}>
                      Open in Langfuse <IconExternalLink size={16} />
                    </Group>
                  </Anchor>
                )}
              </Group>
              <Card withBorder>
                <SimpleGrid cols={{ base: 2, md: 5 }}>
                  <Field label="Date">{fmtDate(trace.timestamp)}</Field>
                  <Field label="Latency">{fmtLatency(trace.latency)}</Field>
                  <Field label="Cost">{fmtCost(trace.totalCost)}</Field>
                  <Field label="Flux">
                    {trace.fluxId ? (
                      <Anchor component={Link} to={`/flux/${trace.fluxId}`}>
                        {trace.fluxId.slice(0, 8)}
                      </Anchor>
                    ) : (
                      '—'
                    )}
                  </Field>
                  <Field label="Status">
                    <Badge color={errors.length ? 'red' : 'green'} variant="light">
                      {errors.length ? `${errors.length} error(s)` : 'OK'}
                    </Badge>
                  </Field>
                </SimpleGrid>
              </Card>

              <Title order={4}>Steps ({observations.length})</Title>
              <Accordion variant="separated" multiple defaultValue={errors.map((o) => o.id)}>
                {observations.map((o) => (
                  <Accordion.Item key={o.id} value={o.id}>
                    <Accordion.Control>
                      <Group gap="xs" wrap="nowrap">
                        <Badge size="sm" variant="outline" color="gray" style={{ flexShrink: 0 }}>
                          {o.type}
                        </Badge>
                        <Text size="sm" fw={500} lineClamp={1}>
                          {o.name ?? '—'}
                        </Text>
                        {o.model && (
                          <Badge size="sm" variant="light" maw={220} style={{ flexShrink: 0 }}>
                            {o.model}
                          </Badge>
                        )}
                        {o.level !== 'DEFAULT' && (
                          <Badge
                            size="sm"
                            color={LEVEL_COLOR[o.level] ?? 'gray'}
                            style={{ flexShrink: 0 }}
                          >
                            {o.level}
                          </Badge>
                        )}
                        <Text size="xs" c="dimmed" ml="auto" style={{ flexShrink: 0 }}>
                          {fmtLatency(o.latency)}
                          {!!o.inputTokens && ` · ${o.inputTokens} → ${o.outputTokens ?? 0} tokens`}
                          {o.totalCost != null && ` · ${fmtCost(o.totalCost)}`}
                        </Text>
                      </Group>
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap="sm">
                        {o.statusMessage && (
                          <Text size="sm" c="red">
                            {o.statusMessage}
                          </Text>
                        )}
                        <Text size="xs" fw={600}>
                          Input
                        </Text>
                        <Payload value={o.input} />
                        <Text size="xs" fw={600}>
                          Output
                        </Text>
                        <Payload value={o.output} />
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            </>
          );
        }}
      </Async>
    </Stack>
  );
};
