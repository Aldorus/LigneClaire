import {
  Anchor,
  Button,
  Card,
  Group,
  JsonInput,
  Select,
  Stack,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { FLUX_KINDS } from '@ligne-claire/domain';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from 'urql';
import { graphql } from '../gql';

const CreateFluxMutation = graphql(`
  mutation CreateFlux($input: CreateFluxInput!) {
    createFlux(input: $input) {
      id
      name
    }
  }
`);

interface FormValues {
  name: string;
  kind: string;
  schedule: string;
  url: string;
  lang: string;
  rawConfig: string;
}

export const FluxNew = () => {
  const navigate = useNavigate();
  const [state, createFlux] = useMutation(CreateFluxMutation);
  const form = useForm<FormValues>({
    initialValues: {
      name: '',
      kind: 'RSS',
      schedule: '*/15 * * * *',
      url: '',
      lang: 'fr',
      rawConfig: '{}',
    },
    validate: {
      name: (v) => (v.trim() ? null : 'Name required'),
      schedule: (v) => (v.trim() ? null : 'Schedule required'),
      url: (v, values) =>
        values.kind === 'RSS' && !v.trim() ? 'URL required for an RSS flux' : null,
    },
  });

  const isRss = form.values.kind === 'RSS';

  async function handleSubmit(values: FormValues) {
    let config: unknown;
    if (isRss) {
      config = {
        url: values.url.trim(),
        ...(values.lang.trim() ? { lang: values.lang.trim() } : {}),
      };
    } else {
      try {
        config = JSON.parse(values.rawConfig || '{}');
      } catch {
        form.setFieldError('rawConfig', 'Invalid JSON');
        return;
      }
    }

    const res = await createFlux({
      input: {
        name: values.name.trim(),
        kind: values.kind as (typeof FLUX_KINDS)[number],
        schedule: values.schedule.trim(),
        config,
      },
    });

    if (res.error) {
      notifications.show({
        color: 'red',
        title: 'Creation failed',
        message: res.error.message,
      });
    } else if (res.data) {
      notifications.show({
        color: 'green',
        title: 'Flux created',
        message: res.data.createFlux.name,
      });
      navigate(`/flux/${res.data.createFlux.id}`);
    }
  }

  return (
    <Stack maw={640}>
      <Anchor component={Link} to="/flux" size="sm">
        ← Flux
      </Anchor>
      <Title order={2}>New flux</Title>
      <Card withBorder>
        <form onSubmit={form.onSubmit((v) => void handleSubmit(v))}>
          <Stack>
            <TextInput label="Name" withAsterisk {...form.getInputProps('name')} />
            <Select
              label="Kind"
              withAsterisk
              data={FLUX_KINDS.map((k) => ({ value: k, label: k }))}
              allowDeselect={false}
              {...form.getInputProps('kind')}
            />
            <TextInput
              label="Schedule (cron)"
              description="E.g. */15 * * * * (every 15 min)"
              withAsterisk
              {...form.getInputProps('schedule')}
            />
            {isRss ? (
              <>
                <TextInput
                  label="RSS feed URL"
                  placeholder="https://…/rss"
                  withAsterisk
                  {...form.getInputProps('url')}
                />
                <TextInput
                  label="Default language"
                  placeholder="fr"
                  {...form.getInputProps('lang')}
                />
              </>
            ) : (
              <JsonInput
                label="Config (JSON)"
                autosize
                minRows={4}
                formatOnBlur
                {...form.getInputProps('rawConfig')}
              />
            )}
            <Group justify="flex-end">
              <Button type="submit" loading={state.fetching}>
                Create
              </Button>
            </Group>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
};
