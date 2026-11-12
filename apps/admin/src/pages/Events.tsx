import { useState } from 'react';
import {
  Anchor,
  Badge,
  Group,
  Pagination,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconSearch } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { fmtDate } from '../lib/format';

const EventsQuery = graphql(`
  query Events($page: PageInput, $filter: EventFilter) {
    events(page: $page, filter: $filter) {
      totalCount
      nodes {
        id
        title
        dominantMediaType
        lang
        firstPublishedAt
        coverageCount
        tags
      }
    }
  }
`);

const PAGE_SIZE = 20;

export const Events = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debounced] = useDebouncedValue(search, 300);
  const [result] = useQuery({
    query: EventsQuery,
    variables: {
      page: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE },
      filter: debounced ? { search: debounced } : undefined,
    },
  });

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>Events</Title>
        <TextInput
          placeholder="Search a title…"
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(e) => {
            setSearch(e.currentTarget.value);
            setPage(1);
          }}
          w={280}
        />
      </Group>
      <Async result={result}>
        {(d) => (
          <>
            <Text size="sm" c="dimmed">
              {d.events.totalCount} event(s)
            </Text>
            <Table.ScrollContainer minWidth={700}>
              <Table highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Title</Table.Th>
                    <Table.Th>Type</Table.Th>
                    <Table.Th>Language</Table.Th>
                    <Table.Th>Coverages</Table.Th>
                    <Table.Th>First published</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {d.events.nodes.map((e) => (
                    <Table.Tr key={e.id}>
                      <Table.Td maw={480}>
                        <Anchor component={Link} to={`/events/${e.id}`} lineClamp={1}>
                          {e.title}
                        </Anchor>
                      </Table.Td>
                      <Table.Td>
                        <Badge variant="light">{e.dominantMediaType}</Badge>
                      </Table.Td>
                      <Table.Td>{e.lang}</Table.Td>
                      <Table.Td>{e.coverageCount}</Table.Td>
                      <Table.Td>{fmtDate(e.firstPublishedAt)}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
            <Group justify="center">
              <Pagination
                total={Math.max(1, Math.ceil(d.events.totalCount / PAGE_SIZE))}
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
