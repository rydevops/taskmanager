import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: ['dist/**', 'build/**', 'node_modules/**', 'coverage/**'],
  },
  js.configs.recommended,
  {
    // Plain Node config/tooling scripts: linted, but without type-aware
    // rules since they fall outside tsconfig.json's `include`.
    files: ['eslint.config.js'],
  },
  {
    files: ['src/**/*.ts', 'test/**/*.ts', 'scripts/**/*.js', 'vite.config.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // House rule (AGENT.md): TypeScript code must not use the `any` type.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  prettier,
);
