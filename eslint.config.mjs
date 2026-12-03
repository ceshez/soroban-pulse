import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.next/**', '**/node_modules/**'] },
  ...tseslint.configs.recommended,
  {
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@pulse/web', '@pulse/web/*', '@pulse/mcp-server', '@pulse/mcp-server/*'], message: 'Apps must not import each other.' },
          { group: ['../../apps/*', '../../../apps/*'], message: 'Packages must not import apps.' }
        ]
      }]
    }
  }
);
