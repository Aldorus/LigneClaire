import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Avoids the "Cannot use GraphQLScalarType from another module or realm":
  // a single graphql instance, and the libs that create graphql types are inlined
  // so they use the same module realm as the tests.
  resolve: { dedupe: ['graphql'] },
  ssr: { noExternal: ['@pothos/core', 'graphql-scalars', 'graphql'] },
  test: {
    include: ['test/**/*.test.ts'],
  },
});
