import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

// FR3.3 / FR3.4: only the resource layer (src/resources/**) may talk to Supabase.
const supabaseImportRestriction = {
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          group: ['@supabase/supabase-js', '@supabase/*'],
          message:
            'Only modules in src/resources/ may import Supabase. Use a resource hook (src/resources/useArticle.ts) instead.',
        },
        {
          group: [
            '**/supabaseClient',
            '**/supabaseClient.ts',
            '**/editorialClient',
            '**/editorialClient.ts',
          ],
          message:
            'Only modules in src/resources/ may import the Supabase client. Use a resource hook instead.',
        },
      ],
    },
  ],
};

export default tseslint.config(
  {
    ignores: [
      'dist',
      'coverage',
      'node_modules',
      'supabase/.temp',
      'supabase/.branches',
      // Framework and tooling folders, not application code.
      '.claude',
      '.thadeus',
      'aidlc',
    ],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/resources/**'],
    rules: supabaseImportRestriction,
  },
  {
    files: ['supabase/functions/**/*.ts'],
    languageOptions: {
      globals: { ...globals.browser, Deno: 'readonly' },
    },
  },
  {
    files: ['*.config.{ts,js}', 'cypress/**/*.ts'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
);
