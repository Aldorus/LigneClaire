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

/** AI usage indicators, based on declarations (no automatic detection). */
export type AiIndicators = {
  __typename?: 'AiIndicators';
  /** The article explicitly mentions the use of AI. */
  articleDisclosed: Scalars['Boolean']['output'];
  /** Policy declared by the newsroom: UNDECLARED, NONE, ASSISTED or GENERATED. */
  sourcePolicy: Scalars['String']['output'];
  /** Link to the newsroom's AI policy. */
  sourcePolicyUrl?: Maybe<Scalars['String']['output']>;
};

export type BBoxInput = {
  maxLat: Scalars['Float']['input'];
  maxLng: Scalars['Float']['input'];
  minLat: Scalars['Float']['input'];
  minLng: Scalars['Float']['input'];
};

/** A coverage (media outlet covering the event). */
export type Coverage = {
  __typename?: 'Coverage';
  /** AI usage indicators, declarative only (BR-013). */
  ai: AiIndicators;
  id: Scalars['ID']['output'];
  mediaType: MediaType;
  publishedAt: Scalars['DateTime']['output'];
  /** Score of THIS article (BR-012): the article's signals, corroboration, its newsroom's score. */
  reliability: Reliability;
  /** PRIMARY = original wire story (BR-001). */
  role: EventSourceRole;
  sourceKind: Scalars['String']['output'];
  sourceName: Scalars['String']['output'];
  /** Score of the newsroom publishing the article (BR-011). */
  sourceReliability: Reliability;
  title: Scalars['String']['output'];
  url: Scalars['String']['output'];
};

/** Editorial section of an event (assigned by the classification agent). */
export type EventCategory =
  | 'CULTURE'
  | 'ECONOMIE'
  | 'INTERNATIONAL'
  | 'POLITIQUE'
  | 'SANTE'
  | 'SCIENCES_TECH'
  | 'SOCIETE'
  | 'SPORTS';

export type EventSourceRole = 'MENTION' | 'PRIMARY' | 'REPOST';

export type FeedFilter = {
  /** Visible geographic frame: only keeps events with a place inside these bounds (feed synced with the map). */
  bbox?: InputMaybe<BBoxInput>;
  /** Editorial section (only one). Drives the home page categories. */
  category?: InputMaybe<EventCategory>;
  /** Selected country: only keeps events with a place falling INSIDE this country (point-in-polygon). */
  country?: InputMaybe<Scalars['String']['input']>;
  /** Lower bound (inclusive) on the first publication date. */
  from?: InputMaybe<Scalars['DateTime']['input']>;
  lang?: InputMaybe<Scalars['String']['input']>;
  /** Content languages (BCP-47). If not empty, only keeps these languages (takes precedence over `lang`). */
  langs?: InputMaybe<Array<Scalars['String']['input']>>;
  /** Place name (country/city). Only keeps events with this place (localized feed, by name). */
  location?: InputMaybe<Scalars['String']['input']>;
  mediaType?: InputMaybe<MediaType>;
  /** Only keep events with at least this number of coverages (≥ 2 = multi-source). */
  minCoverages?: InputMaybe<Scalars['Int']['input']>;
  q?: InputMaybe<Scalars['String']['input']>;
  /** Followed sources (ids). Combined with `topics` with OR. */
  sourceIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  /** Upper bound (inclusive) on the first publication date. */
  to?: InputMaybe<Scalars['DateTime']['input']>;
  /** Followed topics/tags. Combined with `sourceIds` with OR ("my feed" = my topics or my sources). */
  topics?: InputMaybe<Array<Scalars['String']['input']>>;
};

/** A place present in the events, with the number of associated events. */
export type LocationCount = {
  __typename?: 'LocationCount';
  count: Scalars['Int']['output'];
  name: Scalars['String']['output'];
};

/** An aggregated event/story, as presented to the public. */
export type MediaItem = {
  __typename?: 'MediaItem';
  coverageCount: Scalars['Int']['output'];
  coverages: Array<Coverage>;
  id: Scalars['ID']['output'];
  /** Synthesized key facts (multi-source events; empty otherwise). */
  keyFacts: Array<Scalars['String']['output']>;
  lang: Scalars['String']['output'];
  places: Array<Place>;
  publishedAt: Scalars['DateTime']['output'];
  reliability: Reliability;
  summary?: Maybe<Scalars['String']['output']>;
  tags: Array<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  type: MediaType;
};

export type MediaItemPage = {
  __typename?: 'MediaItemPage';
  nodes: Array<MediaItem>;
  totalCount: Scalars['Int']['output'];
};

export type MediaType = 'ARTICLE' | 'AUDIO' | 'DOCUMENT' | 'SOCIAL' | 'VIDEO';

export type Mutation = {
  __typename?: 'Mutation';
  /** Updates the signed-in user's preferences. */
  updateMyPreferences: UserPreferences;
};

export type MutationUpdateMyPreferencesArgs = {
  input: UpdateMyPreferencesInput;
};

export type PageInput = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
};

/** Geolocated place associated with an event. */
export type Place = {
  __typename?: 'Place';
  granularity?: Maybe<Scalars['String']['output']>;
  lat: Scalars['Float']['output'];
  lng: Scalars['Float']['output'];
  name: Scalars['String']['output'];
};

export type Query = {
  __typename?: 'Query';
  /** Paginated global feed (most recent first). */
  feed: MediaItemPage;
  /** Places present in the events, sorted by decreasing event count (for the map/favourites). */
  locations: Array<LocationCount>;
  /** Geolocated items within bounds (map). Empty until places are enriched. */
  mapItems: Array<MediaItem>;
  /** Signed-in user (null if anonymous). Creates/refreshes the account along the way. */
  me?: Maybe<User>;
  /** Event page. */
  mediaItem?: Maybe<MediaItem>;
  /** Full-text search (title/summary), with optional filters (period, languages, followed topics/sources…). */
  search: MediaItemPage;
  /** Known sources (sorted by name) — to follow/filter. */
  sources: Array<Source>;
};

export type QueryFeedArgs = {
  filter?: InputMaybe<FeedFilter>;
  page?: InputMaybe<PageInput>;
};

export type QueryLocationsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryMapItemsArgs = {
  bbox?: InputMaybe<BBoxInput>;
  filter?: InputMaybe<FeedFilter>;
};

export type QueryMediaItemArgs = {
  id: Scalars['ID']['input'];
};

export type QuerySearchArgs = {
  filter?: InputMaybe<FeedFilter>;
  page?: InputMaybe<PageInput>;
  q: Scalars['String']['input'];
};

/** Displayed reliability (system; the user override will come with accounts). */
export type Reliability = {
  __typename?: 'Reliability';
  /** LOW, MEDIUM or HIGH (null if not rated). */
  confidence?: Maybe<Scalars['String']['output']>;
  /** Displayed score (null if not rated). */
  displayScore?: Maybe<Scalars['Float']['output']>;
  /** Assessed material: EXCERPT (published excerpt) for an article, ARTICLES for a newsroom. */
  evaluatedOn?: Maybe<Scalars['String']['output']>;
  /** The "why this score". */
  factors: Array<ReliabilityFactor>;
  primarySourceName?: Maybe<Scalars['String']['output']>;
  systemScore?: Maybe<Scalars['Float']['output']>;
};

/** One factor of the "why this score". */
export type ReliabilityFactor = {
  __typename?: 'ReliabilityFactor';
  applicable: Scalars['Boolean']['output'];
  /** Numbers useful for the explanation (e.g. { corroborated, total }). */
  detail?: Maybe<Scalars['JSON']['output']>;
  /** corroboration, primacy, articleQuality, signals, source, manualOverride. */
  key: Scalars['String']['output'];
  /** Coded reason (INSUFFICIENT_DATA, NOT_NEWS, NO_PEERS, NOT_ANALYZED, SOURCE_NOT_RATED) or manual adjustment reason. */
  reason?: Maybe<Scalars['String']['output']>;
  /** 0..1 value (null if not applicable). */
  value?: Maybe<Scalars['Float']['output']>;
  weight: Scalars['Float']['output'];
};

/** A known source (publisher/outlet) — to follow/filter. */
export type Source = {
  __typename?: 'Source';
  domain: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  kind: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

/** Preference fields to update (omitted ones stay unchanged). */
export type UpdateMyPreferencesInput = {
  contentLangs?: InputMaybe<Array<Scalars['String']['input']>>;
  defaultRangeDays?: InputMaybe<Scalars['Int']['input']>;
  followedLocations?: InputMaybe<Array<Scalars['String']['input']>>;
  followedSourceIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  followedTopics?: InputMaybe<Array<Scalars['String']['input']>>;
  multiSourceOnly?: InputMaybe<Scalars['Boolean']['input']>;
};

/** Signed-in user (persisted Google account). */
export type User = {
  __typename?: 'User';
  email: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  name?: Maybe<Scalars['String']['output']>;
  preferences: UserPreferences;
  /** RBAC role derived from the allowlists (ADMIN/OPERATOR/VIEWER). */
  role: Scalars['String']['output'];
};

/** Preferences of a signed-in user (default filters + personalization). */
export type UserPreferences = {
  __typename?: 'UserPreferences';
  /** Preferred content languages (BCP-47, e.g. "fr"). */
  contentLangs: Array<Scalars['String']['output']>;
  /** Default window: null = current day, N = last N days. */
  defaultRangeDays?: Maybe<Scalars['Int']['output']>;
  /** Favourite places (country/city names). */
  followedLocations: Array<Scalars['String']['output']>;
  /** Followed sources (ids). */
  followedSourceIds: Array<Scalars['ID']['output']>;
  /** Followed topics/tags. */
  followedTopics: Array<Scalars['String']['output']>;
  /** Default filter: only keep multi-source events. */
  multiSourceOnly: Scalars['Boolean']['output'];
};

export type UpdateFavLocationsMutationVariables = Exact<{
  input: UpdateMyPreferencesInput;
}>;

export type UpdateFavLocationsMutation = {
  __typename?: 'Mutation';
  updateMyPreferences: { __typename?: 'UserPreferences'; followedLocations: Array<string> };
};

export type MeQueryVariables = Exact<{ [key: string]: never }>;

export type MeQuery = {
  __typename?: 'Query';
  me?: {
    __typename?: 'User';
    id: string;
    email: string;
    name?: string | null;
    role: string;
    preferences: {
      __typename?: 'UserPreferences';
      multiSourceOnly: boolean;
      defaultRangeDays?: number | null;
      contentLangs: Array<string>;
      followedTopics: Array<string>;
      followedSourceIds: Array<string>;
      followedLocations: Array<string>;
    };
  } | null;
};

export type PublicEventQueryVariables = Exact<{
  id: Scalars['ID']['input'];
}>;

export type PublicEventQuery = {
  __typename?: 'Query';
  mediaItem?: {
    __typename?: 'MediaItem';
    id: string;
    type: MediaType;
    title: string;
    summary?: string | null;
    publishedAt: string;
    lang: string;
    tags: Array<string>;
    keyFacts: Array<string>;
    coverageCount: number;
    places: Array<{ __typename?: 'Place'; name: string; lat: number; lng: number }>;
    coverages: Array<{
      __typename?: 'Coverage';
      id: string;
      sourceName: string;
      sourceKind: string;
      role: EventSourceRole;
      mediaType: MediaType;
      url: string;
      title: string;
      publishedAt: string;
      reliability: {
        __typename?: 'Reliability';
        displayScore?: number | null;
        confidence?: string | null;
        evaluatedOn?: string | null;
        factors: Array<{
          __typename?: 'ReliabilityFactor';
          key: string;
          applicable: boolean;
          value?: number | null;
          weight: number;
          reason?: string | null;
          detail?: unknown | null;
        }>;
      };
      sourceReliability: {
        __typename?: 'Reliability';
        displayScore?: number | null;
        confidence?: string | null;
        evaluatedOn?: string | null;
        factors: Array<{
          __typename?: 'ReliabilityFactor';
          key: string;
          applicable: boolean;
          value?: number | null;
          weight: number;
          reason?: string | null;
          detail?: unknown | null;
        }>;
      };
      ai: {
        __typename?: 'AiIndicators';
        sourcePolicy: string;
        sourcePolicyUrl?: string | null;
        articleDisclosed: boolean;
      };
    }>;
  } | null;
};

export type HomeFeedQueryVariables = Exact<{
  page?: InputMaybe<PageInput>;
  feedFilter?: InputMaybe<FeedFilter>;
}>;

export type HomeFeedQuery = {
  __typename?: 'Query';
  feed: {
    __typename?: 'MediaItemPage';
    totalCount: number;
    nodes: Array<{
      __typename?: 'MediaItem';
      id: string;
      type: MediaType;
      title: string;
      summary?: string | null;
      publishedAt: string;
      coverageCount: number;
      tags: Array<string>;
      reliability: {
        __typename?: 'Reliability';
        displayScore?: number | null;
        primarySourceName?: string | null;
      };
    }>;
  };
};

export type HomeMapQueryVariables = Exact<{
  mapFilter?: InputMaybe<FeedFilter>;
}>;

export type HomeMapQuery = {
  __typename?: 'Query';
  mapItems: Array<{
    __typename?: 'MediaItem';
    id: string;
    title: string;
    summary?: string | null;
    places: Array<{
      __typename?: 'Place';
      name: string;
      lat: number;
      lng: number;
      granularity?: string | null;
    }>;
  }>;
};

export type PublicSearchQueryVariables = Exact<{
  q: Scalars['String']['input'];
  filter?: InputMaybe<FeedFilter>;
  page?: InputMaybe<PageInput>;
}>;

export type PublicSearchQuery = {
  __typename?: 'Query';
  search: {
    __typename?: 'MediaItemPage';
    totalCount: number;
    nodes: Array<{
      __typename?: 'MediaItem';
      id: string;
      type: MediaType;
      title: string;
      summary?: string | null;
      publishedAt: string;
      coverageCount: number;
      tags: Array<string>;
      reliability: {
        __typename?: 'Reliability';
        displayScore?: number | null;
        primarySourceName?: string | null;
      };
    }>;
  };
};

export type SearchSourcesQueryVariables = Exact<{ [key: string]: never }>;

export type SearchSourcesQuery = {
  __typename?: 'Query';
  sources: Array<{ __typename?: 'Source'; id: string; name: string }>;
};

export type UpdatePrefsFromSearchMutationVariables = Exact<{
  input: UpdateMyPreferencesInput;
}>;

export type UpdatePrefsFromSearchMutation = {
  __typename?: 'Mutation';
  updateMyPreferences: {
    __typename?: 'UserPreferences';
    contentLangs: Array<string>;
    followedTopics: Array<string>;
    followedSourceIds: Array<string>;
  };
};

export const UpdateFavLocationsDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'UpdateFavLocations' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateMyPreferencesInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateMyPreferences' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'input' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [{ kind: 'Field', name: { kind: 'Name', value: 'followedLocations' } }],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<UpdateFavLocationsMutation, UpdateFavLocationsMutationVariables>;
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
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'email' } },
                { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                { kind: 'Field', name: { kind: 'Name', value: 'role' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'preferences' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'multiSourceOnly' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'defaultRangeDays' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'contentLangs' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'followedTopics' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'followedSourceIds' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'followedLocations' } },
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
} as unknown as DocumentNode<MeQuery, MeQueryVariables>;
export const PublicEventDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'PublicEvent' },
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
            name: { kind: 'Name', value: 'mediaItem' },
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
                { kind: 'Field', name: { kind: 'Name', value: 'type' } },
                { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                { kind: 'Field', name: { kind: 'Name', value: 'summary' } },
                { kind: 'Field', name: { kind: 'Name', value: 'publishedAt' } },
                { kind: 'Field', name: { kind: 'Name', value: 'lang' } },
                { kind: 'Field', name: { kind: 'Name', value: 'tags' } },
                { kind: 'Field', name: { kind: 'Name', value: 'keyFacts' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'places' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lat' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lng' } },
                    ],
                  },
                },
                { kind: 'Field', name: { kind: 'Name', value: 'coverageCount' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'coverages' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceName' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'sourceKind' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'role' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'mediaType' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'url' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'publishedAt' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'reliability' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'displayScore' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'confidence' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'evaluatedOn' } },
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'factors' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'applicable' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'weight' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'reason' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'detail' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'sourceReliability' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'displayScore' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'confidence' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'evaluatedOn' } },
                            {
                              kind: 'Field',
                              name: { kind: 'Name', value: 'factors' },
                              selectionSet: {
                                kind: 'SelectionSet',
                                selections: [
                                  { kind: 'Field', name: { kind: 'Name', value: 'key' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'applicable' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'value' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'weight' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'reason' } },
                                  { kind: 'Field', name: { kind: 'Name', value: 'detail' } },
                                ],
                              },
                            },
                          ],
                        },
                      },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'ai' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'sourcePolicy' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'sourcePolicyUrl' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'articleDisclosed' } },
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
} as unknown as DocumentNode<PublicEventQuery, PublicEventQueryVariables>;
export const HomeFeedDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'HomeFeed' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'PageInput' } },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'feedFilter' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'FeedFilter' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'feed' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'page' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'feedFilter' } },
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
                      { kind: 'Field', name: { kind: 'Name', value: 'type' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'summary' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'publishedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'coverageCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'tags' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'reliability' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'displayScore' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'primarySourceName' } },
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
} as unknown as DocumentNode<HomeFeedQuery, HomeFeedQueryVariables>;
export const HomeMapDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'HomeMap' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'mapFilter' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'FeedFilter' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'mapItems' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'mapFilter' } },
              },
            ],
            selectionSet: {
              kind: 'SelectionSet',
              selections: [
                { kind: 'Field', name: { kind: 'Name', value: 'id' } },
                { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                { kind: 'Field', name: { kind: 'Name', value: 'summary' } },
                {
                  kind: 'Field',
                  name: { kind: 'Name', value: 'places' },
                  selectionSet: {
                    kind: 'SelectionSet',
                    selections: [
                      { kind: 'Field', name: { kind: 'Name', value: 'name' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lat' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'lng' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'granularity' } },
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
} as unknown as DocumentNode<HomeMapQuery, HomeMapQueryVariables>;
export const PublicSearchDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'PublicSearch' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'q' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'String' } },
          },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'FeedFilter' } },
        },
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
          type: { kind: 'NamedType', name: { kind: 'Name', value: 'PageInput' } },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'search' },
            arguments: [
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'q' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'q' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'filter' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'filter' } },
              },
              {
                kind: 'Argument',
                name: { kind: 'Name', value: 'page' },
                value: { kind: 'Variable', name: { kind: 'Name', value: 'page' } },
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
                      { kind: 'Field', name: { kind: 'Name', value: 'type' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'title' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'summary' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'publishedAt' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'coverageCount' } },
                      { kind: 'Field', name: { kind: 'Name', value: 'tags' } },
                      {
                        kind: 'Field',
                        name: { kind: 'Name', value: 'reliability' },
                        selectionSet: {
                          kind: 'SelectionSet',
                          selections: [
                            { kind: 'Field', name: { kind: 'Name', value: 'displayScore' } },
                            { kind: 'Field', name: { kind: 'Name', value: 'primarySourceName' } },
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
} as unknown as DocumentNode<PublicSearchQuery, PublicSearchQueryVariables>;
export const SearchSourcesDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'query',
      name: { kind: 'Name', value: 'SearchSources' },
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
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<SearchSourcesQuery, SearchSourcesQueryVariables>;
export const UpdatePrefsFromSearchDocument = {
  kind: 'Document',
  definitions: [
    {
      kind: 'OperationDefinition',
      operation: 'mutation',
      name: { kind: 'Name', value: 'UpdatePrefsFromSearch' },
      variableDefinitions: [
        {
          kind: 'VariableDefinition',
          variable: { kind: 'Variable', name: { kind: 'Name', value: 'input' } },
          type: {
            kind: 'NonNullType',
            type: { kind: 'NamedType', name: { kind: 'Name', value: 'UpdateMyPreferencesInput' } },
          },
        },
      ],
      selectionSet: {
        kind: 'SelectionSet',
        selections: [
          {
            kind: 'Field',
            name: { kind: 'Name', value: 'updateMyPreferences' },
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
                { kind: 'Field', name: { kind: 'Name', value: 'contentLangs' } },
                { kind: 'Field', name: { kind: 'Name', value: 'followedTopics' } },
                { kind: 'Field', name: { kind: 'Name', value: 'followedSourceIds' } },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as DocumentNode<UpdatePrefsFromSearchMutation, UpdatePrefsFromSearchMutationVariables>;
