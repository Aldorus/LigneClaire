/**
 * Ligne Claire's shared domain types.
 *
 * Source of truth for the business enumerations, reused by the backends
 * (`aggregator`, `core`), the Zod schemas and the GraphQL contract.
 * See "Aggregator spec" (data model) and "Technical architecture".
 */

/** Format of a media item / coverage. */
export const MEDIA_TYPES = ['ARTICLE', 'VIDEO', 'AUDIO', 'SOCIAL', 'DOCUMENT'] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

/** Nature of a source (publisher). A `WIRE` source always wins — see BR-001. */
export const SOURCE_KINDS = ['PUBLISHER', 'WIRE', 'PLATFORM', 'INSTITUTION'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/** Configurable ingestion channel type (`Flux`). MVP scope: RSS, GDELT, YOUTUBE, PODCAST_RSS. */
export const FLUX_KINDS = ['RSS', 'GDELT', 'YOUTUBE', 'PODCAST_RSS', 'API', 'HTML_SCRAPE'] as const;
export type FluxKind = (typeof FLUX_KINDS)[number];

/** Current state of a `Flux` (denormalized summary of the last run). */
export const FLUX_STATUSES = ['IDLE', 'RUNNING', 'ERROR', 'DISABLED'] as const;
export type FluxStatus = (typeof FLUX_STATUSES)[number];

/** Result of a flux execution (`FluxRun`). */
export const FLUX_RUN_STATUSES = ['SUCCESS', 'PARTIAL', 'ERROR'] as const;
export type FluxRunStatus = (typeof FLUX_RUN_STATUSES)[number];

/** What triggered a run. */
export const RUN_TRIGGERS = ['SCHEDULED', 'MANUAL'] as const;
export type RunTrigger = (typeof RUN_TRIGGERS)[number];

/** Role of a coverage (`EventSource`) on an event — see BR-001. */
export const EVENT_SOURCE_ROLES = ['PRIMARY', 'REPOST', 'MENTION'] as const;
export type EventSourceRole = (typeof EVENT_SOURCE_ROLES)[number];

/** Granularity of a geolocated place. */
export const PLACE_GRANULARITIES = ['COUNTRY', 'REGION', 'CITY'] as const;
export type PlaceGranularity = (typeof PLACE_GRANULARITIES)[number];

/**
 * Editorial section of an event — assigned by the classification agent
 * at ingestion (only one per event). Drives the home page categories.
 */
export const EVENT_CATEGORIES = [
  'INTERNATIONAL',
  'POLITIQUE',
  'ECONOMIE',
  'SOCIETE',
  'SCIENCES_TECH',
  'CULTURE',
  'SPORTS',
  'SANTE',
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export * from './flux-config.js';

/** Editorial nature of a source: corroboration only applies to news (BR-011). */
export const COVERAGE_TYPES = ['NEWS', 'FEATURE'] as const;
export type CoverageType = (typeof COVERAGE_TYPES)[number];

/** AI usage policy declared by a newsroom (BR-013). */
export const AI_POLICIES = ['UNDECLARED', 'NONE', 'ASSISTED', 'GENERATED'] as const;
export type AiPolicy = (typeof AI_POLICIES)[number];

export * from './reliability.js';
