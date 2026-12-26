import { EnvironmentSettings } from '@optimium/infra-core';

export function getMcpServerServiceName(envSettings: EnvironmentSettings) {
  return `${envSettings.projectEnvName}-mcp-server`;
}
