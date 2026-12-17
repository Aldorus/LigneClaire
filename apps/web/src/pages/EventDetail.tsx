import {
  Alert,
  Anchor,
  AspectRatio,
  Badge,
  Box,
  Button,
  Card,
  CloseButton,
  Container,
  Group,
  List,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconMapPin } from '@tabler/icons-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from 'urql';
import { semanticColors } from '@ligne-claire/ui';
import { AiIndicators } from '../components/AiIndicators';
import { LoadingBar } from '../components/Loading';
import { ReliabilityBadge } from '../components/ReliabilityBadge';
import { graphql } from '../gql';
import { openConsentBanner, useConsent } from '../lib/consent';
import { fmtDate, youtubeId } from '../lib/format';

const EventQuery = graphql(`
  query PublicEvent($id: ID!) {
    mediaItem(id: $id) {
      id
      type
      title
      summary
      publishedAt
      lang
      tags
      keyFacts
      places {
        name
        lat
        lng
      }
      coverageCount
      coverages {
        id
        sourceName
        sourceKind
        role
        mediaType
        url
        title
        publishedAt
        reliability {
          displayScore
          confidence
          evaluatedOn
          factors {
            key
            applicable
            value
            weight
            reason
            detail
          }
        }
        sourceReliability {
          displayScore
          confidence
          evaluatedOn
          factors {
            key
            applicable
            value
            weight
            reason
            detail
          }
        }
        ai {
          sourcePolicy
          sourcePolicyUrl
          articleDisclosed
        }
      }
    }
  }
`);

const roleColor: Record<string, string> = { PRIMARY: 'teal', REPOST: 'gray', MENTION: 'grape' };

/**
 * Event page. `onClose` (provided by the drawer) closes with an animation; without it,
 * going back navigates to the map.
 */
export const EventDetail = ({ onClose }: { onClose?: () => void }) => {
  const { t } = useTranslation();
  const consented = useConsent('thirdparty');
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const [result] = useQuery({ query: EventQuery, variables: { id } });

  /** Back to the map with this place selected (highlight + fly + list). */
  const viewOnMap = (place?: { name: string; lat: number; lng: number }) => {
    if (!place) return navigate('/');
    const p = new URLSearchParams({
      place: place.name,
      lat: String(place.lat),
      lng: String(place.lng),
    });
    navigate(`/?${p.toString()}`);
  };

  const back = () => (onClose ? onClose() : navigate('/'));
  const item = result.data?.mediaItem;

  // Sticky header: loading bar on the top edge, back, map access, close.
  const header = (
    <Box
      pos="sticky"
      top={0}
      style={{
        zIndex: 5,
        background: semanticColors.paper,
        borderBottom: `1px solid ${semanticColors.border}`,
      }}
    >
      <Box pos="absolute" top={0} left={0} right={0}>
        <LoadingBar visible={result.fetching} />
      </Box>
      <Group justify="space-between" wrap="nowrap" px="xl" py="sm">
        <Anchor component="button" type="button" size="sm" onClick={back}>
          {t('event.backToMap')}
        </Anchor>
        <Group gap="xs" wrap="nowrap">
          {item?.places[0] && (
            <Button
              variant="light"
              size="xs"
              leftSection={<IconMapPin size={15} />}
              onClick={() => viewOnMap(item.places[0])}
            >
              {t('event.viewOnMap')}
            </Button>
          )}
          {onClose && <CloseButton onClick={onClose} aria-label={t('common.close')} />}
        </Group>
      </Group>
    </Box>
  );

  const body = (() => {
    if (result.error && !result.data) {
      return (
        <Alert color="red" title={t('common.error')}>
          {result.error.message}
        </Alert>
      );
    }
    if (!result.data) return null;
    const medioItem = result.data.mediaItem;
    if (!medioItem) return <Text c="dimmed">{t('event.notFound')}</Text>;
    const ytCoverage = medioItem.coverages.find((coverage) => youtubeId(coverage.url));
    const ytId = ytCoverage ? youtubeId(ytCoverage.url) : null;
    const primaryUrl =
      medioItem.coverages.find((coverage) => coverage.role === 'PRIMARY')?.url ??
      medioItem.coverages[0]?.url;

    return (
      <>
        <Title order={1}>{medioItem.title}</Title>
        <Group gap="xs">
          <Badge variant="light">{t(`media.${medioItem.type}`)}</Badge>
          <Badge variant="light" color="gray">
            {medioItem.lang}
          </Badge>
          <Text size="sm" c="dimmed">
            {fmtDate(medioItem.publishedAt)}
          </Text>
        </Group>

        {ytId && !consented && (
          <Card withBorder maw={720}>
            <Stack gap="xs" align="flex-start">
              <Text size="sm">{t('consent.youtube')}</Text>
              <Button variant="default" size="xs" onClick={openConsentBanner}>
                {t('consent.youtubeAccept')}
              </Button>
            </Stack>
          </Card>
        )}
        {ytId && consented && (
          <AspectRatio ratio={16 / 9} maw={720}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${ytId}`}
              title={medioItem.title}
              style={{ border: 0, borderRadius: 8 }}
              allowFullScreen
            />
          </AspectRatio>
        )}

        {medioItem.summary && <Text>{medioItem.summary}</Text>}

        {medioItem.keyFacts.length > 0 && (
          <Card withBorder>
            <Title order={5} mb="xs">
              {t('event.keyFacts')}
            </Title>
            <List spacing={4} size="sm">
              {medioItem.keyFacts.map((fact, i) => (
                <List.Item key={i}>{fact}</List.Item>
              ))}
            </List>
          </Card>
        )}

        {medioItem.tags.length > 0 && (
          <Group gap={6}>
            {medioItem.tags.map((tag) => (
              <Badge key={tag} variant="dot">
                {tag}
              </Badge>
            ))}
          </Group>
        )}

        {medioItem.places.length > 0 && (
          <Text size="sm" c="dimmed">
            {t('event.places', { list: medioItem.places.map((p) => p.name).join(', ') })}
          </Text>
        )}

        <Stack gap="sm">
          <Title order={4}>{t('event.coverages', { count: medioItem.coverageCount })}</Title>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
            {medioItem.coverages.map((c) => (
              // No link card: the reliability badge is a button (no interactive element inside an <a>).
              <Card key={c.id} withBorder radius="md" padding="sm">
                <Stack gap={6}>
                  <Group gap={6} wrap="nowrap">
                    <Badge size="xs" color={roleColor[c.role] ?? 'gray'} variant="light">
                      {c.role}
                    </Badge>
                    <Badge size="xs" variant="outline" color="gray">
                      {c.sourceKind}
                    </Badge>
                  </Group>
                  <Text fw={600} size="sm" lineClamp={1}>
                    {c.sourceName}
                  </Text>
                  <Anchor
                    href={c.url}
                    target="_blank"
                    rel="noreferrer"
                    size="xs"
                    c="dimmed"
                    lineClamp={2}
                  >
                    {c.title}
                  </Anchor>
                  {/* Score of the article and of its newsroom, with the "why" (BR-011/012). */}
                  <Group gap={4}>
                    <ReliabilityBadge
                      size="xs"
                      score={c.reliability.displayScore}
                      sourceName={c.sourceName}
                      details={{ article: c.reliability, source: c.sourceReliability }}
                    />
                    <AiIndicators ai={c.ai} />
                  </Group>
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        </Stack>

        {!ytId && primaryUrl && (
          <Anchor href={primaryUrl} target="_blank" rel="noreferrer">
            {t('event.readSource')}
          </Anchor>
        )}
      </>
    );
  })();

  return (
    <>
      {header}
      <Container size="md" py="xl">
        <Stack>{body}</Stack>
      </Container>
    </>
  );
};
