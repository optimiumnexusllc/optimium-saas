import { EnvironmentSettings } from '@optimium/infra-core';

export function getApiServiceName(envSettings: EnvironmentSettings) {
  return `${envSettings.projectEnvName}-api`;
}
