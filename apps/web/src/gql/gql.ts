/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
  '\n  mutation UpdateFavLocations($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      followedLocations\n    }\n  }\n': typeof types.UpdateFavLocationsDocument;
  '\n  query Me {\n    me {\n      id\n      email\n      name\n      role\n      preferences {\n        multiSourceOnly\n        defaultRangeDays\n        contentLangs\n        followedTopics\n        followedSourceIds\n        followedLocations\n      }\n    }\n  }\n': typeof types.MeDocument;
  '\n  query PublicEvent($id: ID!) {\n    mediaItem(id: $id) {\n      id\n      type\n      title\n      summary\n      publishedAt\n      lang\n      tags\n      keyFacts\n      places {\n        name\n        lat\n        lng\n      }\n      coverageCount\n      coverages {\n        id\n        sourceName\n        sourceKind\n        role\n        mediaType\n        url\n        title\n        publishedAt\n        reliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        sourceReliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        ai {\n          sourcePolicy\n          sourcePolicyUrl\n          articleDisclosed\n        }\n      }\n    }\n  }\n': typeof types.PublicEventDocument;
  '\n  query HomeFeed($page: PageInput, $feedFilter: FeedFilter) {\n    feed(page: $page, filter: $feedFilter) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n': typeof types.HomeFeedDocument;
  '\n  query HomeMap($mapFilter: FeedFilter) {\n    mapItems(filter: $mapFilter) {\n      id\n      title\n      summary\n      places {\n        name\n        lat\n        lng\n        granularity\n      }\n    }\n  }\n': typeof types.HomeMapDocument;
  '\n  query PublicSearch($q: String!, $filter: FeedFilter, $page: PageInput) {\n    search(q: $q, filter: $filter, page: $page) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n': typeof types.PublicSearchDocument;
  '\n  query SearchSources {\n    sources {\n      id\n      name\n    }\n  }\n': typeof types.SearchSourcesDocument;
  '\n  mutation UpdatePrefsFromSearch($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      contentLangs\n      followedTopics\n      followedSourceIds\n    }\n  }\n': typeof types.UpdatePrefsFromSearchDocument;
};
const documents: Documents = {
  '\n  mutation UpdateFavLocations($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      followedLocations\n    }\n  }\n':
    types.UpdateFavLocationsDocument,
  '\n  query Me {\n    me {\n      id\n      email\n      name\n      role\n      preferences {\n        multiSourceOnly\n        defaultRangeDays\n        contentLangs\n        followedTopics\n        followedSourceIds\n        followedLocations\n      }\n    }\n  }\n':
    types.MeDocument,
  '\n  query PublicEvent($id: ID!) {\n    mediaItem(id: $id) {\n      id\n      type\n      title\n      summary\n      publishedAt\n      lang\n      tags\n      keyFacts\n      places {\n        name\n        lat\n        lng\n      }\n      coverageCount\n      coverages {\n        id\n        sourceName\n        sourceKind\n        role\n        mediaType\n        url\n        title\n        publishedAt\n        reliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        sourceReliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        ai {\n          sourcePolicy\n          sourcePolicyUrl\n          articleDisclosed\n        }\n      }\n    }\n  }\n':
    types.PublicEventDocument,
  '\n  query HomeFeed($page: PageInput, $feedFilter: FeedFilter) {\n    feed(page: $page, filter: $feedFilter) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n':
    types.HomeFeedDocument,
  '\n  query HomeMap($mapFilter: FeedFilter) {\n    mapItems(filter: $mapFilter) {\n      id\n      title\n      summary\n      places {\n        name\n        lat\n        lng\n        granularity\n      }\n    }\n  }\n':
    types.HomeMapDocument,
  '\n  query PublicSearch($q: String!, $filter: FeedFilter, $page: PageInput) {\n    search(q: $q, filter: $filter, page: $page) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n':
    types.PublicSearchDocument,
  '\n  query SearchSources {\n    sources {\n      id\n      name\n    }\n  }\n':
    types.SearchSourcesDocument,
  '\n  mutation UpdatePrefsFromSearch($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      contentLangs\n      followedTopics\n      followedSourceIds\n    }\n  }\n':
    types.UpdatePrefsFromSearchDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = graphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function graphql(source: string): unknown;

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateFavLocations($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      followedLocations\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateFavLocations($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      followedLocations\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Me {\n    me {\n      id\n      email\n      name\n      role\n      preferences {\n        multiSourceOnly\n        defaultRangeDays\n        contentLangs\n        followedTopics\n        followedSourceIds\n        followedLocations\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Me {\n    me {\n      id\n      email\n      name\n      role\n      preferences {\n        multiSourceOnly\n        defaultRangeDays\n        contentLangs\n        followedTopics\n        followedSourceIds\n        followedLocations\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query PublicEvent($id: ID!) {\n    mediaItem(id: $id) {\n      id\n      type\n      title\n      summary\n      publishedAt\n      lang\n      tags\n      keyFacts\n      places {\n        name\n        lat\n        lng\n      }\n      coverageCount\n      coverages {\n        id\n        sourceName\n        sourceKind\n        role\n        mediaType\n        url\n        title\n        publishedAt\n        reliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        sourceReliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        ai {\n          sourcePolicy\n          sourcePolicyUrl\n          articleDisclosed\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query PublicEvent($id: ID!) {\n    mediaItem(id: $id) {\n      id\n      type\n      title\n      summary\n      publishedAt\n      lang\n      tags\n      keyFacts\n      places {\n        name\n        lat\n        lng\n      }\n      coverageCount\n      coverages {\n        id\n        sourceName\n        sourceKind\n        role\n        mediaType\n        url\n        title\n        publishedAt\n        reliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        sourceReliability {\n          displayScore\n          confidence\n          evaluatedOn\n          factors {\n            key\n            applicable\n            value\n            weight\n            reason\n            detail\n          }\n        }\n        ai {\n          sourcePolicy\n          sourcePolicyUrl\n          articleDisclosed\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query HomeFeed($page: PageInput, $feedFilter: FeedFilter) {\n    feed(page: $page, filter: $feedFilter) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query HomeFeed($page: PageInput, $feedFilter: FeedFilter) {\n    feed(page: $page, filter: $feedFilter) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query HomeMap($mapFilter: FeedFilter) {\n    mapItems(filter: $mapFilter) {\n      id\n      title\n      summary\n      places {\n        name\n        lat\n        lng\n        granularity\n      }\n    }\n  }\n',
): (typeof documents)['\n  query HomeMap($mapFilter: FeedFilter) {\n    mapItems(filter: $mapFilter) {\n      id\n      title\n      summary\n      places {\n        name\n        lat\n        lng\n        granularity\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query PublicSearch($q: String!, $filter: FeedFilter, $page: PageInput) {\n    search(q: $q, filter: $filter, page: $page) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query PublicSearch($q: String!, $filter: FeedFilter, $page: PageInput) {\n    search(q: $q, filter: $filter, page: $page) {\n      totalCount\n      nodes {\n        id\n        type\n        title\n        summary\n        publishedAt\n        coverageCount\n        tags\n        reliability {\n          displayScore\n          primarySourceName\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query SearchSources {\n    sources {\n      id\n      name\n    }\n  }\n',
): (typeof documents)['\n  query SearchSources {\n    sources {\n      id\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdatePrefsFromSearch($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      contentLangs\n      followedTopics\n      followedSourceIds\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdatePrefsFromSearch($input: UpdateMyPreferencesInput!) {\n    updateMyPreferences(input: $input) {\n      contentLangs\n      followedTopics\n      followedSourceIds\n    }\n  }\n'];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> =
  TDocumentNode extends DocumentNode<infer TType, any> ? TType : never;
