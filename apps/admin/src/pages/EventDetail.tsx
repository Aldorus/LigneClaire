import { Anchor, Badge, Card, Group, Stack, Table, Text, Title } from '@mantine/core';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';
import { fmtDate, roleColor } from '../lib/format';

const EventQuery = graphql(`
  query Event($id: ID!) {
    event(id: $id) {
      id
      title
      summary
      dominantMediaType
      lang
      firstPublishedAt
      tags
      coverages {
        id
        role
        url
        title
        publishedAt
        source {
          id
          name
          kind
        }
      }
    }
  }
`);

export const EventDetail = () => {
  const { id = '' } = useParams();
  const [result] = useQuery({ query: EventQuery, variables: { id } });

  return (
    <Stack>
      <Anchor component={Link} to="/events" size="sm">
        ← Events
      </Anchor>
      <Async result={result}>
        {(d) =>
          !d.event ? (
            <Text c="dimmed">Event not found.</Text>
          ) : (
            <>
              <Title order={2}>{d.event.title}</Title>
              <Group gap="xs">
                <Badge variant="light">{d.event.dominantMediaType}</Badge>
                <Badge variant="light" color="gray">
                  {d.event.lang}
                </Badge>
                <Text size="sm" c="dimmed">
                  {fmtDate(d.event.firstPublishedAt)}
                </Text>
              </Group>
              {d.event.summary && <Text>{d.event.summary}</Text>}
              {d.event.tags.length > 0 && (
                <Group gap={6}>
                  {d.event.tags.map((tag) => (
                    <Badge key={tag} variant="dot">
                      {tag}
                    </Badge>
                  ))}
                </Group>
              )}

              <Card withBorder>
                <Title order={5} mb="sm">
                  Couvertures ({d.event.coverages.length})
                </Title>
                <Table.ScrollContainer minWidth={640}>
                  <Table>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>Source</Table.Th>
                        <Table.Th>Role</Table.Th>
                        <Table.Th>Published title</Table.Th>
                        <Table.Th>Date</Table.Th>
                        <Table.Th>Link</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {d.event.coverages.map((c) => (
                        <Table.Tr key={c.id}>
                          <Table.Td>
                            <Anchor component={Link} to={`/sources/${c.source.id}`}>
                              {c.source.name}
                            </Anchor>{' '}
                            <Badge size="xs" variant="outline" color="gray">
                              {c.source.kind}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            <Badge color={roleColor(c.role)} variant="light">
                              {c.role}
                            </Badge>
                          </Table.Td>
                          <Table.Td maw={360}>
                            <Text lineClamp={1}>{c.title}</Text>
                          </Table.Td>
                          <Table.Td>{fmtDate(c.publishedAt)}</Table.Td>
                          <Table.Td>
                            <Anchor href={c.url} target="_blank" rel="noreferrer">
                              open
                            </Anchor>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Card>
            </>
          )
        }
      </Async>
    </Stack>
  );
};
