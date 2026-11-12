import type { CodegenConfig } from '@graphql-codegen/cli';

/** Types + typed `graphql()` (urql) from the `core` product SDL. */
const config: CodegenConfig = {
  schema: '../../packages/graphql-contracts/schema/core.graphql',
  documents: ['src/**/*.{ts,tsx}', '!src/gql/**'],
  ignoreNoDocuments: true,
  generates: {
    './src/gql/': {
      preset: 'client',
      config: {
        scalars: { DateTime: 'string', JSON: 'unknown' },
        useTypeImports: true,
        enumsAsTypes: true,
      },
    },
  },
};

export default config;
