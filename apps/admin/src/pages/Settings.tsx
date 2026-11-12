import {
  Alert,
  Button,
  Card,
  Group,
  NumberInput,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useEffect } from 'react';
import { useMutation, useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { useAuth } from '../lib/auth';

const ConfigQuery = graphql(`
  query ReliabilityConfig {
    reliabilityConfig
  }
`);

const UpdateConfigMutation = graphql(`
  mutation UpdateReliabilityConfig($config: JSON!) {
    updateReliabilityConfig(config: $config)
  }
`);

/** Mirror of `reliabilityConfigSchema` (`@ligne-claire/domain`), validated server-side. */
interface Config {
  minArticles: number;
  minPeers: number;
  confidence: { medium: number; high: number };
  sourceWeights: { corroboration: number; primacy: number; articleQuality: number };
  articleWeights: { signals: number; corroboration: number; source: number };
  signalWeights: { sensationalism: number; attribution: number; factuality: number };
  corroborationScale: [number, number, number];
}

const EMPTY: Config = {
  minArticles: 15,
  minPeers: 3,
  confidence: { medium: 50, high: 150 },
  sourceWeights: { corroboration: 1, primacy: 1, articleQuality: 1 },
  articleWeights: { signals: 1, corroboration: 1, source: 1 },
  signalWeights: { sensationalism: 1, attribution: 1, factuality: 1 },
  corroborationScale: [0.4, 0.7, 1],
};

const WEIGHT = { min: 0, max: 10, step: 0.5, decimalScale: 1 } as const;
const RATIO = { min: 0, max: 1, step: 0.05, decimalScale: 2 } as const;

/** Reliability computation settings (BR-011/012) — editing restricted to ADMIN (enforced by the API). */
export const Settings = () => {
  const { viewer } = useAuth();
  const canEdit = viewer == null || viewer.role === 'ADMIN'; // without configured auth: dev bypass
  const [result, reexecute] = useQuery({ query: ConfigQuery });
  const [state, save] = useMutation(UpdateConfigMutation);
  const form = useForm<Config>({ initialValues: EMPTY });

  useEffect(() => {
    if (result.data?.reliabilityConfig) {
      form.setValues(result.data.reliabilityConfig as Config);
      form.resetDirty();
    }
  }, [result.data]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(values: Config) {
    const res = await save({ config: values });
    if (res.error) {
      notifications.show({ color: 'red', title: 'Failed', message: res.error.message });
      return;
    }
    notifications.show({
      color: 'green',
      title: 'Settings saved',
      message: 'Scores recomputed.',
    });
    reexecute({ requestPolicy: 'network-only' });
  }

  const num = (path: string, props: object) => (
    <NumberInput disabled={!canEdit} {...props} {...form.getInputProps(path)} />
  );

  return (
    <Stack maw={860}>
      <Title order={2}>Reliability settings</Title>
      <Text size="sm" c="dimmed">
        Weights and thresholds of the score computation (BR-011 newsroom, BR-012 article). A weight
        of 0 removes the factor. Newsroom scores are recomputed on save; article scores follow
        immediately.
      </Text>
      {!canEdit && (
        <Alert color="gray" variant="light">
          Read only: only an ADMIN can change these settings.
        </Alert>
      )}
      <Async result={result}>
        {() => (
          <form onSubmit={form.onSubmit((v) => void submit(v))}>
            <Stack>
              <Card withBorder>
                <Title order={5} mb="sm">
                  Thresholds
                </Title>
                <SimpleGrid cols={{ base: 2, md: 4 }}>
                  {num('minArticles', {
                    label: 'Minimum articles',
                    description: 'per newsroom factor',
                    min: 1,
                  })}
                  {num('minPeers', {
                    label: 'Comparable newsrooms',
                    description: 'same section and language',
                    min: 1,
                  })}
                  {num('confidence.medium', { label: 'Medium confidence from', min: 1 })}
                  {num('confidence.high', { label: 'High confidence from', min: 1 })}
                </SimpleGrid>
              </Card>

              <Card withBorder>
                <Title order={5} mb="sm">
                  Newsroom score — weights
                </Title>
                <SimpleGrid cols={3}>
                  {num('sourceWeights.corroboration', { label: 'Corroboration', ...WEIGHT })}
                  {num('sourceWeights.primacy', { label: 'Primacy', ...WEIGHT })}
                  {num('sourceWeights.articleQuality', {
                    label: 'Article quality',
                    ...WEIGHT,
                  })}
                </SimpleGrid>
              </Card>

              <Card withBorder>
                <Title order={5} mb="sm">
                  Article score — weights
                </Title>
                <SimpleGrid cols={3}>
                  {num('articleWeights.signals', { label: 'Article signals', ...WEIGHT })}
                  {num('articleWeights.corroboration', { label: 'Corroboration', ...WEIGHT })}
                  {num('articleWeights.source', { label: 'Newsroom score', ...WEIGHT })}
                </SimpleGrid>
                <Text size="sm" fw={600} mt="md" mb="xs">
                  Article quality — signal weights
                </Text>
                <SimpleGrid cols={3}>
                  {num('signalWeights.sensationalism', {
                    label: 'Non-sensationalist headline',
                    ...WEIGHT,
                  })}
                  {num('signalWeights.attribution', { label: 'Sourced facts', ...WEIGHT })}
                  {num('signalWeights.factuality', { label: 'Factual share', ...WEIGHT })}
                </SimpleGrid>
                <Text size="sm" fw={600} mt="md" mb="xs">
                  Corroboration value by number of newsrooms
                </Text>
                <SimpleGrid cols={3}>
                  {num('corroborationScale.0', { label: '1 newsroom', ...RATIO })}
                  {num('corroborationScale.1', { label: '2 newsrooms', ...RATIO })}
                  {num('corroborationScale.2', { label: '3 or more', ...RATIO })}
                </SimpleGrid>
              </Card>

              {canEdit && (
                <Group justify="flex-end">
                  <Button variant="default" onClick={() => form.setValues(EMPTY)}>
                    Default values
                  </Button>
                  <Button type="submit" loading={state.fetching} disabled={!form.isDirty()}>
                    Save and recompute
                  </Button>
                </Group>
              )}
            </Stack>
          </form>
        )}
      </Async>
    </Stack>
  );
};
