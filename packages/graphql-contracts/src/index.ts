/**
 * Shared GraphQL contract (schema source of truth).
 *
 * The SDL lives in `schema/*.graphql`; the TypeScript types are generated
 * in `src/generated/` via `graphql-codegen` and re-exported here.
 * See "Technical architecture" §7.
 */
export * from './generated/aggregator.js';

export const GRAPHQL_CONTRACTS_VERSION = '0.0.0';
