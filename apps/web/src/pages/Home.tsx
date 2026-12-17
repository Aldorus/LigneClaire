import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Container,
  Divider,
  Group,
  Pagination,
  Paper,
  Popover,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useDebouncedValue, useMediaQuery } from '@mantine/hooks';
import {
  IconCalendarEvent,
  IconChevronDown,
  IconList,
  IconMap2,
  IconMapPin,
  IconPointFilled,
} from '@tabler/icons-react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useQuery } from 'urql';
import { elevation, semanticColors, typography } from '@ligne-claire/ui';
import { Async } from '../components/Async';
import { LoadingBar } from '../components/Loading';
import { ItemCard } from '../components/ItemCard';
import { LocationPanel } from '../components/LocationPanel';
import { type BBox, MapPanel } from '../components/MapPanel';
import { categoryForSlug, DEFAULT_CATEGORY } from '../lib/categories';
import { useAuth } from '../lib/auth';
import { currentLocale } from '../i18n';
import { graphql } from '../gql';
import type { EventCategory } from '../gql/graphql';
import { loadRange, saveRange, type DateRange } from '../lib/rangeStorage';

// Feed and map in separate queries: paginating the feed does not reload the
// thousands of map points (and does not unmount the map).
const HomeFeedQuery = graphql(`
  query HomeFeed($page: PageInput, $feedFilter: FeedFilter) {
    feed(page: $page, filter: $feedFilter) {
      totalCount
      nodes {
        id
        type
        title
        summary
        publishedAt
        coverageCount
        tags
        reliability {
          displayScore
          primarySourceName
        }
      }
    }
  }
`);

const HomeMapQuery = graphql(`
  query HomeMap($mapFilter: FeedFilter) {
    mapItems(filter: $mapFilter) {
      id
      title
      summary
      places {
        name
        lat
        lng
        granularity
      }
    }
  }
`);

const PAGE_SIZE = 10;
/** Interval of the automatic refresh of the feed and the map. */
const AUTO_REFRESH_MS = 60_000;
const DAY_MS = 24 * 3600 * 1000;

function startOfDayISO(d: Date): string {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
}
function endOfDayISO(d: Date): string {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();
}
function todayRange(): [Date, Date] {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return [start, start];
}
function lastDays(n: number): [Date, Date] {
  const [, end] = todayRange();
  return [new Date(end.getTime() - n * DAY_MS), end];
}

function fmtShortDate(d: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(d);
}
/** Readable label of the range for the "Period" pill. */
function rangeLabel(range: [Date | null, Date | null], t: TFunction): string {
  const [from, to] = range;
  if (!from && !to) return t('period.allDates');
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today = todayRange()[0].getTime();
  if (from && to && midnight(from) === today && midnight(to) === today) return t('period.today');
  if (from && to && midnight(from) === midnight(to)) return fmtShortDate(from);
  if (from && to) return `${fmtShortDate(from)} – ${fmtShortDate(to)}`;
  return from
    ? t('period.since', { date: fmtShortDate(from) })
    : t('period.until', { date: fmtShortDate(to!) });
}

export const Home = () => {
  const { t } = useTranslation();
  const { viewer } = useAuth();
  const [params] = useSearchParams();
  const category = params.get('cat') ?? DEFAULT_CATEGORY;

  const isMobile = useMediaQuery('(max-width: 768px)');
  const [view, setView] = useState<'map' | 'list'>('map');
  const [page, setPage] = useState(1);
  // Focused country (null = world). Desktop: zooms the map; the feed follows the bbox.
  const [country, setCountry] = useState<string | null>(null);
  // Precise place selected via a multi-article marker (filters the floating list).
  const [place, setPlace] = useState<string | null>(null);
  // Point to fly to on load (e.g. coming back from an article → its place).
  const [focusPlace, setFocusPlace] = useState<{ lat: number; lng: number } | null>(null);
  const [bbox, setBbox] = useState<BBox | null>(null);
  // The bounds change continuously while zooming/panning: debounce before
  // re-filtering the feed, otherwise the right-hand list "jitters".
  const [debouncedBbox] = useDebouncedValue(bbox, 350);
  // Period filter (on the map): free range + Today / 7 days shortcuts.
  // Remembered period (localStorage); default: last 7 days.
  const [range, setRange] = useState<DateRange>(() => loadRange('lc.web.range', () => lastDays(7)));
  useEffect(() => saveRange('lc.web.range', range), [range]);

  // "For you": personalized feed (the account's followed languages + topics + sources).
  // The other sections are, for now, sections without a dedicated filter
  // (taxonomy to be wired) → full map/feed. The period/fine filters
  // now live in Search.
  const baseFilter = useMemo(() => {
    const [from, to] = range;
    const date = {
      ...(from ? { from: startOfDayISO(from) } : {}),
      ...(to ? { to: endOfDayISO(to) } : {}),
    };
    // "For you": personal feed (the account's followed topics/sources/languages).
    if (category === 'pour-vous' && viewer) {
      const p = viewer.preferences;
      return {
        ...date,
        ...(p.contentLangs.length > 0 ? { langs: p.contentLangs } : {}),
        ...(p.followedTopics.length > 0 ? { topics: p.followedTopics } : {}),
        ...(p.followedSourceIds.length > 0 ? { sourceIds: p.followedSourceIds } : {}),
      };
    }
    // Thematic sections → filter by category (classification at ingestion).
    const cat = categoryForSlug(category);
    return { ...date, ...(cat ? { category: cat as EventCategory } : {}) };
  }, [category, viewer, range]);

  const bboxKey = debouncedBbox
    ? `${debouncedBbox.minLng},${debouncedBbox.minLat},${debouncedBbox.maxLng},${debouncedBbox.maxLat}`
    : '';
  const mapView = view === 'map' && !isMobile;
  const feedFilter = useMemo(() => {
    // Priority: precise place (marker) > country > visible bounds (debounced).
    const geo = place
      ? { location: place }
      : country
        ? { country }
        : mapView && debouncedBbox
          ? { bbox: debouncedBbox }
          : {};
    const f = { ...baseFilter, ...geo };
    return Object.keys(f).length > 0 ? f : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseFilter, mapView, place, country, bboxKey]);

  const mapFilter = useMemo(() => {
    const f = { ...baseFilter, ...(country ? { country } : {}) };
    return Object.keys(f).length > 0 ? f : undefined;
  }, [baseFilter, country]);

  const selectCountry = (c: string | null) => {
    setCountry(c);
    setPlace(null); // selecting/deselecting a country resets the precise place
    setFocusPlace(null);
    setPage(1);
  };

  const selectPlace = (p: string) => {
    setPlace(p);
    setFocusPlace(null);
    setPage(1);
  };

  // Coming from an article ("See on the map"): `?place=…&lat=…&lng=…`
  // → selects the place (list + highlight) and flies to it. Only once.
  useEffect(() => {
    const p = params.get('place');
    const lat = Number(params.get('lat'));
    const lng = Number(params.get('lng'));
    if (p) {
      setPlace(p);
      setView('map');
      if (params.get('lat') && params.get('lng') && !Number.isNaN(lat) && !Number.isNaN(lng)) {
        setFocusPlace({ lat, lng });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // True as soon as a filter comes from the map (place, country OR visible bounds)
  // → reveals the floating list on the right.
  const mapFiltered = mapView && (Boolean(place) || Boolean(country) || Boolean(bbox));

  const [feedRes, reexecuteFeed] = useQuery({
    query: HomeFeedQuery,
    variables: { page: { offset: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE }, feedFilter },
  });
  const [mapRes, reexecuteMap] = useQuery({ query: HomeMapQuery, variables: { mapFilter } });

  // No push channel yet (subscriptions not implemented in `core`): refresh the displayed
  // data every minute and when the tab becomes visible again. `network-only` bypasses
  // urql's document cache, which would otherwise serve the same result forever.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      reexecuteFeed({ requestPolicy: 'network-only' });
      reexecuteMap({ requestPolicy: 'network-only' });
    };
    const timer = window.setInterval(refresh, AUTO_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [reexecuteFeed, reexecuteMap]);

  // urql empties `data` when the variables change: the previous data
  // stays displayed during the reload (no empty flash, and the
  // map is never unmounted).
  const lastFeed = useRef(feedRes.data);
  if (feedRes.data) lastFeed.current = feedRes.data;
  const result = { ...feedRes, data: feedRes.data ?? lastFeed.current };
  const lastMap = useRef(mapRes.data);
  if (mapRes.data) lastMap.current = mapRes.data;
  const mapResult = { ...mapRes, data: mapRes.data ?? lastMap.current };

  // Reload (data already displayed) → a single bar at the top of the view.
  // The very first load is signalled by <Async>.
  const refreshing =
    (feedRes.fetching && Boolean(result.data)) || (mapRes.fetching && Boolean(mapResult.data));
  const topBar = (
    <Box pos="absolute" top={0} left={0} right={0} style={{ zIndex: 7 }}>
      <LoadingBar visible={refreshing} />
    </Box>
  );

  // Page change → scroll back to the top of the list.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  // Time of the last successful refresh of the feed (not the page load time).
  const nowLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(currentLocale(), { hour: '2-digit', minute: '2-digit' }).format(
        new Date(),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [feedRes.data],
  );

  const viewToggle = (
    <SegmentedControl
      value={view}
      onChange={(v) => setView(v as 'map' | 'list')}
      radius={6}
      data={[
        {
          value: 'map',
          label: (
            <Group gap={6} wrap="nowrap">
              <IconMap2 size={14} />
              <span>{t('view.map')}</span>
            </Group>
          ),
        },
        {
          value: 'list',
          label: (
            <Group gap={6} wrap="nowrap">
              <IconList size={14} />
              <span>{t('view.list')}</span>
            </Group>
          ),
        },
      ]}
      styles={{
        root: {
          background: semanticColors.paper,
          border: `1px solid ${semanticColors.border}`,
          boxShadow: elevation.cardShadow,
        },
        indicator: { background: semanticColors.primarySoft },
        label: { fontSize: 11, fontWeight: 600 },
      }}
    />
  );

  // Period shortcut currently active (to highlight the right button).
  const activePreset: 'today' | '7' | '30' | null = (() => {
    const [from, to] = range;
    if (!from || !to) return null;
    const mid = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const [tf, tt] = todayRange();
    if (mid(from) === mid(tf) && mid(to) === mid(tt)) return 'today';
    const [sf, st] = lastDays(7);
    if (mid(from) === mid(sf) && mid(to) === mid(st)) return '7';
    const [mf, mt] = lastDays(30);
    if (mid(from) === mid(mf) && mid(to) === mid(mt)) return '30';
    return null;
  })();

  // "Period" pill (map date filter): range + shortcuts.
  const periodPill = (
    <Popover position="bottom-end" shadow="md" radius="md" withArrow>
      <Popover.Target>
        <Button
          variant="default"
          radius={6}
          leftSection={<IconCalendarEvent size={15} color={semanticColors.inkMuted} />}
          rightSection={<IconChevronDown size={12} color={semanticColors.inkMuted} />}
          styles={{
            root: {
              background: semanticColors.paper,
              borderColor: semanticColors.border,
              boxShadow: elevation.cardShadow,
              height: 36,
            },
            label: { fontSize: 11, fontWeight: 600, color: semanticColors.ink },
          }}
        >
          {rangeLabel(range, t)}
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <Stack gap="sm" w={280}>
          <DatePickerInput
            type="range"
            label={t('period.label')}
            placeholder={t('period.allDates')}
            value={range}
            onChange={(datesRange) => {
              setRange(datesRange);
              setPage(1);
            }}
            clearable
            valueFormat="D MMM YYYY"
          />
          <Group gap="xs">
            <Button
              size="xs"
              variant={activePreset === 'today' ? 'filled' : 'default'}
              onClick={() => {
                setRange(todayRange());
                setPage(1);
              }}
            >
              {t('period.today')}
            </Button>
            <Button
              size="xs"
              variant={activePreset === '7' ? 'filled' : 'default'}
              onClick={() => {
                setRange(lastDays(7));
                setPage(1);
              }}
            >
              {t('period.last7')}
            </Button>
            <Button
              size="xs"
              variant={activePreset === '30' ? 'filled' : 'default'}
              onClick={() => {
                setRange(lastDays(30));
                setPage(1);
              }}
            >
              {t('period.last30')}
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );

  // "Explored area" card (top-left corner of the map).
  const zoneCard = (mapItemsCount: number) => (
    <Popover position="bottom-start" shadow="md" radius="md" width={300}>
      <Popover.Target>
        <Paper
          withBorder
          radius={8}
          p={18}
          style={{
            cursor: 'pointer',
            boxShadow: elevation.cardShadow,
            borderColor: semanticColors.border,
          }}
          w={252}
        >
          <Stack gap={10}>
            <Group justify="space-between" wrap="nowrap">
              <Group gap={8} wrap="nowrap">
                <IconMapPin size={16} color={semanticColors.primary} />
                <Text fw={600} fz={15} c={semanticColors.ink}>
                  {country ?? t('home.worldwide')}
                </Text>
              </Group>
              <IconChevronDown size={14} color={semanticColors.inkMuted} />
            </Group>
            <Text fz={12} c={semanticColors.inkMuted}>
              {t('home.geolocated', { count: mapItemsCount })}
            </Text>
            <Divider color={semanticColors.border} />
            <Group gap={6} wrap="nowrap">
              <IconPointFilled size={9} color="#4f9d69" />
              <Text fz={10} c={semanticColors.inkMuted}>
                {t('home.updatedAt', { time: nowLabel })}
              </Text>
            </Group>
          </Stack>
        </Paper>
      </Popover.Target>
      <Popover.Dropdown p={0}>
        <LocationPanel selected={country} onSelect={selectCountry} />
      </Popover.Dropdown>
    </Popover>
  );

  // --- Feed grid (List view / mobile) ---
  const feedGrid = (
    <Async result={result}>
      {(d) => (
        <Stack gap="md">
          <Group justify="space-between" align="baseline" wrap="wrap">
            <Text
              style={{ fontFamily: typography.serif, fontSize: 26 }}
              fw={600}
              c={semanticColors.ink}
            >
              {place ?? country ?? (mapView ? t('home.inView') : t('home.worldwide'))}
            </Text>
            <Text c={semanticColors.inkMuted} fz="sm">
              {t('home.events', { count: d.feed.totalCount })}
            </Text>
          </Group>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
            {d.feed.nodes.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </SimpleGrid>
          <Group justify="center" mt="md">
            <Pagination
              total={Math.max(1, Math.ceil(d.feed.totalCount / PAGE_SIZE))}
              value={page}
              onChange={setPage}
            />
          </Group>
        </Stack>
      )}
    </Async>
  );

  // ---------- MOBILE: no map, location feed ----------
  if (isMobile) {
    return (
      <Container size="sm" py="md" pos="relative">
        {topBar}
        <Stack gap="md">
          <Group justify="space-between">
            <LocationPanelTrigger country={country} onSelect={selectCountry} />
            {periodPill}
          </Group>
          {feedGrid}
        </Stack>
      </Container>
    );
  }

  // ---------- DESKTOP ----------
  if (view === 'list') {
    return (
      <Container size="xl" py="lg" pos="relative">
        {topBar}
        <Group justify="space-between" mb="lg" align="center">
          <LocationPanelTrigger country={country} onSelect={selectCountry} />
          <Group gap="sm">
            {periodPill}
            {viewToggle}
          </Group>
        </Group>
        {feedGrid}
      </Container>
    );
  }

  // Full-frame map view + floating cards (overlays).
  // Fills the remaining height under the header (Layout's flex layout).
  return (
    <Box pos="relative" style={{ flex: 1, minHeight: 400 }}>
      {topBar}
      <Async result={mapResult}>
        {(mapData) => (
          <>
            <MapPanel
              items={mapData.mapItems}
              focusCountry={country}
              selectedPlace={place}
              focusPlace={focusPlace}
              onCountrySelect={selectCountry}
              onPlaceSelect={selectPlace}
              onBoundsChange={setBbox}
            />
            <Box pos="absolute" top={24} left={24} style={{ zIndex: 5 }}>
              {zoneCard(mapData.mapItems.length)}
            </Box>

            {/* "Invisible" drawer: list of the news of the filtered area, as
                translucent cards floating over the map (right). */}
            {mapFiltered && result.data && (
              <Box
                ref={listRef}
                pos="absolute"
                top={0}
                right={0}
                bottom={0}
                w={440}
                style={{
                  zIndex: 4,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  padding: '80px 8px 16px 0',
                  background: 'linear-gradient(to left, rgba(125,125,125,0.3), rgba(0,0,0,0))',
                }}
              >
                <Stack gap="sm" pr={4}>
                  <Group justify="space-between" wrap="nowrap" align="center">
                    <Text
                      fz={11}
                      fw={600}
                      c={semanticColors.inkMuted}
                      style={{ letterSpacing: '.04em' }}
                    >
                      {t('home.articles', { count: result.data.feed.totalCount })}
                      {place
                        ? ` · ${place.toUpperCase()}`
                        : country
                          ? ` · ${country.toUpperCase()}`
                          : ` · ${t('home.inViewLabel')}`}
                    </Text>
                    {place && (
                      <Text
                        fz={11}
                        fw={600}
                        c={semanticColors.primary}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setPlace(null)}
                      >
                        ✕
                      </Text>
                    )}
                  </Group>
                  {result.data.feed.totalCount === 0 ? (
                    <Text fz="sm" c={semanticColors.inkMuted}>
                      {t('home.noArticlesInZone')}
                    </Text>
                  ) : (
                    result.data.feed.nodes.map((item) => (
                      <ItemCard key={item.id} item={item} floating />
                    ))
                  )}
                  {result.data.feed.totalCount > PAGE_SIZE && (
                    <Group justify="center" py="xs">
                      <Pagination
                        size="sm"
                        total={Math.ceil(result.data.feed.totalCount / PAGE_SIZE)}
                        value={page}
                        onChange={setPage}
                      />
                    </Group>
                  )}
                </Stack>
              </Box>
            )}
          </>
        )}
      </Async>
      <Group pos="absolute" top={24} right={24} gap="sm" style={{ zIndex: 5 }}>
        {periodPill}
        {viewToggle}
      </Group>
    </Box>
  );
};

const LocationPanelTrigger = ({
  country,
  onSelect,
}: {
  country: string | null;
  onSelect: (country: string | null) => void;
}) => {
  const { t } = useTranslation();
  return (
    <Popover position="bottom-start" shadow="md" radius="md" width={300}>
      <Popover.Target>
        <Paper
          withBorder
          radius={6}
          px={14}
          py={8}
          style={{ cursor: 'pointer', borderColor: semanticColors.border }}
        >
          <Group gap={8} wrap="nowrap">
            <IconMapPin size={15} color={semanticColors.primary} />
            <Text fz={13} fw={600} c={semanticColors.ink}>
              {country ?? t('home.worldwide')}
            </Text>
            <IconChevronDown size={12} color={semanticColors.inkMuted} />
          </Group>
        </Paper>
      </Popover.Target>
      <Popover.Dropdown p={0}>
        <LocationPanel selected={country} onSelect={onSelect} />
      </Popover.Dropdown>
    </Popover>
  );
};
