import { RoutesConfig as ContentfulRoutesConfig } from '@optimium/webapp-contentful/config/routes';
import { RoutesConfig as CoreRoutesConfig } from '@optimium/webapp-core/config/routes';
import { getLocalePath } from '@optimium/webapp-core/utils/path';
import { RoutesConfig as CrudDemoRoutesConfig } from '@optimium/webapp-crud-demo/config/routes';
import { RoutesConfig as FinancesRoutesConfig } from '@optimium/webapp-finances/config/routes';
import { RoutesConfig as GenerativeAIRoutesConfig } from '@optimium/webapp-generative-ai/config/routes';
import { RoutesConfig as TenantsRoutesConfig } from '@optimium/webapp-tenants/config/routes';

export const LANG_PREFIX = `/:lang?/*`;
export const TENANT_PREFIX = `:tenantId?/*`;

export const RoutesConfig = {
  ...CoreRoutesConfig,
  documents: 'documents',
  ...TenantsRoutesConfig,
  ...GenerativeAIRoutesConfig,
  ...ContentfulRoutesConfig,
  ...CrudDemoRoutesConfig,
  ...FinancesRoutesConfig,
  //<-- INJECT ROUTE DEFINITION -->
};

export const NO_NAVIGATION_ROUTES = [
  RoutesConfig.login,
  RoutesConfig.logout,
  RoutesConfig.signup,
  RoutesConfig.validateOtp,
  RoutesConfig.confirmEmail,
  RoutesConfig.passwordReset.index,
  RoutesConfig.passwordReset.confirm,
  RoutesConfig.ssoLogin,
  RoutesConfig.ssoCallback,
  RoutesConfig.ssoError,
].map(getLocalePath);
