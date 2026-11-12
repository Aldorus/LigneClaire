import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Generates the types + typed `graphql()` (urql) from the aggregator ops SDL
 * (contract source of truth). Output in `src/gql/`.
 */
const config: CodegenConfig = {
  schema: '../../packages/graphql-contracts/schema/aggregator.graphql',
  documents: ['src/**/*.{ts,tsx}', '!src/gql/**'],
  ignoreNoDocuments: true,
  generates: {
    './src/gql/': {
      preset: 'client',
      config: {
        scalars: { DateTime: 'string', JSON: 'unknown' },
        // verbatimModuleSyntax compat + enums as string unions (like the domain).
        useTypeImports: true,
        enumsAsTypes: true,
      },
    },
  },
};

export default config;
