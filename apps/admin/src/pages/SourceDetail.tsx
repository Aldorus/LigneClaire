import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Group,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useEffect, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { fmtDate } from '../lib/format';
import {
  AI_POLICY_OPTIONS,
  COVERAGE_TYPE_OPTIONS,
  factorExplanation,
  FACTOR_LABEL,
  readScoreFactors,
} from '../lib/reliability';

const SourceQuery = graphql(`
  query Source($id: ID!) {
    source(id: $id) {
      id
      name
      domain
      kind
      country
      defaultLang
      systemScore
      scoreFactors
      coverageType
      aiPolicy
      aiPolicyUrl
      eventCount
    }
  }
`);

const SetScoreMutation = graphql(`
  mutation SetSourceSystemScore($id: ID!, $score: Float!, $reason: String) {
    setSourceSystemScore(id: $id, score: $score, reason: $reason) {
      id
      systemScore
      scoreFactors
    }
  }
`);

const ClearOverrideMutation = graphql(`
  mutation ClearSourceScoreOverride($id: ID!) {
    clearSourceScoreOverride(id: $id) {
      id
      systemScore
      scoreFactors
    }
  }
`);

const UpdateProfileMutation = graphql(`
  mutation UpdateSourceProfile($id: ID!, $input: UpdateSourceProfileInput!) {
    updateSourceProfile(id: $id, input: $input) {
      id
      coverageType
      aiPolicy
      aiPolicyUrl
      systemScore
      scoreFactors
    }
  }
`);

type CoverageType = 'NEWS' | 'FEATURE';
type AiPolicy = 'UNDECLARED' | 'NONE' | 'ASSISTED' | 'GENERATED';

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <Text size="xs" c="dimmed">
      {label}
    </Text>
    <Text>{children}</Text>
  </div>
);

const CONFIDENCE_LABEL: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

function notifyResult(error: { message: string } | undefined, ok: string) {
  if (error) notifications.show({ color: 'red', title: 'Failed', message: error.message });
  else notifications.show({ color: 'green', title: ok, message: '' });
}

export const SourceDetail = () => {
  const { id = '' } = useParams();
  const [result, reexecute] = useQuery({ query: SourceQuery, variables: { id } });
  const [scoreState, setScore] = useMutation(SetScoreMutation);
  const [clearState, clearOverride] = useMutation(ClearOverrideMutation);
  const [profileState, updateProfile] = useMutation(UpdateProfileMutation);
  const refresh = () => reexecute({ requestPolicy: 'network-only' });

  const scoreForm = useForm<{ score: number | string; reason: string }>({
    initialValues: { score: 0.5, reason: '' },
    validate: { reason: (v) => (v.trim() ? null : 'Reason required (shown to the public).') },
  });
  const profileForm = useForm<{
    coverageType: CoverageType;
    aiPolicy: AiPolicy;
    aiPolicyUrl: string;
  }>({
    initialValues: { coverageType: 'NEWS', aiPolicy: 'UNDECLARED', aiPolicyUrl: '' },
  });

  const source = result.data?.source;
  // Prefills the editorial profile with the saved values.
  useEffect(() => {
    if (!source) return;
    profileForm.setValues({
      coverageType: source.coverageType,
      aiPolicy: source.aiPolicy,
      aiPolicyUrl: source.aiPolicyUrl ?? '',
    });
    profileForm.resetDirty();
  }, [source?.id, source?.coverageType, source?.aiPolicy, source?.aiPolicyUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submitScore(values: { score: number | string; reason: string }) {
    const res = await setScore({ id, score: Number(values.score), reason: values.reason.trim() });
    notifyResult(res.error, 'Score adjusted');
    if (!res.error) refresh();
  }

  async function submitProfile(values: {
    coverageType: CoverageType;
    aiPolicy: AiPolicy;
    aiPolicyUrl: string;
  }) {
    const res = await updateProfile({ id, input: values });
    notifyResult(res.error, 'Profile saved');
    if (!res.error) refresh();
  }

  async function removeOverride() {
    const res = await clearOverride({ id });
    notifyResult(res.error, 'Adjustment removed');
    if (!res.error) refresh();
  }

  return (
    <Stack maw={860}>
      <Anchor component={Link} to="/sources" size="sm">
        ← Sources
      </Anchor>
      <Async result={result}>
        {(d) => {
          if (!d.source) return <Text c="dimmed">Source not found.</Text>;
          const s = d.source;
          const stored = readScoreFactors(s.scoreFactors);
          return (
            <>
              <Group>
                <Title order={2}>{s.name}</Title>
                <Badge variant="light" color={s.kind === 'WIRE' ? 'teal' : 'gray'}>
                  {s.kind}
                </Badge>
              </Group>

              <Card withBorder>
                <SimpleGrid cols={{ base: 2, md: 3 }}>
                  <Field label="Domain">{s.domain}</Field>
                  <Field label="Country">{s.country ?? '—'}</Field>
                  <Field label="Default language">{s.defaultLang ?? '—'}</Field>
                  <Field label="Covered events">{s.eventCount}</Field>
                </SimpleGrid>
                {s.kind === 'WIRE' && (
                  <Alert color="teal" variant="light" mt="md">
                    WIRE source: always takes precedence on an event (PRIMARY role) — BR-001.
                  </Alert>
                )}
              </Card>

              {/* Newsroom score and its "why" (BR-011). */}
              <Card withBorder>
                <Group justify="space-between" mb="sm">
                  <Title order={5}>Reliability score</Title>
                  <Group gap="xs">
                    <Badge
                      size="lg"
                      variant="light"
                      color={s.systemScore == null ? 'gray' : 'blue'}
                    >
                      {s.systemScore == null
                        ? 'Insufficient data'
                        : `${Math.round(s.systemScore * 100)} %`}
                    </Badge>
                    {stored.confidence && (
                      <Text size="sm" c="dimmed">
                        {CONFIDENCE_LABEL[stored.confidence]} confidence
                      </Text>
                    )}
                  </Group>
                </Group>
                {stored.manualOverride && (
                  <Alert color="orange" variant="light" mb="sm" title="Manual adjustment active">
                    <Group justify="space-between" wrap="nowrap">
                      <Text size="sm">
                        Score forced to {Math.round(stored.manualOverride.score * 100)} % — public
                        reason: &ldquo;{stored.manualOverride.reason ?? '—'}&rdquo;
                      </Text>
                      <Button
                        size="xs"
                        variant="default"
                        loading={clearState.fetching}
                        onClick={() => void removeOverride()}
                      >
                        Remove
                      </Button>
                    </Group>
                  </Alert>
                )}
                {stored.factors.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    Not computed yet (runs after each ingestion run, or via{' '}
                    <code>score:sources</code>).
                  </Text>
                ) : (
                  <Table>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Factor</Table.Th>
                        <Table.Th>Value</Table.Th>
                        <Table.Th>Weight</Table.Th>
                        <Table.Th>Explanation</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {stored.factors.map((f) => (
                        <Table.Tr key={f.key} c={f.applicable ? undefined : 'dimmed'}>
                          <Table.Td>{FACTOR_LABEL[f.key] ?? f.key}</Table.Td>
                          <Table.Td>
                            {f.applicable && f.value != null
                              ? `${Math.round(f.value * 100)} %`
                              : '—'}
                          </Table.Td>
                          <Table.Td>{f.key === 'manualOverride' ? '—' : f.weight}</Table.Td>
                          <Table.Td>
                            <Text size="sm">{factorExplanation(f)}</Text>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                )}
                {stored.computedAt && (
                  <Text size="xs" c="dimmed" mt="xs">
                    Computed on {fmtDate(stored.computedAt)} over {stored.articles} article(s).
                  </Text>
                )}
              </Card>

              {/* Editorial profile: corroboration applicability + AI policy (BR-011/013). */}
              <Card withBorder>
                <Title order={5} mb="sm">
                  Editorial profile
                </Title>
                <form onSubmit={profileForm.onSubmit((v) => void submitProfile(v))}>
                  <Stack>
                    <Group grow align="flex-start">
                      <Select
                        label="Content type"
                        description="Corroboration only applies to news."
                        data={COVERAGE_TYPE_OPTIONS}
                        allowDeselect={false}
                        {...profileForm.getInputProps('coverageType')}
                      />
                      <Select
                        label="Declared AI policy"
                        description="Per the policy published by the newsroom (BR-013)."
                        data={AI_POLICY_OPTIONS}
                        allowDeselect={false}
                        {...profileForm.getInputProps('aiPolicy')}
                      />
                    </Group>
                    <TextInput
                      label="Link to the AI policy"
                      placeholder="https://…"
                      description="Shown to the public with the AI indicator."
                      {...profileForm.getInputProps('aiPolicyUrl')}
                    />
                    <Group justify="flex-end">
                      <Button
                        type="submit"
                        loading={profileState.fetching}
                        disabled={!profileForm.isDirty()}
                      >
                        Save
                      </Button>
                    </Group>
                  </Stack>
                </form>
              </Card>

              <Card withBorder>
                <Title order={5} mb="xs">
                  Manual score adjustment
                </Title>
                <Text size="sm" c="dimmed" mb="sm">
                  Replaces the computed score. The reason is shown publicly in the &ldquo;why this
                  score&rdquo;.
                </Text>
                <form onSubmit={scoreForm.onSubmit((v) => void submitScore(v))}>
                  <Group align="flex-start">
                    <NumberInput
                      label="Score (0 – 1)"
                      min={0}
                      max={1}
                      step={0.05}
                      decimalScale={2}
                      w={140}
                      {...scoreForm.getInputProps('score')}
                    />
                    <TextInput
                      label="Public reason"
                      placeholder="Why this adjustment?"
                      style={{ flex: 1 }}
                      {...scoreForm.getInputProps('reason')}
                    />
                    <Button type="submit" mt={25} loading={scoreState.fetching}>
                      Apply
                    </Button>
                  </Group>
                </form>
              </Card>
            </>
          );
        }}
      </Async>
    </Stack>
  );
};
