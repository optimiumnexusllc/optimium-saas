declare const process: {
  env: {
    OPTIMIUM_BASIC_AUTH: string;
    OPTIMIUM_DOMAIN_API: string;
    OPTIMIUM_DOMAIN_WEB_APP: string;
    OPTIMIUM_DOMAIN_CDN: string;
    OPTIMIUM_DOMAIN_DOCS: string;
    OPTIMIUM_DOMAIN_WWW: string;
    OPTIMIUM_DOMAIN_ADMIN_PANEL: string;
    OPTIMIUM_DOMAIN_FLOWER: string;
    OPTIMIUM_DOMAIN_MCP: string;
    OPTIMIUM_CLOUDFRONT_CERTIFICATE_ARN: string;
    OPTIMIUM_CERTIFICATE_DOMAIN: string;
    OPTIMIUM_LOAD_BALANCER_CERTIFICATE_ARN: string;
    OPTIMIUM_HOSTED_ZONE_ID: string;
    OPTIMIUM_HOSTED_ZONE_NAME: string;
    PROJECT_NAME: string;
    ENV_STAGE: string;
    VERSION: string;
    OPTIMIUM_TOOLS_ENABLED: string;
    OPTIMIUM_TOOLS_BASIC_AUTH: string;
    OPTIMIUM_TOOLS_HOSTED_ZONE_NAME: string;
    OPTIMIUM_TOOLS_HOSTED_ZONE_ID: string;
    OPTIMIUM_TOOLS_DOMAIN_VERSION_MATRIX: string;
    OPTIMIUM_CI_MODE: string;
    OPTIMIUM_CI_PROVIDER: string;
    OPTIMIUM_CI_REPO: string;
    OPTIMIUM_CI_BITBUCKET_WORKSPACE_UUID: string;
    // AI Assistant configuration
    OPTIMIUM_AI_ENABLED: string;
    OPTIMIUM_MCP_SERVER_URL: string;
  };
};

export interface EnvConfigHostedZone {
  id: string;
  name: string;
}

interface EnvConfigFileDomains {
  adminPanel: string;
  api: string;
  webApp: string;
  docs: string;
  www: string;
  cdn: string;
  flower: string;
  mcp: string;
}

interface ToolsDomains {
  versionMatrix: string | undefined;
}

export interface ToolsConfig {
  enabled: boolean;
  basicAuth: string | undefined;
  hostedZone: EnvConfigHostedZone;
  domains: ToolsDomains;
}

interface CertificatesConfig {
  cloudfrontCertificateArn: string;
  loadBalancerCertificateArn: string;
  domain: string;
}

/**
 * AI Assistant configuration.
 * To enable the AI Assistant feature:
 * 1. Set OPTIMIUM_AI_ENABLED=true
 * 2. Set OPTIMIUM_MCP_SERVER_URL to your MCP server URL
 * 3. Add OPENAI_API_KEY via `pnpm saas backend secrets`
 */
export interface AiConfig {
  enabled: boolean;
  mcpServerUrl: string | undefined;
}

interface EnvironmentVariables {
  [name: string]: string;
}

interface WebAppConfig {
  envVariables: EnvironmentVariables;
}

export enum CI_MODE {
  PARALLEL = 'parallel',
  SIMPLE = 'simple',
}

export enum CI_PROVIDER {
  GITHUB = 'github',
  BITBUCKET = 'bitbucket',
}

interface CIConfig {
  mode: CI_MODE;
  provider: CI_PROVIDER;
  repo: string;
  bitbucketWorkspaceUUID?: string;
}

export interface EnvironmentSettings {
  appBasicAuth: string | null | undefined;
  domains: EnvConfigFileDomains;
  envStage: string;
  hostedZone: EnvConfigHostedZone;
  projectName: string;
  projectEnvName: string;
  tools: ToolsConfig;
  version: string;
  webAppEnvVariables: EnvironmentVariables;
  certificates: CertificatesConfig;
  CIConfig: CIConfig;
  aiConfig: AiConfig;
}

interface ConfigFileContent {
  toolsConfig: ToolsConfig;
  webAppConfig: WebAppConfig;
  CIConfig: CIConfig;
}

export interface EnvConfigFileContent {
  hostedZone: EnvConfigHostedZone;
  basicAuth: string | null | undefined;
  domains: EnvConfigFileDomains;
  webAppConfig: WebAppConfig;
  certificates: CertificatesConfig;
}

async function readConfig(): Promise<ConfigFileContent> {
  const rawProvider = process.env.OPTIMIUM_CI_PROVIDER;

  if (!rawProvider) {
    throw new Error('OPTIMIUM_CI_PROVIDER env variable must be set (github or bitbucket)');
  }

  const validProviders = Object.values(CI_PROVIDER) as string[];
  if (!validProviders.includes(rawProvider)) {
    throw new Error(`OPTIMIUM_CI_PROVIDER must be "github" or "bitbucket", got: "${rawProvider}"`);
  }

  const provider = rawProvider as CI_PROVIDER; // safe: validated above

  const repo = process.env.OPTIMIUM_CI_REPO;
  if (!repo) {
    throw new Error('OPTIMIUM_CI_REPO env variable must be set');
  }

  const bitbucketWorkspaceUUID = process.env.OPTIMIUM_CI_BITBUCKET_WORKSPACE_UUID;
  if (provider === CI_PROVIDER.BITBUCKET && !bitbucketWorkspaceUUID) {
    throw new Error('OPTIMIUM_CI_BITBUCKET_WORKSPACE_UUID must be set when OPTIMIUM_CI_PROVIDER=bitbucket');
  }

  return {
    webAppConfig: {
      envVariables: {},
    },
    toolsConfig: {
      enabled: process.env.OPTIMIUM_TOOLS_ENABLED === 'true',
      basicAuth: process.env.OPTIMIUM_TOOLS_BASIC_AUTH,
      hostedZone: {
        id: process.env.OPTIMIUM_TOOLS_HOSTED_ZONE_ID || '',
        name: process.env.OPTIMIUM_TOOLS_HOSTED_ZONE_NAME || '',
      },
      domains: {
        versionMatrix: process.env.OPTIMIUM_TOOLS_DOMAIN_VERSION_MATRIX,
      },
    },
    CIConfig: {
      mode:
        process.env.OPTIMIUM_CI_MODE === CI_MODE.SIMPLE
          ? CI_MODE.SIMPLE
          : CI_MODE.PARALLEL,
      provider,
      repo,
      ...(bitbucketWorkspaceUUID ? { bitbucketWorkspaceUUID } : {}),
    },
  };
}

async function readEnvConfig(envStage: string): Promise<EnvConfigFileContent> {
  if (!process.env.OPTIMIUM_DOMAIN_API) {
    throw new Error('OPTIMIUM_DOMAIN_API env variable has to be defined');
  }

  const hostedZoneName = process.env.OPTIMIUM_HOSTED_ZONE_NAME ?? '';
  const certDomain = process.env.OPTIMIUM_CERTIFICATE_DOMAIN;
  const defaultDomain = certDomain ?? `${envStage}.${hostedZoneName}`;

  return {
    webAppConfig: {
      envVariables: {},
    },
    basicAuth: process.env.OPTIMIUM_BASIC_AUTH,
    domains: {
      api: process.env.OPTIMIUM_DOMAIN_API ?? `api.${defaultDomain}`,
      webApp: process.env.OPTIMIUM_DOMAIN_WEB_APP ?? `app.${defaultDomain}`,
      cdn: process.env.OPTIMIUM_DOMAIN_CDN ?? `cdn.${defaultDomain}`,
      docs: process.env.OPTIMIUM_DOMAIN_DOCS ?? `docs.${defaultDomain}`,
      www: process.env.OPTIMIUM_DOMAIN_WWW ?? `www.${defaultDomain}`,
      adminPanel: process.env.OPTIMIUM_DOMAIN_ADMIN_PANEL ?? `admin.${defaultDomain}`,
      flower: process.env.OPTIMIUM_DOMAIN_FLOWER ?? `flower.${defaultDomain}`,
      mcp: process.env.OPTIMIUM_DOMAIN_MCP ?? `mcp.${defaultDomain}`,
    },
    certificates: {
      cloudfrontCertificateArn: process.env.OPTIMIUM_CLOUDFRONT_CERTIFICATE_ARN ?? '',
      domain: certDomain ?? '',
      loadBalancerCertificateArn:
        process.env.OPTIMIUM_LOAD_BALANCER_CERTIFICATE_ARN ?? '',
    },
    hostedZone: {
      id: process.env.OPTIMIUM_HOSTED_ZONE_ID ?? '',
      name: hostedZoneName,
    },
  };
}

export async function loadEnvSettings(): Promise<EnvironmentSettings> {
  const projectName = process.env.PROJECT_NAME;
  const envStage = process.env.ENV_STAGE;
  const version = process.env.VERSION;

  if (!envStage) {
    throw new Error('Environmental variable ENV_STAGE is undefined!');
  }

  if (!version) {
    throw new Error('Environmental variable VERSION is undefined!');
  }

  const config = await readConfig();
  const envConfig = await readEnvConfig(envStage);

  return {
    envStage,
    projectName,
    version,
    projectEnvName: `${projectName}-${envStage}`,
    tools: config.toolsConfig,
    appBasicAuth: envConfig.basicAuth,
    hostedZone: envConfig.hostedZone,
    domains: envConfig.domains,
    webAppEnvVariables: {
      ...(config?.webAppConfig?.envVariables || {}),
      ...(envConfig?.webAppConfig?.envVariables || {}),
    },
    certificates: envConfig.certificates,
    CIConfig: config.CIConfig,
    aiConfig: {
      enabled: process.env.OPTIMIUM_AI_ENABLED === 'true',
      mcpServerUrl: process.env.OPTIMIUM_MCP_SERVER_URL,
    },
  };
}
