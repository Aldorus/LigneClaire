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
  '\n  query Me {\n    me {\n      email\n      name\n      role\n    }\n  }\n': typeof types.MeDocument;
  '\n  query Dashboard {\n    pipelineHealth {\n      activeFluxCount\n      runsLast24h\n      errorRateLast24h\n      eventsCreatedLast24h\n      eventsUpdatedLast24h\n      recentErrors {\n        id\n        startedAt\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n': typeof types.DashboardDocument;
  '\n  query DashboardLlmUsage {\n    llmUsage {\n      configured\n      tracesLast24h\n      costLast24h\n      costIsPartial\n    }\n  }\n': typeof types.DashboardLlmUsageDocument;
  '\n  query Event($id: ID!) {\n    event(id: $id) {\n      id\n      title\n      summary\n      dominantMediaType\n      lang\n      firstPublishedAt\n      tags\n      coverages {\n        id\n        role\n        url\n        title\n        publishedAt\n        source {\n          id\n          name\n          kind\n        }\n      }\n    }\n  }\n': typeof types.EventDocument;
  '\n  query Events($page: PageInput, $filter: EventFilter) {\n    events(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        title\n        dominantMediaType\n        lang\n        firstPublishedAt\n        coverageCount\n        tags\n      }\n    }\n  }\n': typeof types.EventsDocument;
  '\n  query Flux($id: ID!) {\n    flux(id: $id) {\n      id\n      name\n      kind\n      schedule\n      enabled\n      status\n      lastRunAt\n      lastSuccessAt\n      nextRunAt\n      lastError\n      config\n      source {\n        id\n        name\n      }\n      recentRuns(limit: 20) {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n      }\n    }\n  }\n': typeof types.FluxDocument;
  '\n  mutation SetFluxEnabledFromDetail($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n': typeof types.SetFluxEnabledFromDetailDocument;
  '\n  mutation RunFluxNowFromDetail($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n': typeof types.RunFluxNowFromDetailDocument;
  '\n  mutation ResetFluxIngestion($id: ID!) {\n    resetFluxIngestion(id: $id) {\n      deletedEvents\n      deletedCoverages\n      deletedRuns\n      flux {\n        id\n        status\n      }\n    }\n  }\n': typeof types.ResetFluxIngestionDocument;
  '\n  query FluxList {\n    fluxes {\n      id\n      name\n      kind\n      enabled\n      status\n      lastRunAt\n      lastError\n      stats {\n        totalRuns\n        eventsProduced\n      }\n    }\n  }\n': typeof types.FluxListDocument;
  '\n  mutation SetFluxEnabled($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n': typeof types.SetFluxEnabledDocument;
  '\n  mutation RunFluxNow($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n': typeof types.RunFluxNowDocument;
  '\n  mutation CreateFlux($input: CreateFluxInput!) {\n    createFlux(input: $input) {\n      id\n      name\n    }\n  }\n': typeof types.CreateFluxDocument;
  '\n  query LlmTrace($id: ID!) {\n    llmTrace(id: $id) {\n      trace {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n      input\n      output\n      observations {\n        id\n        type\n        name\n        model\n        startTime\n        latency\n        level\n        statusMessage\n        inputTokens\n        outputTokens\n        totalCost\n        input\n        output\n      }\n    }\n  }\n': typeof types.LlmTraceDocument;
  '\n  query LlmTraces($page: PageInput, $filter: LlmTraceFilter) {\n    llmTraces(page: $page, filter: $filter) {\n      configured\n      totalCount\n      nodes {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n    }\n    fluxes {\n      id\n      name\n    }\n  }\n': typeof types.LlmTracesDocument;
  '\n  query Runs($page: PageInput, $filter: FluxRunFilter) {\n    fluxRuns(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n': typeof types.RunsDocument;
  '\n  query ReliabilityConfig {\n    reliabilityConfig\n  }\n': typeof types.ReliabilityConfigDocument;
  '\n  mutation UpdateReliabilityConfig($config: JSON!) {\n    updateReliabilityConfig(config: $config)\n  }\n': typeof types.UpdateReliabilityConfigDocument;
  '\n  query Source($id: ID!) {\n    source(id: $id) {\n      id\n      name\n      domain\n      kind\n      country\n      defaultLang\n      systemScore\n      scoreFactors\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      eventCount\n    }\n  }\n': typeof types.SourceDocument;
  '\n  mutation SetSourceSystemScore($id: ID!, $score: Float!, $reason: String) {\n    setSourceSystemScore(id: $id, score: $score, reason: $reason) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n': typeof types.SetSourceSystemScoreDocument;
  '\n  mutation ClearSourceScoreOverride($id: ID!) {\n    clearSourceScoreOverride(id: $id) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n': typeof types.ClearSourceScoreOverrideDocument;
  '\n  mutation UpdateSourceProfile($id: ID!, $input: UpdateSourceProfileInput!) {\n    updateSourceProfile(id: $id, input: $input) {\n      id\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      systemScore\n      scoreFactors\n    }\n  }\n': typeof types.UpdateSourceProfileDocument;
  '\n  query Sources {\n    sources {\n      id\n      name\n      domain\n      kind\n      systemScore\n      eventCount\n    }\n  }\n': typeof types.SourcesDocument;
};
const documents: Documents = {
  '\n  query Me {\n    me {\n      email\n      name\n      role\n    }\n  }\n': types.MeDocument,
  '\n  query Dashboard {\n    pipelineHealth {\n      activeFluxCount\n      runsLast24h\n      errorRateLast24h\n      eventsCreatedLast24h\n      eventsUpdatedLast24h\n      recentErrors {\n        id\n        startedAt\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n':
    types.DashboardDocument,
  '\n  query DashboardLlmUsage {\n    llmUsage {\n      configured\n      tracesLast24h\n      costLast24h\n      costIsPartial\n    }\n  }\n':
    types.DashboardLlmUsageDocument,
  '\n  query Event($id: ID!) {\n    event(id: $id) {\n      id\n      title\n      summary\n      dominantMediaType\n      lang\n      firstPublishedAt\n      tags\n      coverages {\n        id\n        role\n        url\n        title\n        publishedAt\n        source {\n          id\n          name\n          kind\n        }\n      }\n    }\n  }\n':
    types.EventDocument,
  '\n  query Events($page: PageInput, $filter: EventFilter) {\n    events(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        title\n        dominantMediaType\n        lang\n        firstPublishedAt\n        coverageCount\n        tags\n      }\n    }\n  }\n':
    types.EventsDocument,
  '\n  query Flux($id: ID!) {\n    flux(id: $id) {\n      id\n      name\n      kind\n      schedule\n      enabled\n      status\n      lastRunAt\n      lastSuccessAt\n      nextRunAt\n      lastError\n      config\n      source {\n        id\n        name\n      }\n      recentRuns(limit: 20) {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n      }\n    }\n  }\n':
    types.FluxDocument,
  '\n  mutation SetFluxEnabledFromDetail($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n':
    types.SetFluxEnabledFromDetailDocument,
  '\n  mutation RunFluxNowFromDetail($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n':
    types.RunFluxNowFromDetailDocument,
  '\n  mutation ResetFluxIngestion($id: ID!) {\n    resetFluxIngestion(id: $id) {\n      deletedEvents\n      deletedCoverages\n      deletedRuns\n      flux {\n        id\n        status\n      }\n    }\n  }\n':
    types.ResetFluxIngestionDocument,
  '\n  query FluxList {\n    fluxes {\n      id\n      name\n      kind\n      enabled\n      status\n      lastRunAt\n      lastError\n      stats {\n        totalRuns\n        eventsProduced\n      }\n    }\n  }\n':
    types.FluxListDocument,
  '\n  mutation SetFluxEnabled($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n':
    types.SetFluxEnabledDocument,
  '\n  mutation RunFluxNow($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n':
    types.RunFluxNowDocument,
  '\n  mutation CreateFlux($input: CreateFluxInput!) {\n    createFlux(input: $input) {\n      id\n      name\n    }\n  }\n':
    types.CreateFluxDocument,
  '\n  query LlmTrace($id: ID!) {\n    llmTrace(id: $id) {\n      trace {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n      input\n      output\n      observations {\n        id\n        type\n        name\n        model\n        startTime\n        latency\n        level\n        statusMessage\n        inputTokens\n        outputTokens\n        totalCost\n        input\n        output\n      }\n    }\n  }\n':
    types.LlmTraceDocument,
  '\n  query LlmTraces($page: PageInput, $filter: LlmTraceFilter) {\n    llmTraces(page: $page, filter: $filter) {\n      configured\n      totalCount\n      nodes {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n    }\n    fluxes {\n      id\n      name\n    }\n  }\n':
    types.LlmTracesDocument,
  '\n  query Runs($page: PageInput, $filter: FluxRunFilter) {\n    fluxRuns(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n':
    types.RunsDocument,
  '\n  query ReliabilityConfig {\n    reliabilityConfig\n  }\n': types.ReliabilityConfigDocument,
  '\n  mutation UpdateReliabilityConfig($config: JSON!) {\n    updateReliabilityConfig(config: $config)\n  }\n':
    types.UpdateReliabilityConfigDocument,
  '\n  query Source($id: ID!) {\n    source(id: $id) {\n      id\n      name\n      domain\n      kind\n      country\n      defaultLang\n      systemScore\n      scoreFactors\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      eventCount\n    }\n  }\n':
    types.SourceDocument,
  '\n  mutation SetSourceSystemScore($id: ID!, $score: Float!, $reason: String) {\n    setSourceSystemScore(id: $id, score: $score, reason: $reason) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n':
    types.SetSourceSystemScoreDocument,
  '\n  mutation ClearSourceScoreOverride($id: ID!) {\n    clearSourceScoreOverride(id: $id) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n':
    types.ClearSourceScoreOverrideDocument,
  '\n  mutation UpdateSourceProfile($id: ID!, $input: UpdateSourceProfileInput!) {\n    updateSourceProfile(id: $id, input: $input) {\n      id\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      systemScore\n      scoreFactors\n    }\n  }\n':
    types.UpdateSourceProfileDocument,
  '\n  query Sources {\n    sources {\n      id\n      name\n      domain\n      kind\n      systemScore\n      eventCount\n    }\n  }\n':
    types.SourcesDocument,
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
  source: '\n  query Me {\n    me {\n      email\n      name\n      role\n    }\n  }\n',
): (typeof documents)['\n  query Me {\n    me {\n      email\n      name\n      role\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Dashboard {\n    pipelineHealth {\n      activeFluxCount\n      runsLast24h\n      errorRateLast24h\n      eventsCreatedLast24h\n      eventsUpdatedLast24h\n      recentErrors {\n        id\n        startedAt\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Dashboard {\n    pipelineHealth {\n      activeFluxCount\n      runsLast24h\n      errorRateLast24h\n      eventsCreatedLast24h\n      eventsUpdatedLast24h\n      recentErrors {\n        id\n        startedAt\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query DashboardLlmUsage {\n    llmUsage {\n      configured\n      tracesLast24h\n      costLast24h\n      costIsPartial\n    }\n  }\n',
): (typeof documents)['\n  query DashboardLlmUsage {\n    llmUsage {\n      configured\n      tracesLast24h\n      costLast24h\n      costIsPartial\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Event($id: ID!) {\n    event(id: $id) {\n      id\n      title\n      summary\n      dominantMediaType\n      lang\n      firstPublishedAt\n      tags\n      coverages {\n        id\n        role\n        url\n        title\n        publishedAt\n        source {\n          id\n          name\n          kind\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Event($id: ID!) {\n    event(id: $id) {\n      id\n      title\n      summary\n      dominantMediaType\n      lang\n      firstPublishedAt\n      tags\n      coverages {\n        id\n        role\n        url\n        title\n        publishedAt\n        source {\n          id\n          name\n          kind\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Events($page: PageInput, $filter: EventFilter) {\n    events(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        title\n        dominantMediaType\n        lang\n        firstPublishedAt\n        coverageCount\n        tags\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Events($page: PageInput, $filter: EventFilter) {\n    events(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        title\n        dominantMediaType\n        lang\n        firstPublishedAt\n        coverageCount\n        tags\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Flux($id: ID!) {\n    flux(id: $id) {\n      id\n      name\n      kind\n      schedule\n      enabled\n      status\n      lastRunAt\n      lastSuccessAt\n      nextRunAt\n      lastError\n      config\n      source {\n        id\n        name\n      }\n      recentRuns(limit: 20) {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Flux($id: ID!) {\n    flux(id: $id) {\n      id\n      name\n      kind\n      schedule\n      enabled\n      status\n      lastRunAt\n      lastSuccessAt\n      nextRunAt\n      lastError\n      config\n      source {\n        id\n        name\n      }\n      recentRuns(limit: 20) {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SetFluxEnabledFromDetail($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n',
): (typeof documents)['\n  mutation SetFluxEnabledFromDetail($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation RunFluxNowFromDetail($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n',
): (typeof documents)['\n  mutation RunFluxNowFromDetail($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation ResetFluxIngestion($id: ID!) {\n    resetFluxIngestion(id: $id) {\n      deletedEvents\n      deletedCoverages\n      deletedRuns\n      flux {\n        id\n        status\n      }\n    }\n  }\n',
): (typeof documents)['\n  mutation ResetFluxIngestion($id: ID!) {\n    resetFluxIngestion(id: $id) {\n      deletedEvents\n      deletedCoverages\n      deletedRuns\n      flux {\n        id\n        status\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query FluxList {\n    fluxes {\n      id\n      name\n      kind\n      enabled\n      status\n      lastRunAt\n      lastError\n      stats {\n        totalRuns\n        eventsProduced\n      }\n    }\n  }\n',
): (typeof documents)['\n  query FluxList {\n    fluxes {\n      id\n      name\n      kind\n      enabled\n      status\n      lastRunAt\n      lastError\n      stats {\n        totalRuns\n        eventsProduced\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SetFluxEnabled($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n',
): (typeof documents)['\n  mutation SetFluxEnabled($id: ID!, $enabled: Boolean!) {\n    setFluxEnabled(id: $id, enabled: $enabled) {\n      id\n      enabled\n      status\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation RunFluxNow($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n',
): (typeof documents)['\n  mutation RunFluxNow($id: ID!) {\n    runFluxNow(id: $id) {\n      id\n      status\n      fetchedCount\n      eventsCreated\n      skippedCount\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation CreateFlux($input: CreateFluxInput!) {\n    createFlux(input: $input) {\n      id\n      name\n    }\n  }\n',
): (typeof documents)['\n  mutation CreateFlux($input: CreateFluxInput!) {\n    createFlux(input: $input) {\n      id\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query LlmTrace($id: ID!) {\n    llmTrace(id: $id) {\n      trace {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n      input\n      output\n      observations {\n        id\n        type\n        name\n        model\n        startTime\n        latency\n        level\n        statusMessage\n        inputTokens\n        outputTokens\n        totalCost\n        input\n        output\n      }\n    }\n  }\n',
): (typeof documents)['\n  query LlmTrace($id: ID!) {\n    llmTrace(id: $id) {\n      trace {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n      input\n      output\n      observations {\n        id\n        type\n        name\n        model\n        startTime\n        latency\n        level\n        statusMessage\n        inputTokens\n        outputTokens\n        totalCost\n        input\n        output\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query LlmTraces($page: PageInput, $filter: LlmTraceFilter) {\n    llmTraces(page: $page, filter: $filter) {\n      configured\n      totalCount\n      nodes {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n    }\n    fluxes {\n      id\n      name\n    }\n  }\n',
): (typeof documents)['\n  query LlmTraces($page: PageInput, $filter: LlmTraceFilter) {\n    llmTraces(page: $page, filter: $filter) {\n      configured\n      totalCount\n      nodes {\n        id\n        agent\n        name\n        timestamp\n        latency\n        totalCost\n        fluxId\n        url\n      }\n    }\n    fluxes {\n      id\n      name\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Runs($page: PageInput, $filter: FluxRunFilter) {\n    fluxRuns(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n',
): (typeof documents)['\n  query Runs($page: PageInput, $filter: FluxRunFilter) {\n    fluxRuns(page: $page, filter: $filter) {\n      totalCount\n      nodes {\n        id\n        startedAt\n        finishedAt\n        status\n        fetchedCount\n        eventsCreated\n        eventsUpdated\n        skippedCount\n        trigger\n        error\n        flux {\n          id\n          name\n        }\n      }\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query ReliabilityConfig {\n    reliabilityConfig\n  }\n',
): (typeof documents)['\n  query ReliabilityConfig {\n    reliabilityConfig\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateReliabilityConfig($config: JSON!) {\n    updateReliabilityConfig(config: $config)\n  }\n',
): (typeof documents)['\n  mutation UpdateReliabilityConfig($config: JSON!) {\n    updateReliabilityConfig(config: $config)\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Source($id: ID!) {\n    source(id: $id) {\n      id\n      name\n      domain\n      kind\n      country\n      defaultLang\n      systemScore\n      scoreFactors\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      eventCount\n    }\n  }\n',
): (typeof documents)['\n  query Source($id: ID!) {\n    source(id: $id) {\n      id\n      name\n      domain\n      kind\n      country\n      defaultLang\n      systemScore\n      scoreFactors\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      eventCount\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation SetSourceSystemScore($id: ID!, $score: Float!, $reason: String) {\n    setSourceSystemScore(id: $id, score: $score, reason: $reason) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n',
): (typeof documents)['\n  mutation SetSourceSystemScore($id: ID!, $score: Float!, $reason: String) {\n    setSourceSystemScore(id: $id, score: $score, reason: $reason) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation ClearSourceScoreOverride($id: ID!) {\n    clearSourceScoreOverride(id: $id) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n',
): (typeof documents)['\n  mutation ClearSourceScoreOverride($id: ID!) {\n    clearSourceScoreOverride(id: $id) {\n      id\n      systemScore\n      scoreFactors\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  mutation UpdateSourceProfile($id: ID!, $input: UpdateSourceProfileInput!) {\n    updateSourceProfile(id: $id, input: $input) {\n      id\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      systemScore\n      scoreFactors\n    }\n  }\n',
): (typeof documents)['\n  mutation UpdateSourceProfile($id: ID!, $input: UpdateSourceProfileInput!) {\n    updateSourceProfile(id: $id, input: $input) {\n      id\n      coverageType\n      aiPolicy\n      aiPolicyUrl\n      systemScore\n      scoreFactors\n    }\n  }\n'];
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(
  source: '\n  query Sources {\n    sources {\n      id\n      name\n      domain\n      kind\n      systemScore\n      eventCount\n    }\n  }\n',
): (typeof documents)['\n  query Sources {\n    sources {\n      id\n      name\n      domain\n      kind\n      systemScore\n      eventCount\n    }\n  }\n'];

export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> =
  TDocumentNode extends DocumentNode<infer TType, any> ? TType : never;
