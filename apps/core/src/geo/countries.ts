import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

/**
 * Country geometries (Natural Earth 110m via `world-atlas`), for the
 * "country feed" point-in-polygon filtering (PostGIS ST_Contains) — independent
 * of the language of the stored place names.
 */
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const topology = require('world-atlas/countries-110m.json') as any;
const fc = feature(topology, topology.objects.countries) as unknown as GeoJSON.FeatureCollection;

const geometryByName = new Map<string, GeoJSON.Geometry>();
for (const feature of fc.features) {
  const name = String(feature.properties?.name ?? '')
    .trim()
    .toLowerCase();
  if (name && feature.geometry) geometryByName.set(name, feature.geometry);
}

/** GeoJSON (stringified) of a country's geometry, or null if unknown. */
export function countryGeometryJSON(name: string): string | null {
  const geometry = geometryByName.get(name.trim().toLowerCase());
  return geometry ? JSON.stringify(geometry) : null;
}
