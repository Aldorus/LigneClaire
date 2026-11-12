export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = {
  [_ in K]?: never;
};
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  DateTime: { input: string; output: string };
  JSON: { input: unknown; output: unknown };
};

/** AI usage policy declared by the newsroom (BR-013). */
export type AiPolicy = 'ASSISTED' | 'GENERATED' | 'NONE' | 'UNDECLARED';

/** Editorial nature: corroboration only applies to news (BR-011). */
export type CoverageType = 'FEATURE' | 'NEWS';

export type CreateFluxInput = {
  config: Scalars['JSON']['input'];
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  kind: FluxKind;
  name: Scalars['String']['input'];
  schedule: Scalars['String']['input'];
  sourceId?: InputMaybe<Scalars['ID']['input']>;
};

export type Event = {
  __typename?: 'Event';
  /** Number of coverages (sources) of this event. */
  coverageCount: Scalars['Int']['output'];
  coverages: Array<EventSource>;
  createdAt: Scalars['DateTime']['output'];
  dominantMediaType: MediaType;
  entities: Scalars['JSON']['output'];
  firstPublishedAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  lang: Scalars['String']['output'];
  places: Scalars['JSON']['output'];
  summary?: Maybe<Scalars['String']['output']>;
  tags: Array<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type EventFilter = {
  lang?: InputMaybe<Scalars['String']['input']>;
  mediaType?: InputMaybe<MediaType>;
  search?: InputMaybe<Scalars['String']['input']>;
  tag?: InputMaybe<Scalars['String']['input']>;
};

export type EventPage = {
  __typename?: 'EventPage';
  nodes: Array<Event>;
  totalCount: Scalars['Int']['output'];
};

export type EventSource = {
  __typename?: 'EventSource';
  flux: Flux;
  id: Scalars['ID']['output'];
  mediaType: MediaType;
  publishedAt: Scalars['DateTime']['output'];
  /** PRIMARY = original wire story, REPOST = repost (BR-001). */
  role: EventSourceRole;
  source: Source;
  summary?: Maybe<Scalars['String']['output']>;
  /** Title as published by this source. */
  title: Scalars['String']['output'];
  url: Scalars['String']['output'];
};

export type EventSourceRole = 'MENTION' | 'PRIMARY' | 'REPOST';

export type Flux = {
  __typename?: 'Flux';
  /** Kind-specific config (RSS: url; GDELT: query; …). Validated by one Zod schema per kind. */
  config: Scalars['JSON']['output'];
  createdAt: Scalars['DateTime']['output'];
  enabled: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  kind: FluxKind;
  lastError?: Maybe<Scalars['String']['output']>;
  lastRunAt?: Maybe<Scalars['DateTime']['output']>;
  lastSuccessAt?: Maybe<Scalars['DateTime']['output']>;
  name: Scalars['String']['output'];
  nextRunAt?: Maybe<Scalars['DateTime']['output']>;
  recentRuns: Array<FluxRun>;
  schedule: Scalars['String']['output'];
  source?: Maybe<Source>;
  stats: FluxStats;
  status: FluxStatus;
  updatedAt: Scalars['DateTime']['output'];
};

export type FluxRecentRunsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type FluxKind = 'API' | 'GDELT' | 'HTML_SCRAPE' | 'PODCAST_RSS' | 'RSS' | 'YOUTUBE';

export type FluxRun = {
  __typename?: 'FluxRun';
  error?: Maybe<Scalars['String']['output']>;
  eventsCreated: Scalars['Int']['output'];
  eventsUpdated: Scalars['Int']['output'];
  fetchedCount: Scalars['Int']['output'];
  finishedAt?: Maybe<Scalars['DateTime']['output']>;
  flux: Flux;
  id: Scalars['ID']['output'];
  /** Already-known entries, skipped (neither created nor updated). */
  skippedCount: Scalars['Int']['output'];
  startedAt: Scalars['DateTime']['output'];
  status: FluxRunStatus;
  trigger: RunTrigger;
};

export type FluxRunFilter = {
  fluxId?: InputMaybe<Scalars['ID']['input']>;
  status?: InputMaybe<FluxRunStatus>;
  trigger?: InputMaybe<RunTrigger>;
};

export type FluxRunPage = {
  __typename?: 'FluxRunPage';
  nodes: Array<FluxRun>;
  totalCount: Scalars['Int']['output'];
};

export type FluxRunStatus = 'ERROR' | 'PARTIAL' | 'SUCCESS';

export type FluxStats = {
  __typename?: 'FluxStats';
  eventsProduced: Scalars['Int']['output'];
  lastFetchedCount?: Maybe<Scalars['Int']['output']>;
  totalRuns: Scalars['Int']['output'];
};

export type FluxStatus = 'DISABLED' | 'ERROR' | 'IDLE' | 'RUNNING';

/** One step of a trace (span or LLM generation). */
export type LlmObservation = {
  __typename?: 'LlmObservation';
  id: Scalars['ID']['output'];
  /** Input (truncated beyond a certain size). */
  input?: Maybe<Scalars['JSON']['output']>;
  inputTokens?: Maybe<Scalars['Int']['output']>;
  /** Latency (seconds). */
  latency?: Maybe<Scalars['Float']['output']>;
  /** DEFAULT, DEBUG, WARNING or ERROR. */
  level: Scalars['String']['output'];
  model?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  /** Output (truncated beyond a certain size). */
  output?: Maybe<Scalars['JSON']['output']>;
  outputTokens?: Maybe<Scalars['Int']['output']>;
  startTime: Scalars['DateTime']['output'];
  statusMessage?: Maybe<Scalars['String']['output']>;
  totalCost?: Maybe<Scalars['Float']['output']>;
  type: Scalars['String']['output'];
};

/** An LLM trace (one pipeline agent call), read from Langfuse. */
export type LlmTrace = {
  __typename?: 'LlmTrace';
  /** Originating agent (tag `agent:<id>`), e.g. claim-extractor. */
  agent?: Maybe<Scalars['String']['output']>;
  /** Pipeline flux that originated the call, if known. */
  fluxId?: Maybe<Scalars['ID']['output']>;
  id: Scalars['ID']['output'];
  /** Total latency (seconds). */
  latency?: Maybe<Scalars['Float']['output']>;
  name?: Maybe<Scalars['String']['output']>;
  timestamp: Scalars['DateTime']['output'];
  /** Estimated total cost (USD). */
  totalCost?: Maybe<Scalars['Float']['output']>;
  /** Link to the trace in the Langfuse UI. */
  url?: Maybe<Scalars['String']['output']>;
};

export type LlmTraceDetail = {
  __typename?: 'LlmTraceDetail';
  input?: Maybe<Scalars['JSON']['output']>;
  observations: Array<LlmObservation>;
  output?: Maybe<Scalars['JSON']['output']>;
  trace: LlmTrace;
};

export type LlmTraceFilter = {
  /** Agent id, e.g. claim-extractor. */
  agent?: InputMaybe<Scalars['String']['input']>;
  fluxId?: InputMaybe<Scalars['ID']['input']>;
};

export type LlmTracePage = {
  __typename?: 'LlmTracePage';
  /** Langfuse is configured on the aggregator (keys present). */
  configured: Scalars['Boolean']['output'];
  nodes: Array<LlmTrace>;
  totalCount: Scalars['Int']['output'];
};

/** LLM usage summary over the last 24 h. */
export type LlmUsage = {
  __typename?: 'LlmUsage';
  configured: Scalars['Boolean']['output'];
  /** True if the cost only covers part of the traces (read cap). */
  costIsPartial: Scalars['Boolean']['output'];
  /** Cumulative cost (USD) of the traces read. */
  costLast24h: Scalars['Float']['output'];
  tracesLast24h: Scalars['Int']['output'];
};

export type MediaType = 'ARTICLE' | 'AUDIO' | 'DOCUMENT' | 'SOCIAL' | 'VIDEO';

export type Mutation = {
  __typename?: 'Mutation';
  /** Removes the manual adjustment: the computed score (BR-011) takes over again. */
  clearSourceScoreOverride: Source;
  createFlux: Flux;
  /** Resets a flux's ingestion: deletes its events/coverages/runs and resets its state. ADMIN only (destructive action). */
  resetFluxIngestion: ResetResult;
  /** Manual trigger (trigger = MANUAL). Emits flux/run.requested. */
  runFluxNow: FluxRun;
  setFluxEnabled: Flux;
  /** Manual override of a source's system score (with audit trail) — admin. */
  setSourceSystemScore: Source;
  updateFlux: Flux;
  /** Replaces the reliability configuration (ADMIN), then recomputes the scores. */
  updateReliabilityConfig: Scalars['JSON']['output'];
  /** Editorial profile of a source: nature (news / feature) and declared AI policy. */
  updateSourceProfile: Source;
};

export type MutationClearSourceScoreOverrideArgs = {
  id: Scalars['ID']['input'];
};

export type MutationCreateFluxArgs = {
  input: CreateFluxInput;
};

export type MutationResetFluxIngestionArgs = {
  id: Scalars['ID']['input'];
};

export type MutationRunFluxNowArgs = {
  id: Scalars['ID']['input'];
};

export type MutationSetFluxEnabledArgs = {
  enabled: Scalars['Boolean']['input'];
  id: Scalars['ID']['input'];
};

export type MutationSetSourceSystemScoreArgs = {
  id: Scalars['ID']['input'];
  reason?: InputMaybe<Scalars['String']['input']>;
  score: Scalars['Float']['input'];
};

export type MutationUpdateFluxArgs = {
  id: Scalars['ID']['input'];
  input: UpdateFluxInput;
};

export type MutationUpdateReliabilityConfigArgs = {
  config: Scalars['JSON']['input'];
};

export type MutationUpdateSourceProfileArgs = {
  id: Scalars['ID']['input'];
  input: UpdateSourceProfileInput;
};

export type PageInput = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
};

/** Pipeline health (admin dashboard). */
export type PipelineHealth = {
  __typename?: 'PipelineHealth';
  activeFluxCount: Scalars['Int']['output'];
  errorRateLast24h: Scalars['Float']['output'];
  eventsCreatedLast24h: Scalars['Int']['output'];
  eventsUpdatedLast24h: Scalars['Int']['output'];
  recentErrors: Array<FluxRun>;
  runsLast24h: Scalars['Int']['output'];
};

export type Query = {
  __typename?: 'Query';
  event?: Maybe<Event>;
  events: EventPage;
  flux?: Maybe<Flux>;
  fluxRuns: FluxRunPage;
  fluxes: Array<Flux>;
  /** Details of an LLM trace (steps, models, tokens, inputs/outputs). */
  llmTrace?: Maybe<LlmTraceDetail>;
  /** LLM traces (Langfuse), most recent first. */
  llmTraces: LlmTracePage;
  /** LLM cost and volume over the last 24 h. */
  llmUsage: LlmUsage;
  /** Current user (null if not authenticated). */
  me?: Maybe<Viewer>;
  pipelineHealth: PipelineHealth;
  /** Effective configuration of the reliability computation (BR-011/012), defaults included. */
  reliabilityConfig: Scalars['JSON']['output'];
  source?: Maybe<Source>;
  sources: Array<Source>;
};

export type QueryEventArgs = {
  id: Scalars['ID']['input'];
};

export type QueryEventsArgs = {
  filter?: InputMaybe<EventFilter>;
  page?: InputMaybe<PageInput>;
};

export type QueryFluxArgs = {
  id: Scalars['ID']['input'];
};

export type QueryFluxRunsArgs = {
  filter?: InputMaybe<FluxRunFilter>;
  page?: InputMaybe<PageInput>;
};

export type QueryFluxesArgs = {
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  kind?: InputMaybe<FluxKind>;
};

export type QueryLlmTraceArgs = {
  id: Scalars['ID']['input'];
};

export type QueryLlmTracesArgs = {
  filter?: InputMaybe<LlmTraceFilter>;
  page?: InputMaybe<PageInput>;
};

export type QuerySourceArgs = {
  id: Scalars['ID']['input'];
};

export type QuerySourcesArgs = {
  kind?: InputMaybe<SourceKind>;
  search?: InputMaybe<Scalars['String']['input']>;
};

/** Result of an ingestion reset (deleted counters). */
export type ResetResult = {
  __typename?: 'ResetResult';
  deletedCoverages: Scalars['Int']['output'];
  deletedEvents: Scalars['Int']['output'];
  deletedRuns: Scalars['Int']['output'];
  flux: Flux;
};

/** RBAC role of the user (Architecture §8). */
export type Role = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export type RunTrigger = 'MANUAL' | 'SCHEDULED';

export type Source = {
  __typename?: 'Source';
  /** AI policy declared by the newsroom (BR-013). */
  aiPolicy: AiPolicy;
  /** Link to the AI policy published by the newsroom. */
  aiPolicyUrl?: Maybe<Scalars['String']['output']>;
  country?: Maybe<Scalars['String']['output']>;
  /** News (corroboration applies) or feature / culture. */
  coverageType: CoverageType;
  createdAt: Scalars['DateTime']['output'];
  defaultLang?: Maybe<Scalars['String']['output']>;
  domain: Scalars['String']['output'];
  /** Number of events covered by this source (admin list). */
  eventCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  kind: SourceKind;
  name: Scalars['String']['output'];
  /** "Why this score" factors (BR-011): { factors, confidence, articles, computedAt, manualOverride? }. */
  scoreFactors?: Maybe<Scalars['JSON']['output']>;
  /** System reliability score (0..1). A WIRE source always wins — BR-001. */
  systemScore?: Maybe<Scalars['Float']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};

export type SourceKind = 'INSTITUTION' | 'PLATFORM' | 'PUBLISHER' | 'WIRE';

export type UpdateFluxInput = {
  config?: InputMaybe<Scalars['JSON']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  schedule?: InputMaybe<Scalars['String']['input']>;
  sourceId?: InputMaybe<Scalars['ID']['input']>;
};

export type UpdateSourceProfileInput = {
  aiPolicy?: InputMaybe<AiPolicy>;
  /** Link to the AI policy; empty string to clear it. */
  aiPolicyUrl?: InputMaybe<Scalars['String']['input']>;
  coverageType?: InputMaybe<CoverageType>;
};

/** Current user (null if anonymous). */
export type Viewer = {
  __typename?: 'Viewer';
  email: Scalars['String']['output'];
  name?: Maybe<Scalars['String']['output']>;
  role: Role;
};
