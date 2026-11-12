import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  Group,
  MultiSelect,
  Popover,
  SimpleGrid,
  Stack,
  Switch,
  TagsInput,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconCalendarEvent,
  IconChevronDown,
  IconLanguage,
  IconSearch,
  IconUsers,
  IconX,
} from '@tabler/icons-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useMutation, useQuery } from 'urql';
import { semanticColors } from '@ligne-claire/ui';
import { Async } from '../components/Async';
import { LoadingBar } from '../components/Loading';
import { ItemCard } from '../components/ItemCard';
import { useAuth } from '../lib/auth';
import { currentLocale } from '../i18n';
import { graphql } from '../gql';
import { loadRange, saveRange, type DateRange } from '../lib/rangeStorage';

const SearchQuery = graphql(`
  query PublicSearch($q: String!, $filter: FeedFilter, $page: PageInput) {
    search(q: $q, filter: $filter, page: $page) {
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

const SourcesQuery = graphql(`
  query SearchSources {
    sources {
      id
      name
    }
  }
`);

const UpdateMyPreferences = graphql(`
  mutation UpdatePrefsFromSearch($input: UpdateMyPreferencesInput!) {
    updateMyPreferences(input: $input) {
      contentLangs
      followedTopics
      followedSourceIds
    }
  }
`);

const LANG_OPTIONS = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
  { value: 'ar', label: 'العربية' },
  { value: 'ru', label: 'Русский' },
  { value: 'zh', label: '中文' },
];
const langLabel = (v: string) => LANG_OPTIONS.find((l) => l.value === v)?.label ?? v;

const PAGE_STEP = 24;
const DAY_MS = 24 * 3600 * 1000;
function startOfDayISO(d: Date): string {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).toISOString();
}
function endOfDayISO(d: Date): string {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).toISOString();
}
function lastDays(n: number): [Date, Date] {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return [new Date(end.getTime() - n * DAY_MS), end];
}
function fmtShort(d: Date): string {
  return new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(d);
}
function rangeLabel(range: [Date | null, Date | null], t: TFunction): string {
  const [from, to] = range;
  if (!from && !to) return t('period.allDates');
  if (from && to) {
    const mid = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return mid(from) === mid(to) ? fmtShort(from) : `${fmtShort(from)} – ${fmtShort(to)}`;
  }
  return from
    ? t('period.since', { date: fmtShort(from) })
    : t('period.until', { date: fmtShort(to!) });
}

/** Filter pill (button styled like the map's Period pill). */
const PILL = {
  root: {
    background: semanticColors.paper,
    borderColor: semanticColors.border,
    height: 36,
  },
  label: { fontSize: 12, fontWeight: 600, color: semanticColors.ink },
} as const;

export const Search = () => {
  const { t } = useTranslation();
  const { viewer } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [debounced] = useDebouncedValue(q, 300);

  // Closing the search → back to the previous view (or the map).
  const close = () => (window.history.length > 1 ? navigate(-1) : navigate('/'));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remembered period (localStorage); default: last 7 days.
  const [range, setRange] = useState<DateRange>(() =>
    loadRange('lc.web.search.range', () => lastDays(7)),
  );
  useEffect(() => saveRange('lc.web.search.range', range), [range]);
  const [multiOnly, setMultiOnly] = useState(false);
  const [langs, setLangs] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [personalized, setPersonalized] = useState(false);
  const [limit, setLimit] = useState(PAGE_STEP);
  const appliedPrefs = useRef(false);

  const [{ data: sourcesData }] = useQuery({ query: SourcesQuery, pause: !viewer });
  const sourceOptions = (sourcesData?.sources ?? []).map((s) => ({ value: s.id, label: s.name }));
  const sourceName = (id: string) => sourceOptions.find((s) => s.value === id)?.label ?? id;
  const [, saveMyPrefs] = useMutation(UpdateMyPreferences);

  useEffect(() => {
    if (viewer && !appliedPrefs.current) {
      appliedPrefs.current = true;
      setLangs(viewer.preferences.contentLangs);
      setTopics(viewer.preferences.followedTopics);
      setSourceIds(viewer.preferences.followedSourceIds);
    } else if (!viewer) {
      appliedPrefs.current = false;
    }
  }, [viewer]);

  const filter = useMemo(() => {
    const [from, to] = range;
    const f = {
      ...(from ? { from: startOfDayISO(from) } : {}),
      ...(to ? { to: endOfDayISO(to) } : {}),
      ...(multiOnly ? { minCoverages: 2 } : {}),
      ...(langs.length > 0 ? { langs } : {}),
      ...(personalized && topics.length > 0 ? { topics } : {}),
      ...(personalized && sourceIds.length > 0 ? { sourceIds } : {}),
    };
    return Object.keys(f).length > 0 ? f : undefined;
  }, [range, multiOnly, langs, topics, personalized, sourceIds]);

  // New search / new filters → start again from the first page.
  const filterKey = JSON.stringify([
    debounced,
    range,
    multiOnly,
    langs,
    topics,
    sourceIds,
    personalized,
  ]);
  useEffect(() => setLimit(PAGE_STEP), [filterKey]);

  const ready = debounced.trim().length >= 2;
  const [result] = useQuery({
    query: SearchQuery,
    variables: { q: debounced, filter, page: { limit } },
    pause: !ready,
  });

  const savePersonalization = () => {
    void saveMyPrefs({
      input: { contentLangs: langs, followedTopics: topics, followedSourceIds: sourceIds },
    });
  };

  const clearAll = () => {
    setRange([null, null]);
    setMultiOnly(false);
    setLangs([]);
    setPersonalized(false);
    setTopics([]);
    setSourceIds([]);
  };
  const hasActive =
    Boolean(range[0] || range[1]) ||
    multiOnly ||
    langs.length > 0 ||
    (personalized && (topics.length > 0 || sourceIds.length > 0));
  const periodActive = Boolean(range[0] || range[1]);

  // --- Filter pills ---
  const periodPill = (
    <Popover position="bottom-start" shadow="md" radius="md" withArrow>
      <Popover.Target>
        <Button
          variant={periodActive ? 'light' : 'default'}
          radius={6}
          leftSection={<IconCalendarEvent size={15} color={semanticColors.inkMuted} />}
          rightSection={<IconChevronDown size={12} color={semanticColors.inkMuted} />}
          styles={PILL}
        >
          {periodActive ? rangeLabel(range, t) : t('period.label')}
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <Stack gap="sm" w={280}>
          <DatePickerInput
            type="range"
            placeholder={t('period.allDates')}
            value={range}
            onChange={setRange}
            clearable
            valueFormat="D MMM YYYY"
          />
          <Group gap="xs">
            <Button size="xs" variant="light" onClick={() => setRange(lastDays(7))}>
              {t('period.last7')}
            </Button>
            <Button size="xs" variant="subtle" onClick={() => setRange(lastDays(30))}>
              {t('period.last30')}
            </Button>
            <Button size="xs" variant="subtle" onClick={() => setRange(lastDays(90))}>
              {t('period.last90')}
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );

  const langPill = (
    <Popover position="bottom-start" shadow="md" radius="md" withArrow>
      <Popover.Target>
        <Button
          variant={langs.length > 0 ? 'light' : 'default'}
          radius={6}
          leftSection={<IconLanguage size={15} color={semanticColors.inkMuted} />}
          rightSection={<IconChevronDown size={12} color={semanticColors.inkMuted} />}
          styles={PILL}
        >
          {langs.length > 0
            ? `${t('filters.languages')} · ${langs.length}`
            : t('filters.languages')}
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <MultiSelect
          w={260}
          data={LANG_OPTIONS}
          value={langs}
          onChange={setLangs}
          placeholder={t('filters.contentLangs')}
          clearable
          searchable
          comboboxProps={{ withinPortal: false }}
        />
      </Popover.Dropdown>
    </Popover>
  );

  const multiPill = (
    <Button
      variant={multiOnly ? 'light' : 'default'}
      radius={6}
      styles={PILL}
      onClick={() => setMultiOnly((v) => !v)}
    >
      {t('filters.multiSource')}
    </Button>
  );

  const followsPill = viewer ? (
    <Popover position="bottom-start" shadow="md" radius="md" withArrow>
      <Popover.Target>
        <Button
          variant={personalized ? 'light' : 'default'}
          radius={6}
          leftSection={<IconUsers size={15} color={semanticColors.inkMuted} />}
          rightSection={<IconChevronDown size={12} color={semanticColors.inkMuted} />}
          styles={PILL}
        >
          {t('filters.myFollows')}
        </Button>
      </Popover.Target>
      <Popover.Dropdown p="md">
        <Stack gap="sm" w={280}>
          <Switch
            label={t('filters.restrictFollows')}
            checked={personalized}
            onChange={(e) => setPersonalized(e.currentTarget.checked)}
          />
          <TagsInput
            label={t('filters.followedTopics')}
            placeholder={t('filters.addTopic')}
            value={topics}
            onChange={setTopics}
            clearable
          />
          <MultiSelect
            label={t('filters.followedSources')}
            data={sourceOptions}
            value={sourceIds}
            onChange={setSourceIds}
            searchable
            clearable
            comboboxProps={{ withinPortal: false }}
            nothingFoundMessage={t('filters.noSource')}
          />
          <Button size="xs" variant="light" onClick={savePersonalization}>
            {t('filters.saveFollows')}
          </Button>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  ) : null;

  // --- Active filter chips ---
  const chip = (key: string, label: string, onRemove: () => void) => (
    <Badge
      key={key}
      variant="light"
      radius="sm"
      rightSection={
        <IconX size={12} style={{ cursor: 'pointer', display: 'block' }} onClick={onRemove} />
      }
    >
      {label}
    </Badge>
  );

  return (
    <Container size="xl" py="xl">
      <Stack gap="lg">
        <Group justify="space-between" align="center" wrap="nowrap">
          <Title order={2}>{t('search.title')}</Title>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            radius="xl"
            onClick={close}
            aria-label={t('common.close')}
          >
            <IconX size={20} />
          </ActionIcon>
        </Group>

        <TextInput
          placeholder={t('search.inputPlaceholder')}
          leftSection={<IconSearch size={18} color={semanticColors.inkMuted} />}
          value={q}
          onChange={(e) => setQ(e.currentTarget.value)}
          size="md"
          radius={8}
          autoFocus
        />

        {/* Compact filter bar */}
        <Group gap="xs" wrap="wrap">
          {periodPill}
          {langPill}
          {multiPill}
          {followsPill}
        </Group>

        {/* Active filter chips */}
        {hasActive && (
          <Group gap="xs" wrap="wrap">
            {periodActive && chip('period', rangeLabel(range, t), () => setRange([null, null]))}
            {langs.map((lang) =>
              chip(`lang-${lang}`, langLabel(lang), () =>
                setLangs(langs.filter((x) => x !== lang)),
              ),
            )}
            {multiOnly && chip('multi', t('filters.multiSource'), () => setMultiOnly(false))}
            {personalized &&
              topics.map((topic) =>
                chip(`topic-${topic}`, topic, () => setTopics(topics.filter((x) => x !== topic))),
              )}
            {personalized &&
              sourceIds.map((sourceId) =>
                chip(`src-${sourceId}`, sourceName(sourceId), () =>
                  setSourceIds(sourceIds.filter((x) => x !== sourceId)),
                ),
              )}
            <Button size="compact-xs" variant="subtle" color="gray" onClick={clearAll}>
              {t('common.clearAll')}
            </Button>
          </Group>
        )}

        <Divider />
        <LoadingBar visible={ready && result.fetching} />

        {/* Results */}
        {!ready ? (
          <Text c="dimmed">
            {debounced.trim().length === 0 ? t('search.prompt') : t('search.minChars')}
          </Text>
        ) : (
          <Async result={result}>
            {(searchQuery) =>
              searchQuery.search.totalCount === 0 ? (
                <Box py="xl">
                  <Text c="dimmed" ta="center">
                    {t('search.noResults', { q: debounced })}
                  </Text>
                </Box>
              ) : (
                <Stack gap="md">
                  <Text c="dimmed" size="sm">
                    {t('search.results', { count: searchQuery.search.totalCount, q: debounced })}
                  </Text>
                  <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
                    {searchQuery.search.nodes.map((node) => (
                      <ItemCard key={node.id} item={node} />
                    ))}
                  </SimpleGrid>
                  {searchQuery.search.nodes.length < searchQuery.search.totalCount && (
                    <Group justify="center" mt="sm">
                      <Button
                        variant="light"
                        onClick={() => setLimit((limit) => limit + PAGE_STEP)}
                        loading={result.fetching}
                      >
                        {t('common.loadMore')}
                      </Button>
                    </Group>
                  )}
                </Stack>
              )
            }
          </Async>
        )}
      </Stack>
    </Container>
  );
};
