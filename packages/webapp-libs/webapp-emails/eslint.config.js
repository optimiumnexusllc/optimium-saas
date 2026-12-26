const webappCoreConfig = require('@optimium/webapp-core/eslint.config.js');

module.exports = [
  ...webappCoreConfig,
  {
    ignores: ['build/*'],
  },
];
