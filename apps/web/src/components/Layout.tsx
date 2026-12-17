import { useEffect, useRef, useState } from 'react';
import { Box, Group, Menu, ScrollArea, Text, TextInput, Title } from '@mantine/core';
import { IconAdjustmentsHorizontal, IconChevronDown, IconSearch } from '@tabler/icons-react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogoMark, semanticColors, typography } from '@ligne-claire/ui';
import { AuthControls } from '../lib/auth';
import { openConsentBanner } from '../lib/consent';
import { CATEGORIES, DEFAULT_CATEGORY } from '../lib/categories';
import { SUPPORTED_LANGS } from '../i18n';

const SearchBar = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const submit = () => navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search');

  // "/" shortcut: focuses the search (unless already typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || el?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <TextInput
      ref={inputRef}
      value={q}
      onChange={(e) => setQ(e.currentTarget.value)}
      onKeyDown={(e) => e.key === 'Enter' && submit()}
      placeholder={t('header.searchPlaceholder')}
      leftSection={<IconSearch size={18} color={semanticColors.inkMuted} />}
      radius={6}
      w={650}
      maw="46vw"
      styles={{
        input: {
          backgroundColor: semanticColors.surface,
          border: `1px solid ${semanticColors.border}`,
          fontSize: 13,
          height: 44,
        },
      }}
      rightSectionWidth={150}
      rightSection={
        <Group gap={10} wrap="nowrap" pr={6}>
          <Box
            style={{
              border: `1px solid ${semanticColors.border}`,
              background: semanticColors.paper,
              borderRadius: 3,
              width: 22,
              height: 22,
              display: 'grid',
              placeItems: 'center',
              fontSize: 12,
              color: semanticColors.inkMuted,
            }}
          >
            /
          </Box>
          <Box style={{ width: 1, height: 22, background: semanticColors.border }} />
          <Link to="/search" style={{ textDecoration: 'none' }}>
            <Group gap={6} wrap="nowrap">
              <Text fz={12} fw={500} c={semanticColors.ink} style={{ whiteSpace: 'nowrap' }}>
                {t('header.advanced')}
              </Text>
              <IconAdjustmentsHorizontal size={15} color={semanticColors.ink} />
            </Group>
          </Link>
        </Group>
      }
    />
  );
};

const CategoryTabs = () => {
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const onHome = pathname === '/';
  const active = onHome ? (params.get('cat') ?? DEFAULT_CATEGORY) : null;

  return (
    <ScrollArea scrollbarSize={0} type="never" style={{ flex: 1 }}>
      <Group gap={28} wrap="nowrap" h={56} style={{ minWidth: 'max-content' }}>
        {CATEGORIES.map((c) => {
          const isActive = active === c.slug;
          return (
            <Link
              key={c.slug}
              to={`/?cat=${c.slug}`}
              style={{
                textDecoration: 'none',
                position: 'relative',
                height: 56,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Text
                fz={13}
                fw={isActive ? 600 : 400}
                c={isActive ? semanticColors.primary : semanticColors.ink}
                style={{ whiteSpace: 'nowrap' }}
              >
                {t(`categories.${c.slug}`)}
              </Text>
              {isActive && (
                <Box
                  pos="absolute"
                  bottom={0}
                  left={0}
                  right={0}
                  h={3}
                  bg={semanticColors.primary}
                />
              )}
            </Link>
          );
        })}
      </Group>
    </ScrollArea>
  );
};

/** Interface language picker (FR / EN), persisted in localStorage. */
const LangSwitcher = () => {
  const { t, i18n } = useTranslation();
  const current = (i18n.language || 'fr').slice(0, 2).toUpperCase();
  return (
    <Menu position="bottom-end" width={170} shadow="md" radius="md">
      <Menu.Target>
        <Group gap={6} wrap="nowrap" style={{ cursor: 'pointer', flexShrink: 0 }}>
          <Text fz={11} fw={600} c={semanticColors.inkMuted}>
            {current}
          </Text>
          <IconChevronDown size={12} color={semanticColors.inkMuted} />
        </Group>
      </Menu.Target>
      <Menu.Dropdown>
        {SUPPORTED_LANGS.map((l) => (
          <Menu.Item
            key={l}
            onClick={() => void i18n.changeLanguage(l)}
            fw={i18n.language?.startsWith(l) ? 700 : 400}
          >
            {t(`lang.${l}`)}
          </Menu.Item>
        ))}
        <Menu.Divider />
        <Menu.Item onClick={openConsentBanner}>{t('consent.manage')}</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
};

export function Layout() {
  return (
    <Box
      bg={semanticColors.paper}
      style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}
    >
      {/* Editorial header */}
      <Box component="header" bg={semanticColors.paper} style={{ flexShrink: 0 }}>
        {/* Main navigation */}
        <Group h={{ base: 66 }} px={{ base: 16 }} justify="space-between" wrap="nowrap">
          <Link to="/" style={{ textDecoration: 'none', flexShrink: 0 }}>
            <Group gap={10} wrap="nowrap">
              <Box c={semanticColors.ink} style={{ display: 'flex' }}>
                <LogoMark size={32} accent={semanticColors.primary} />
              </Box>
              <Title
                order={2}
                style={{ fontFamily: typography.serif, lineHeight: 1 }}
                c={semanticColors.ink}
              >
                Ligne Claire
              </Title>
            </Group>
          </Link>

          <Box visibleFrom="sm">
            <SearchBar />
          </Box>

          <Group gap={14} justify="flex-end" wrap="nowrap" style={{ flexShrink: 0 }}>
            <LangSwitcher />
            <AuthControls />
          </Group>
        </Group>

        {/* Sections (home page categories) */}
        <Group
          h={56}
          px={{ base: 16, sm: 32 }}
          gap={20}
          wrap="nowrap"
          style={{
            borderTop: `1px solid ${semanticColors.border}`,
            borderBottom: `1px solid ${semanticColors.border}`,
          }}
        >
          <CategoryTabs />
        </Group>
      </Box>

      {/* Content area: fills the remaining height (the map stretches inside it). */}
      <Box style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </Box>
    </Box>
  );
}
