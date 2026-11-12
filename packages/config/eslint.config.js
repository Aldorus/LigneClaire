import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

/**
 * Shared ESLint (flat) config. Apps/packages re-export it and
 * add their own layers (React, etc.).
 */
export const base = tseslint.config(
  { ignores: ['dist/**', 'build/**', '.turbo/**', '**/__generated__/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.node },
    },
  },
  prettier,
);

export default base;
