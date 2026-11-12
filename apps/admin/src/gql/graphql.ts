/* eslint-disable */
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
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

export type MeQueryVariables = Exact<{ [key: string]: never }>;

export type MeQuery = {
  __typename?: 'Query';
  me?: { __typename?: 'Viewer'; email: string; name?: string | null; role: Role } | null;
};

export type DashboardQueryVariables = Exact<{ [key: string]: never }>;

export type DashboardQuery = {
  __typename?: 'Query';
  pipelineHealth: {
    __typename?: 'PipelineHealth';
    activeFluxCount: number;
    runsLast24h: number;
    errorRateLast24h: number;
    eventsCreatedLast24h: number;
    eventsUpdatedLast24h: number;
    recentErrors: Array<{
      __typename?: 'FluxRun';
      id: string;
      startedAt: string;
      error?: string | null;
      flux: { __typename?: 'Flux'; id: string; name: string };
    }>;
  };
};

export type DashboardLlmUsageQueryVariables = Exact<{ [key: string]: never }>;

export type DashboardLlmUsageQuery = {
  __typename?: 'Query';
  llmUsage: {
    __typename?: 'LlmUsage';
    configured: boolean;
    tracesLast24h: number;
    costLast24h: number;
    costIsPartial: boolean;
  };
};

export type EventQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type EventQuery = {
  __typename?: 'Query';
  event?: {
    __typename?: 'Event';
    id: string;
    title: string;
    summary?: string | null;
    dominantMediaType: MediaType;
    lang: string;
    firstPublishedAt: string;
    tags: Array<string>;
    coverages: Array<{
      __typename?: 'EventSource';
      id: string;
      role: EventSourceRole;
      url: string;
      title: string;
      publishedAt: string;
      source: { __typename?: 'Source'; id: string; name: string; kind: SourceKind };
    }>;
  } | null;
};

export type EventsQueryVariables = Exact<{
  page?: InputMaybe<PageInput>;
  filter?: InputMaybe<EventFilter>;
}>;

export type EventsQuery = {
  __typename?: 'Query';
  events: {
    __typename?: 'EventPage';
    totalCount: number;
    nodes: Array<{
      __typename?: 'Event';
      id: string;
      title: string;
      dominantMediaType: MediaType;
      lang: string;
      firstPublishedAt: string;
      coverageCount: number;
      tags: Array<string>;
    }>;
  };
};

export type FluxQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type FluxQuery = {
  __typename?: 'Query';
  flux?: {
    __typename?: 'Flux';
    id: string;
    name: string;
    kind: FluxKind;
    schedule: string;
    enabled: boolean;
    status: FluxStatus;
    lastRunAt?: string | null;
    lastSuccessAt?: string | null;
    nextRunAt?: string | null;
    lastError?: string | null;
    config: unknown;
    source?: { __typename?: 'Source'; id: string; name: string } | null;
    recentRuns: Array<{
      __typename?: 'FluxRun';
      id: string;
      startedAt: string;
      finishedAt?: string | null;
      status: FluxRunStatus;
      fetchedCount: number;
      eventsCreated: number;
      eventsUpdated: number;
      skippedCount: number;
      trigger: RunTrigger;
      error?: string | null;
    }>;
  } | null;
};

export type SetFluxEnabledFromDetailMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  enabled: Scalars['Boolean']['input'];
}>;

export type SetFluxEnabledFromDetailMutation = {
  __typename?: 'Mutation';
  setFluxEnabled: { __typename?: 'Flux'; id: string; enabled: boolean; status: FluxStatus };
};

export type RunFluxNowFromDetailMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type RunFluxNowFromDetailMutation = {
  __typename?: 'Mutation';
  runFluxNow: {
    __typename?: 'FluxRun';
    id: string;
    status: FluxRunStatus;
    fetchedCount: number;
    eventsCreated: number;
    skippedCount: number;
  };
};

export type ResetFluxIngestionMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type ResetFluxIngestionMutation = {
  __typename?: 'Mutation';
  resetFluxIngestion: {
    __typename?: 'ResetResult';
    deletedEvents: number;
    deletedCoverages: number;
    deletedRuns: number;
    flux: { __typename?: 'Flux'; id: string; status: FluxStatus };
  };
};

export type FluxListQueryVariables = Exact<{ [key: string]: never }>;

export type FluxListQuery = {
  __typename?: 'Query';
  fluxes: Array<{
    __typename?: 'Flux';
    id: string;
    name: string;
    kind: FluxKind;
    enabled: boolean;
    status: FluxStatus;
    lastRunAt?: string | null;
    lastError?: string | null;
    stats: { __typename?: 'FluxStats'; totalRuns: number; eventsProduced: number };
  }>;
};

export type SetFluxEnabledMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  enabled: Scalars['Boolean']['input'];
}>;

export type SetFluxEnabledMutation = {
  __typename?: 'Mutation';
  setFluxEnabled: { __typename?: 'Flux'; id: string; enabled: boolean; status: FluxStatus };
};

export type RunFluxNowMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type RunFluxNowMutation = {
  __typename?: 'Mutation';
  runFluxNow: {
    __typename?: 'FluxRun';
    id: string;
    status: FluxRunStatus;
    fetchedCount: number;
    eventsCreated: number;
    skippedCount: number;
  };
};

export type CreateFluxMutationVariables = Exact<{
  input: CreateFluxInput;
}>;

export type CreateFluxMutation = {
  __typename?: 'Mutation';
  createFlux: { __typename?: 'Flux'; id: string; name: string };
};

export type LlmTraceQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type LlmTraceQuery = {
  __typename?: 'Query';
  llmTrace?: {
    __typename?: 'LlmTraceDetail';
    input?: unknown | null;
    output?: unknown | null;
    trace: {
      __typename?: 'LlmTrace';
      id: string;
      agent?: string | null;
      name?: string | null;
      timestamp: string;
      latency?: number | null;
      totalCost?: number | null;
      fluxId?: string | null;
      url?: string | null;
    };
    observations: Array<{
      __typename?: 'LlmObservation';
      id: string;
      type: string;
      name?: string | null;
      model?: string | null;
      startTime: string;
      latency?: number | null;
      level: string;
      statusMessage?: string | null;
      inputTokens?: number | null;
      outputTokens?: number | null;
      totalCost?: number | null;
      input?: unknown | null;
      output?: unknown | null;
    }>;
  } | null;
};

export type LlmTracesQueryVariables = Exact<{
  page?: InputMaybe<PageInput>;
  filter?: InputMaybe<LlmTraceFilter>;
}>;

export type LlmTracesQuery = {
  __typename?: 'Query';
  llmTraces: {
    __typename?: 'LlmTracePage';
    configured: boolean;
    totalCount: number;
    nodes: Array<{
      __typename?: 'LlmTrace';
      id: string;
      agent?: string | null;
      name?: string | null;
      timestamp: string;
      latency?: number | null;
      totalCost?: number | null;
      fluxId?: string | null;
      url?: string | null;
    }>;
  };
  fluxes: Array<{ __typename?: 'Flux'; id: string; name: string }>;
};

export type RunsQueryVariables = Exact<{
  page?: InputMaybe<PageInput>;
  filter?: InputMaybe<FluxRunFilter>;
}>;

export type RunsQuery = {
  __typename?: 'Query';
  fluxRuns: {
    __typename?: 'FluxRunPage';
    totalCount: number;
    nodes: Array<{
      __typename?: 'FluxRun';
      id: string;
      startedAt: string;
      finishedAt?: string | null;
      status: FluxRunStatus;
      fetchedCount: number;
      eventsCreated: number;
      eventsUpdated: number;
      skippedCount: number;
      trigger: RunTrigger;
      error?: string | null;
      flux: { __typename?: 'Flux'; id: string; name: string };
    }>;
  };
};

export type ReliabilityConfigQueryVariables = Exact<{ [key: string]: never }>;

export type ReliabilityConfigQuery = { __typename?: 'Query'; reliabilityConfig: unknown };

export type UpdateReliabilityConfigMutationVariables = Exact<{
  config: Scalars['JSON']['input'];
}>;

export type UpdateReliabilityConfigMutation = {
  __typename?: 'Mutation';
  updateReliabilityConfig: unknown;
};

export type SourceQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type SourceQuery = {
  __typename?: 'Query';
  source?: {
    __typename?: 'Source';
    id: string;
    name: string;
    domain: string;
    kind: SourceKind;
    country?: string | null;
    defaultLang?: string | null;
    systemScore?: number | null;
    scoreFactors?: unknown | null;
    coverageType: CoverageType;
    aiPolicy: AiPolicy;
    aiPolicyUrl?: string | null;
    eventCount: number;
  } | null;
};

export type SetSourceSystemScoreMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  score: Scalars['Float']['input'];
  reason?: InputMaybe<Scalars['String']['input']>;
}>;

export type SetSourceSystemScoreMutation = {
  __typename?: 'Mutation';
  setSourceSystemScore: {
    __typename?: 'Source';
    id: string;
    systemScore?: number | null;
    scoreFactors?: unknown | null;
  };
};

export type ClearSourceScoreOverrideMutationVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type ClearSourceScoreOverrideMutation = {
  __typename?: 'Mutation';
  clearSourceScoreOverride: {
    __typename?: 'Source';
    id: string;
    systemScore?: number | null;
    scoreFactors?: unknown | null;
  };
};

export type UpdateSourceProfileMutationVariables = Exact<{
  id: Scalars['ID']['input'];
  input: UpdateSourceProfileInput;
}>;

export type UpdateSourceProfileMutation = {
  __typename?: 'Mutation';
  updateSourceProfile: {
    __typename?: 'Source';
    id: string;
    coverageType: CoverageType;
    aiPolicy: AiPolicy;
    aiPolicyUrl?: string | null;
    systemScore?: number | null;
    scoreFactors?: unknown | null;
  };
};

export type SourcesQueryVariables = Exact<{ [key: string]: never }>;

export type SourcesQuery = {
  __typename?: 'Query';
  sources: Array<{
    __typename?: 'Source';
    id: string;
    name: string;
    domain: string;
    kind: SourceKind;
    systemScore?: number | null;
    eventCount: number;
  }>;
};

export const MeDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Me' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'me' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'email' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'role' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<MeQuery, MeQueryVariables>;
export const DashboardDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Dashboard' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'pipelineHealth' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'activeFluxCount' } },
                { kind: 'Field', name: { kind: 'Name', value: 'runsLast24h' } },
                { kind: 'Field', name: { kind: 'Name', value: 'errorRateLast24h' } },
                { kind: 'Field', name: { kind: 'Name', value: 'eventsCreatedLast24h' } },
                { kind: 'Field', name: { kind: 'Name', value: 'eventsUpdatedLast24h' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'recentErrors' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'startedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'error' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'flux' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DashboardQuery, DashboardQueryVariables>;
export const DashboardLlmUsageDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'DashboardLlmUsage' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'llmUsage' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'configured' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tracesLast24h' } },
                { kind: 'Field', name: { kind: 'Name', value: 'costLast24h' } },
                { kind: 'Field', name: { kind: 'Name', value: 'costIsPartial' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<DashboardLlmUsageQuery, DashboardLlmUsageQueryVariables>;
export const EventDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Event' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'event' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                { kind: 'Field', name: { kind: 'Name', value: 'summary' } },
                { kind: 'Field', name: { kind: 'Name', value: 'dominantMediaType' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'firstPublishedAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tags' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'coverages' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'role' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'url' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'publishedAt' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'source' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'kind' } },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<EventQuery, EventQueryVariables>;
export const EventsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Events' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'PageInput' } },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'EventFilter' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'events' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'page' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'dominantMediaType' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'firstPublishedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'coverageCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'tags' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<EventsQuery, EventsQueryVariables>;
export const FluxDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Flux' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'flux' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'kind' } },
                { kind: 'Field', name: { kind: 'Name', value: 'schedule' } },
                { kind: 'Field', name: { kind: 'Name', value: 'enabled' } },
                { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastRunAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastSuccessAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'nextRunAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastError' } },
                { kind: 'Field', name: { kind: 'Name', value: 'config' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'source' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                    ],
                  },
                },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'recentRuns' },
                  arguments: [
                    {
                      kind: 'Argument',
                      name: { kind: 'Name', value: 'limit' },
                      value: { kind: 'IntValue', value: '20' },
                    },
                  ],
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'startedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'finishedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'fetchedCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'eventsCreated' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'eventsUpdated' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'skippedCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'trigger' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'error' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<FluxQuery, FluxQueryVariables>;
export const SetFluxEnabledFromDetailDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'SetFluxEnabledFromDetail' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'enabled' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Boolean' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setFluxEnabled' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'enabled' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'enabled' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'enabled' } },
                { kind: 'Field', name: { kind: 'Name', value: 'status' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  SetFluxEnabledFromDetailMutation,
  SetFluxEnabledFromDetailMutationVariables
>;
export const RunFluxNowFromDetailDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'RunFluxNowFromDetail' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'runFluxNow' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                { kind: 'Field', name: { kind: 'Name', value: 'fetchedCount' } },
                { kind: 'Field', name: { kind: 'Name', value: 'eventsCreated' } },
                { kind: 'Field', name: { kind: 'Name', value: 'skippedCount' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<RunFluxNowFromDetailMutation, RunFluxNowFromDetailMutationVariables>;
export const ResetFluxIngestionDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'ResetFluxIngestion' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'resetFluxIngestion' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'deletedEvents' } },
                { kind: 'Field', name: { kind: 'Name', value: 'deletedCoverages' } },
                { kind: 'Field', name: { kind: 'Name', value: 'deletedRuns' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'flux' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<ResetFluxIngestionMutation, ResetFluxIngestionMutationVariables>;
export const FluxListDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'FluxList' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fluxes' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'kind' } },
                { kind: 'Field', name: { kind: 'Name', value: 'enabled' } },
                { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastRunAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lastError' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'stats' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'totalRuns' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'eventsProduced' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<FluxListQuery, FluxListQueryVariables>;
export const SetFluxEnabledDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'SetFluxEnabled' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'enabled' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Boolean' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setFluxEnabled' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'enabled' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'enabled' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'enabled' } },
                { kind: 'Field', name: { kind: 'Name', value: 'status' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<SetFluxEnabledMutation, SetFluxEnabledMutationVariables>;
export const RunFluxNowDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'RunFluxNow' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'runFluxNow' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                { kind: 'Field', name: { kind: 'Name', value: 'fetchedCount' } },
                { kind: 'Field', name: { kind: 'Name', value: 'eventsCreated' } },
                { kind: 'Field', name: { kind: 'Name', value: 'skippedCount' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<RunFluxNowMutation, RunFluxNowMutationVariables>;
export const CreateFluxDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'CreateFlux' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'CreateFluxInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'createFlux' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<CreateFluxMutation, CreateFluxMutationVariables>;
export const LlmTraceDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'LlmTrace' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'llmTrace' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'trace' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'agent' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'timestamp' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'latency' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'totalCost' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'fluxId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'url' } },
                    ],
                  },
                },
                { kind: 'Field', name: { kind: 'Name', value: 'input' } },
                { kind: 'Field', name: { kind: 'Name', value: 'output' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'observations' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'type' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'model' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'startTime' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'latency' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'level' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'statusMessage' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'inputTokens' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'outputTokens' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'totalCost' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'input' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'output' } },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<LlmTraceQuery, LlmTraceQueryVariables>;
export const LlmTracesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'LlmTraces' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'PageInput' } },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'LlmTraceFilter' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'llmTraces' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'page' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'configured' } },
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'agent' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'timestamp' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'latency' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'totalCost' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'fluxId' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'url' } },
                    ],
                  },
                },
              ],
            },
          },
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fluxes' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<LlmTracesQuery, LlmTracesQueryVariables>;
export const RunsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Runs' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'PageInput' } },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'FluxRunFilter' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'fluxRuns' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'page' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'totalCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'nodes' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'startedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'finishedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'status' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'fetchedCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'eventsCreated' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'eventsUpdated' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'skippedCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'trigger' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'error' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'flux' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                          ],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<RunsQuery, RunsQueryVariables>;
export const ReliabilityConfigDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'ReliabilityConfig' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [{ kind: 'Field', name: { kind: 'Name', value: 'reliabilityConfig' } }],
      },
    },
  ],
} as unknown as DocumentNode<ReliabilityConfigQuery, ReliabilityConfigQueryVariables>;
export const UpdateReliabilityConfigDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'UpdateReliabilityConfig' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'config' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'JSON' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateReliabilityConfig' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'config' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'config' } },
              },
            ],
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  UpdateReliabilityConfigMutation,
  UpdateReliabilityConfigMutationVariables
>;
export const SourceDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Source' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'source' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'domain' } },
                { kind: 'Field', name: { kind: 'Name', value: 'kind' } },
                { kind: 'Field', name: { kind: 'Name', value: 'country' } },
                { kind: 'Field', name: { kind: 'Name', value: 'defaultLang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'systemScore' } },
                { kind: 'Field', name: { kind: 'Name', value: 'scoreFactors' } },
                { kind: 'Field', name: { kind: 'Name', value: 'coverageType' } },
                { kind: 'Field', name: { kind: 'Name', value: 'aiPolicy' } },
                { kind: 'Field', name: { kind: 'Name', value: 'aiPolicyUrl' } },
                { kind: 'Field', name: { kind: 'Name', value: 'eventCount' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<SourceQuery, SourceQueryVariables>;
export const SetSourceSystemScoreDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'SetSourceSystemScore' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'score' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'Float' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'reason' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'setSourceSystemScore' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'score' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'score' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'reason' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'reason' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'systemScore' } },
                { kind: 'Field', name: { kind: 'Name', value: 'scoreFactors' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<SetSourceSystemScoreMutation, SetSourceSystemScoreMutationVariables>;
export const ClearSourceScoreOverrideDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'ClearSourceScoreOverride' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'clearSourceScoreOverride' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'systemScore' } },
                { kind: 'Field', name: { kind: 'Name', value: 'scoreFactors' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<
  ClearSourceScoreOverrideMutation,
  ClearSourceScoreOverrideMutationVariables
>;
export const UpdateSourceProfileDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'UpdateSourceProfile' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'ID' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateSourceProfileInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateSourceProfile' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'id' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'id' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'coverageType' } },
                { kind: 'Field', name: { kind: 'Name', value: 'aiPolicy' } },
                { kind: 'Field', name: { kind: 'Name', value: 'aiPolicyUrl' } },
                { kind: 'Field', name: { kind: 'Name', value: 'systemScore' } },
                { kind: 'Field', name: { kind: 'Name', value: 'scoreFactors' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<UpdateSourceProfileMutation, UpdateSourceProfileMutationVariables>;
export const SourcesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'Sources' },
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'sources' },
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'domain' } },
                { kind: 'Field', name: { kind: 'Name', value: 'kind' } },
                { kind: 'Field', name: { kind: 'Name', value: 'systemScore' } },
                { kind: 'Field', name: { kind: 'Name', value: 'eventCount' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<SourcesQuery, SourcesQueryVariables>;
