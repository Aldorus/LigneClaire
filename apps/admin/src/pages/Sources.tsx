import { Anchor, Badge, Stack, Table, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useQuery } from 'urql';
import { Async } from '../components/Async';
import { graphql } from '../gql';

const SourcesQuery = graphql(`
  query Sources {
    sources {
      id
      name
      domain
      kind
      systemScore
      eventCount
    }
  }
`);

export const Sources = () => {
  const [result] = useQuery({ query: SourcesQuery });
  return (
    <Stack>
      <Title order={2}>Sources</Title>
      <Async result={result}>
        {(d) =>
          d.sources.length === 0 ? (
            <Text c="dimmed">No sources yet (they appear as ingestion runs).</Text>
          ) : (
            <Table.ScrollContainer minWidth={640}>
              <Table highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Name</Table.Th>
                    <Table.Th>Domain</Table.Th>
                    <Table.Th>Kind</Table.Th>
                    <Table.Th>System score</Table.Th>
                    <Table.Th>Covered events</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {d.sources.map((s) => (
                    <Table.Tr key={s.id}>
                      <Table.Td>
                        <Anchor component={Link} to={`/sources/${s.id}`}>
                          {s.name}
                        </Anchor>
                      </Table.Td>
                      <Table.Td>{s.domain}</Table.Td>
                      <Table.Td>
                        <Badge variant="light" color={s.kind === 'WIRE' ? 'teal' : 'gray'}>
                          {s.kind}
                        </Badge>
                      </Table.Td>
                      <Table.Td>{s.systemScore == null ? '—' : s.systemScore.toFixed(2)}</Table.Td>
                      <Table.Td>{s.eventCount}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )
        }
      </Async>
    </Stack>
  );
};
