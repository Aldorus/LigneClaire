import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { dedupe: ['graphql'] },
  ssr: { noExternal: ['@pothos/core', 'graphql-scalars', 'graphql'] },
  test: {
    include: ['test/**/*.test.ts'],
  },
});
