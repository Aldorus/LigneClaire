import { Autocomplete, Badge, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useMutation } from 'urql';
import { graphql } from '../gql';
import { COUNTRY_NAMES } from './MapPanel';
import { useAuth } from '../lib/auth';

const UpdateFavLocations = graphql(`
  mutation UpdateFavLocations($input: UpdateMyPreferencesInput!) {
    updateMyPreferences(input: $input) {
      followedLocations
    }
  }
`);

/**
 * COUNTRY picker: search + persisted favourites (account). `selected = null`
 * = whole world. Drives a country's feed (point-in-polygon) + the map zoom.
 */
export const LocationPanel = ({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (location: string | null) => void;
}) => {
  const { t } = useTranslation();
  const { viewer, refetch } = useAuth();
  const [, updateFav] = useMutation(UpdateFavLocations);

  const favorites = viewer?.preferences.followedLocations ?? [];
  const options = COUNTRY_NAMES;
  const isFav = (l: string) => favorites.includes(l);

  const toggleFav = async (l: string) => {
    if (!viewer) return;
    const next = isFav(l) ? favorites.filter((x) => x !== l) : [...favorites, l];
    await updateFav({ input: { followedLocations: next } });
    refetch();
  };

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600}>{t('location.country')}</Text>
          {selected && (
            <Button variant="subtle" size="xs" onClick={() => onSelect(null)}>
              {t('location.backToWorld')}
            </Button>
          )}
        </Group>

        <Autocomplete
          placeholder={t('location.searchCountry')}
          data={options}
          limit={10}
          onOptionSubmit={(v) => onSelect(v)}
        />

        {favorites.length > 0 ? (
          <Group gap="xs">
            {favorites.map((favorite) => (
              <Badge
                key={favorite}
                variant={selected === favorite ? 'filled' : 'light'}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelect(favorite)}
                rightSection={
                  viewer ? (
                    <Text
                      component="span"
                      size="xs"
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        void toggleFav(favorite);
                      }}
                    >
                      ×
                    </Text>
                  ) : null
                }
              >
                {favorite}
              </Badge>
            ))}
          </Group>
        ) : (
          <Text size="xs" c="dimmed">
            {viewer ? t('location.noFavorites') : t('location.connectToPin')}
          </Text>
        )}

        {selected && viewer && !isFav(selected) && (
          <Button size="xs" variant="light" onClick={() => void toggleFav(selected)}>
            {t('location.addFavorite', { name: selected })}
          </Button>
        )}
      </Stack>
    </Paper>
  );
};
