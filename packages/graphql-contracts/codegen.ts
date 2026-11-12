import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Generates the TypeScript types from each SDL (schema source of truth),
 * one file per service. Output committed in `src/generated/`.
 */
const tsConfig = {
  enumsAsTypes: true,
  useTypeImports: true,
  scalars: { DateTime: 'string', JSON: 'unknown' },
};

const config: CodegenConfig = {
  generates: {
    'src/generated/aggregator.ts': {
      schema: 'schema/aggregator.graphql',
      plugins: ['typescript'],
      config: tsConfig,
    },
    'src/generated/core.ts': {
      schema: 'schema/core.graphql',
      plugins: ['typescript'],
      config: tsConfig,
    },
  },
};

export default config;
