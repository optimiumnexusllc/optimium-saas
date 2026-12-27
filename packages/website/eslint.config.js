import baseConfig from '../../eslint.config.js';

export default [
  ...baseConfig,
  { ignores: ['dist', '.astro'] },
  {
    files: ['**/*.ts', '**/*.js'],
    rules: {
      // The brand and the prices have one source for the whole repository, outside of this package on purpose
      '@nx/enforce-module-boundaries': 'off',
    },
  },
];
