import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box } from '@mantine/core';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { feature } from 'topojson-client';
import countries110m from 'world-atlas/countries-110m.json';
import { accent, semanticColors, typography } from '@ligne-claire/ui';
import i18n from '../i18n';

export interface MapMarkerPlace {
  name: string;
  lat: number;
  lng: number;
  granularity?: string | null;
}
export interface MapMarkerItem {
  id: string;
  title: string;
  summary?: string | null;
  places: MapMarkerPlace[];
}
export interface BBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

// OpenFreeMap: hosted OSM vector tiles, free, NO key.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const WORLD = { center: [10, 30] as [number, number], zoom: 1.4 };
const WORLD_ZOOM_MAX = 2.4;
// Below: markers grouped BY COUNTRY; above: markers per city/place.
const COUNTRY_MODE_MAXZOOM = 3.8;

const INK = semanticColors.ink;
const PRIMARY = semanticColors.primary;
const PAPER = semanticColors.paper;
const BORDER = semanticColors.border;
const MUTED = semanticColors.inkMuted;
const COUNTRY_FILL = accent[2];
const COUNTRY_BORDER = accent[4];
const COUNTRY_TEXT = accent[8];

const RAW_COUNTRIES = feature(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  countries110m as any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (countries110m as any).objects.countries,
) as unknown as GeoJSON.FeatureCollection;

/**
 * Unwraps the polygons that cross the antimeridian (Russia, Fiji, Alaska…).
 * Their rings jump from +180° to −180°, which smears the fill across the whole
 * map. Negative longitudes are shifted by +360 to make the ring
 * continuous (MapLibre renders the > 180° part on the adjacent world copy).
 */
function unwrapRing(ring: GeoJSON.Position[]): GeoJSON.Position[] {
  let min = Infinity;
  let max = -Infinity;
  for (const p of ring) {
    const lng = p[0] ?? 0;
    if (lng < min) min = lng;
    if (lng > max) max = lng;
  }
  if (max - min <= 180) return ring;
  return ring.map((position) => {
    const lng = position[0] ?? 0;
    return lng < 0 ? [lng + 360, ...position.slice(1)] : position;
  });
}
function unwrapAntimeridian(fc: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection {
  for (const feature of fc.features) {
    const geometry = feature.geometry;
    if (geometry?.type === 'Polygon') {
      geometry.coordinates = geometry.coordinates.map(unwrapRing);
    } else if (geometry?.type === 'MultiPolygon') {
      geometry.coordinates = geometry.coordinates.map((poly) => poly.map(unwrapRing));
    }
  }
  return fc;
}

const COUNTRIES = unwrapAntimeridian(RAW_COUNTRIES);

// --- Point-in-polygon (client-side): maps a place to its country, with the
// SAME world-atlas polygons as the server (country filter) → consistent counts.
// Index built from an ORIGINAL (not unwrapped) copy of the geometries.
interface CountryEntry {
  name: string;
  bbox: [number, number, number, number];
  polys: GeoJSON.Position[][][];
  /** Anchor point of the country marker: centroid of the largest polygon (main
   * territory — e.g. mainland France, not French Guiana). */
  anchor: [number, number];
}

/** Centroid (area-weighted) + area of a ring, unwrapped longitudes. */
function ringCentroid(ring: GeoJSON.Position[]): { lng: number; lat: number; area: number } {
  const pts = ring.map((p) => [p[0] ?? 0, p[1] ?? 0] as [number, number]);
  // Unwrap the antimeridian for a continuous ring (Russia, Fiji…).
  const lngs = pts.map((p) => p[0]);
  if (Math.max(...lngs) - Math.min(...lngs) > 180) for (const p of pts) if (p[0] < 0) p[0] += 360;
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    const f = xj * yi - xi * yj;
    a += f;
    cx += (xj + xi) * f;
    cy += (yj + yi) * f;
  }
  if (a === 0) {
    const n = pts.length || 1;
    return {
      lng: pts.reduce((t, p) => t + p[0], 0) / n,
      lat: pts.reduce((t, p) => t + p[1], 0) / n,
      area: 0,
    };
  }
  let lng = cx / (3 * a);
  if (lng > 180) lng -= 360;
  return { lng, lat: cy / (3 * a), area: Math.abs(a / 2) };
}
function buildCountryIndex(fc: GeoJSON.FeatureCollection): CountryEntry[] {
  return fc.features.map((feature) => {
    const geometry = feature.geometry;
    const polys: GeoJSON.Position[][][] =
      geometry?.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry?.type === 'MultiPolygon'
          ? geometry.coordinates
          : [];
    let minLng = Infinity;
    let minLat = Infinity;
    let maxLng = -Infinity;
    let maxLat = -Infinity;
    for (const poly of polys)
      for (const ring of poly)
        for (const p of ring) {
          const x = p[0] ?? 0;
          const y = p[1] ?? 0;
          if (x < minLng) minLng = x;
          if (x > maxLng) maxLng = x;
          if (y < minLat) minLat = y;
          if (y > maxLat) maxLat = y;
        }
    let best = { lng: (minLng + maxLng) / 2, lat: (minLat + maxLat) / 2, area: -1 };
    for (const poly of polys) {
      if (!poly[0]) continue;
      const c = ringCentroid(poly[0]);
      if (c.area > best.area) best = c;
    }
    return {
      name: String(feature.properties?.name ?? ''),
      bbox: [minLng, minLat, maxLng, maxLat],
      polys,
      anchor: [best.lng, best.lat],
    };
  });
}
const COUNTRY_INDEX = buildCountryIndex(
  feature(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    countries110m as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (countries110m as any).objects.countries,
  ) as unknown as GeoJSON.FeatureCollection,
);
const COUNTRY_ANCHORS = new Map(COUNTRY_INDEX.map((c) => [c.name, c.anchor] as const));

function ringContains(ring: GeoJSON.Position[], lng: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]?.[0] ?? 0;
    const yi = ring[i]?.[1] ?? 0;
    const xj = ring[j]?.[0] ?? 0;
    const yj = ring[j]?.[1] ?? 0;
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function polyContains(poly: GeoJSON.Position[][], lng: number, lat: number): boolean {
  if (!poly[0] || !ringContains(poly[0], lng, lat)) return false;
  for (let k = 1; k < poly.length; k++) if (ringContains(poly[k]!, lng, lat)) return false; // hole
  return true;
}
const countryCache = new Map<string, string | null>();
function countryOfPoint(lng: number, lat: number): string | null {
  const key = `${lng.toFixed(2)},${lat.toFixed(2)}`;
  const cached = countryCache.get(key);
  if (cached !== undefined) return cached;
  let found: string | null = null;
  for (const c of COUNTRY_INDEX) {
    const [a, b, cc, d] = c.bbox;
    if (lng < a || lng > cc || lat < b || lat > d) continue;
    if (c.polys.some((poly) => polyContains(poly, lng, lat))) {
      found = c.name;
      break;
    }
  }
  countryCache.set(key, found);
  return found;
}

/** Country names (sorted) — for the panel's country picker. */
export const COUNTRY_NAMES: string[] = COUNTRIES.features
  .map((f) => String(f.properties?.name ?? ''))
  .filter(Boolean)
  .sort((a, b) => a.localeCompare(b));

function featureBounds(f: GeoJSON.Feature): maplibregl.LngLatBounds {
  const b = new maplibregl.LngLatBounds();
  const walk = (coords: unknown): void => {
    if (Array.isArray(coords) && typeof coords[0] === 'number') {
      b.extend(coords as [number, number]);
    } else if (Array.isArray(coords)) {
      for (const c of coords) walk(c);
    }
  };
  if (f.geometry && 'coordinates' in f.geometry) walk(f.geometry.coordinates);
  return b;
}

function findCountry(name: string): GeoJSON.Feature | undefined {
  return COUNTRIES.features.find(
    (f) => String(f.properties?.name).toLowerCase() === name.toLowerCase(),
  );
}

/** Tints the base map towards the editorial palette (sage / cream). */
function applyEditorialPaint(map: maplibregl.Map): void {
  for (const layer of map.getStyle().layers ?? []) {
    const id = layer.id.toLowerCase();
    if (layer.type === 'background') {
      map.setPaintProperty(layer.id, 'background-color', PAPER);
    } else if (
      layer.type === 'fill' &&
      (id.includes('water') || id.includes('sea') || id.includes('ocean'))
    ) {
      map.setPaintProperty(layer.id, 'fill-color', '#dbe7e1');
    } else if (layer.type === 'line' && id.includes('water')) {
      map.setPaintProperty(layer.id, 'line-color', '#cadbd3');
    }
  }
}

/** Groups the events by place (key = name) → a single marker with an article count. */
interface PlaceGroup {
  name: string;
  lat: number;
  lng: number;
  granularity: string | null;
  items: MapMarkerItem[];
}
function groupByPlace(items: MapMarkerItem[]): PlaceGroup[] {
  const map = new Map<string, PlaceGroup>();
  for (const item of items) {
    for (const p of item.places) {
      const key = p.name.trim().toLowerCase();
      if (!key) continue;
      const g = map.get(key);
      if (g) {
        if (!g.items.some((it) => it.id === item.id)) g.items.push(item);
      } else {
        map.set(key, {
          name: p.name,
          lat: p.lat,
          lng: p.lng,
          granularity: p.granularity ?? null,
          items: [item],
        });
      }
    }
  }
  return [...map.values()];
}

/** Aggregates the events by COUNTRY (point-in-polygon) → country markers (low zoom). */
interface CountryGroup {
  name: string;
  lat: number;
  lng: number;
  count: number;
  sample: MapMarkerItem;
}
function groupByCountry(items: MapMarkerItem[]): CountryGroup[] {
  const agg = new Map<
    string,
    { ids: Set<string>; latSum: number; lngSum: number; n: number; sample: MapMarkerItem }
  >();
  for (const item of items) {
    const inCountries = new Set<string>();
    for (const p of item.places) {
      const c = countryOfPoint(p.lng, p.lat);
      if (!c) continue;
      inCountries.add(c);
      let a = agg.get(c);
      if (!a) {
        a = { ids: new Set(), latSum: 0, lngSum: 0, n: 0, sample: item };
        agg.set(c, a);
      }
      a.latSum += p.lat;
      a.lngSum += p.lng;
      a.n += 1;
    }
    for (const c of inCountries) agg.get(c)!.ids.add(item.id);
  }
  return [...agg.entries()].map(([name, a]) => {
    // Stable anchor (main territory); falls back to the mean of the places.
    const anchor = COUNTRY_ANCHORS.get(name);
    return {
      name,
      lat: anchor ? anchor[1] : a.latSum / a.n,
      lng: anchor ? anchor[0] : a.lngSum / a.n,
      count: a.ids.size,
      sample: a.sample,
    };
  });
}

/** Style of a circular marker (city/country, selected or not). */
function styleCircle(
  circle: HTMLDivElement,
  opts: { variant: 'city' | 'country'; selected: boolean },
): void {
  const { variant, selected } = opts;
  const size = variant === 'country' ? 30 : 24;
  const base = `min-width:${size}px;height:${size}px;padding:0 7px;border-radius:999px;display:flex;align-items:center;justify-content:center;font:600 ${variant === 'country' ? 12 : 11}px/1 ${typography.sans}`;
  if (selected) {
    // Selected (city or country) → solid brick + halo.
    circle.style.cssText = `${base};background:${PRIMARY};border:1.5px solid ${PRIMARY};color:#fff;box-shadow:0 1px 5px rgba(39,59,45,.28),0 0 0 4px rgba(37,99,235,0.25)`;
  } else if (variant === 'country') {
    // Country → light tint (terracotta), between cream and brick.
    circle.style.cssText = `${base};background:${COUNTRY_FILL};border:1.5px solid ${COUNTRY_BORDER};color:${COUNTRY_TEXT};box-shadow:0 1px 5px rgba(39,59,45,.18)`;
  } else {
    // City → cream + brick border.
    circle.style.cssText = `${base};background:${PAPER};border:1.4px solid ${PRIMARY};color:${PRIMARY};box-shadow:0 1px 4px rgba(39,59,45,.18)`;
  }
}

export const MapPanel = ({
  items,
  focusCountry,
  selectedPlace,
  focusPlace,
  onCountrySelect,
  onPlaceSelect,
  onBoundsChange,
}: {
  items: MapMarkerItem[];
  focusCountry?: string | null;
  selectedPlace?: string | null;
  focusPlace?: { lat: number; lng: number } | null;
  onCountrySelect?: (country: string | null) => void;
  onPlaceSelect?: (place: string) => void;
  onBoundsChange?: (bbox: BBox | null) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | undefined>(undefined);
  // Aggregation mode by zoom: 'country' (low) or 'place' (high).
  const [mode, setMode] = useState<'country' | 'place'>('country');

  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;
  const onCountrySelectRef = useRef(onCountrySelect);
  onCountrySelectRef.current = onCountrySelect;
  const onPlaceSelectRef = useRef(onPlaceSelect);
  onPlaceSelectRef.current = onPlaceSelect;
  const onBoundsChangeRef = useRef(onBoundsChange);
  onBoundsChangeRef.current = onBoundsChange;

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      attributionControl: false,
      maplibreLogo: false,
      renderWorldCopies: false,
      center: [0, 0],
      zoom: 1.5,
      minZoom: 1.8,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-left');

    // The map sits in a flex container (height depends on the header): its
    // size changes are followed to resize the WebGL canvas.
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(containerRef.current);

    const updateMode = () => setMode(map.getZoom() < COUNTRY_MODE_MAXZOOM ? 'country' : 'place');
    map.on('zoomend', updateMode);

    const emitBounds = () => {
      const lngLatBounds = map.getBounds();
      if (map.getZoom() < WORLD_ZOOM_MAX) {
        onBoundsChangeRef.current?.(null);
        return;
      }
      onBoundsChangeRef.current?.({
        minLng: lngLatBounds.getWest(),
        minLat: lngLatBounds.getSouth(),
        maxLng: lngLatBounds.getEast(),
        maxLat: lngLatBounds.getNorth(),
      });
    };

    map.on('load', () => {
      applyEditorialPaint(map);
      // Labels: countries/continents only (clean map, no cities).
      for (const layer of map.getStyle().layers ?? []) {
        if (layer.type !== 'symbol') continue;
        const id = layer.id.toLowerCase();
        if (!id.includes('country') && !id.includes('continent')) {
          map.setLayoutProperty(layer.id, 'visibility', 'none');
        }
      }
      // Clickable countries + highlight of the focused country.
      map.addSource('countries', { type: 'geojson', data: COUNTRIES });
      map.addLayer({
        id: 'country-fills',
        type: 'fill',
        source: 'countries',
        paint: { 'fill-color': PRIMARY, 'fill-opacity': 0.03 },
      });
      map.addLayer({
        id: 'country-selected',
        type: 'fill',
        source: 'countries',
        paint: { 'fill-color': PRIMARY, 'fill-opacity': 0.1 },
        filter: ['==', ['get', 'name'], '__none__'],
      });

      // Map click: on a country → selects it; elsewhere (ocean) → deselects.
      // Clicks that landed on a marker are ignored (they open the popup).
      map.on('click', (e) => {
        const target = e.originalEvent.target;
        if (target instanceof Element && target.closest('.lc-marker')) return;
        const feats = map.queryRenderedFeatures(e.point, { layers: ['country-fills'] });
        const name = feats[0]?.properties?.name;
        onCountrySelectRef.current?.(typeof name === 'string' ? name : null);
      });
      map.on('mouseenter', 'country-fills', () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', 'country-fills', () => (map.getCanvas().style.cursor = ''));

      emitBounds();
    });

    map.on('moveend', emitBounds);
    mapRef.current = map;
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = undefined;
    };
  }, []);

  // News markers — grouped by COUNTRY (low zoom) or by PLACE (high zoom).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers: maplibregl.Marker[] = [];

    const mkEl = (count: number, name: string, variant: 'city' | 'country', selected: boolean) => {
      const el = document.createElement('div');
      el.className = 'lc-marker';
      el.style.cssText = 'cursor:pointer';
      // On hover, the marker is brought to the front so that its label
      // ALWAYS goes above the other markers (otherwise it is hidden).
      el.addEventListener('mouseenter', () => (el.style.zIndex = '3'));
      el.addEventListener('mouseleave', () => (el.style.zIndex = ''));
      const circle = document.createElement('div');
      circle.className = 'lc-dot';
      circle.textContent = String(count);
      styleCircle(circle, { variant, selected });
      el.appendChild(circle);
      // Place label, shown on hover (CSS `.lc-marker:hover .lc-label`).
      const label = document.createElement('div');
      label.className = 'lc-label';
      label.textContent = name;
      el.appendChild(label);
      return el;
    };

    if (mode === 'country') {
      // Country markers: actual article count of the country (consistent with the country filter).
      for (const group of groupByCountry(items)) {
        const el = mkEl(group.count, group.name, 'country', group.name === focusCountry);
        const marker = new maplibregl.Marker({ element: el }).setLngLat([group.lng, group.lat]);
        if (group.count === 1) {
          // A single news item → the item's popup (no country selection).
          marker.setPopup(
            new maplibregl.Popup({
              offset: 18,
              maxWidth: '340px',
              className: 'lc-popup',
            }).setDOMContent(makePopup(group.name, group.sample)),
          );
        } else {
          const countryName = group.name;
          el.addEventListener('click', () => onCountrySelectRef.current?.(countryName));
        }
        marker.addTo(map);
        markers.push(marker);
      }
    } else {
      // Place markers: only COUNTRY-granularity places are "solid";
      // cities AND regions (e.g. Burgundy) get the city style (cream).
      for (const group of groupByPlace(items)) {
        const count = group.items.length;
        const rep = group.items[0];
        if (!rep) continue;
        const isCountryLevel = group.granularity === 'COUNTRY';
        const el = mkEl(
          count,
          group.name,
          isCountryLevel ? 'country' : 'city',
          group.name === selectedPlace,
        );

        const marker = new maplibregl.Marker({ element: el }).setLngLat([group.lng, group.lat]);
        if (count === 1) {
          marker.setPopup(
            new maplibregl.Popup({
              offset: 18,
              maxWidth: '340px',
              className: 'lc-popup',
            }).setDOMContent(makePopup(group.name, rep)),
          );
        } else {
          const placeName = group.name;
          el.addEventListener('click', () => onPlaceSelectRef.current?.(placeName));
        }
        marker.addTo(map);
        markers.push(marker);
      }
    }
    return () => markers.forEach((m) => m.remove());
  }, [items, mode, selectedPlace, focusCountry]);

  // Focus: country (zooms on it), otherwise a precise place (flies to it), otherwise the world.
  const focusPlaceKey = focusPlace ? `${focusPlace.lng},${focusPlace.lat}` : '';
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      if (map.getLayer('country-selected')) {
        map.setFilter('country-selected', ['==', ['get', 'name'], focusCountry ?? '__none__']);
      }
      if (focusCountry) {
        const f = findCountry(focusCountry);
        if (f) map.fitBounds(featureBounds(f), { padding: 60, maxZoom: 6, duration: 700 });
      } else if (focusPlace) {
        map.flyTo({ center: [focusPlace.lng, focusPlace.lat], zoom: 5.5, duration: 900 });
      } else {
        map.easeTo({ center: WORLD.center, zoom: WORLD.zoom, duration: 600 });
      }
    };
    if (map.isStyleLoaded() && map.getLayer('country-selected')) apply();
    else map.once('idle', apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusCountry, focusPlaceKey]);

  // Fills its parent (relatively positioned) — robust whatever the
  // header height (the parent gets its height from the flex layout).
  return (
    <Box
      style={{
        position: 'absolute',
        inset: 0,
        background: semanticColors.mapBg,
      }}
    >
      <div ref={containerRef} style={{ position: 'absolute', inset: 0 }} />
    </Box>
  );

  /** Small editorial preview popup (1 article at this place). */
  function makePopup(place: string, item: MapMarkerItem): HTMLElement {
    const el = document.createElement('div');
    el.style.cssText = `font-family:${typography.sans};display:flex;flex-direction:column;gap:12px;padding:4px 2px`;

    const eyebrow = document.createElement('div');
    eyebrow.textContent = i18n.t('popup.oneArticle', { place: place.toUpperCase() });
    eyebrow.style.cssText = `font:600 10px/1 ${typography.sans};letter-spacing:.04em;color:${PRIMARY}`;
    el.appendChild(eyebrow);

    const title = document.createElement('a');
    title.href = `/event/${item.id}`;
    title.textContent = item.title;
    title.style.cssText = `font-family:${typography.serif};font-weight:500;font-size:19px;line-height:1.15;color:${INK};text-decoration:none`;
    title.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigateRef.current(`/event/${item.id}`, { state: { background: locationRef.current } });
    });
    el.appendChild(title);

    if (item.summary) {
      const p = document.createElement('p');
      const s = item.summary.trim();
      p.textContent = s.length > 150 ? `${s.slice(0, 150)}…` : s;
      p.style.cssText = `margin:0;font:400 12px/1.4 ${typography.sans};color:${MUTED}`;
      el.appendChild(p);
    }

    const sep = document.createElement('div');
    sep.style.cssText = `height:1px;background:${BORDER}`;
    el.appendChild(sep);

    const more = document.createElement('a');
    more.href = `/event/${item.id}`;
    more.textContent = i18n.t('popup.readArticle');
    more.style.cssText = `font:600 11px/1 ${typography.sans};color:${PRIMARY};text-decoration:none`;
    more.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigateRef.current(`/event/${item.id}`, { state: { background: locationRef.current } });
    });
    el.appendChild(more);

    return el;
  }
};
