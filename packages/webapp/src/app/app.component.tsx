import { DemoItem, DemoItems, PrivacyPolicy, TermsAndConditions } from '@optimium/webapp-contentful/routes';
import { DEFAULT_LOCALE } from '@optimium/webapp-core/config/i18n';
import { DynamicIntlProvider } from '@optimium/webapp-core/providers';
import { CrudDemoItem } from '@optimium/webapp-crud-demo/routes';
import { Documents } from '@optimium/webapp-documents/routes';
import { ActiveSubscriptionContext } from '@optimium/webapp-finances/components/activeSubscriptionContext';
import {
  CancelSubscription,
  CurrentSubscriptionContent,
  EditPaymentMethod,
  EditSubscription,
  PaymentConfirm,
  PaymentMethodContent,
  Subscriptions,
  TransactionHistory,
  TransactionsHistoryContent,
} from '@optimium/webapp-finances/routes';
import { SaasIdeas } from '@optimium/webapp-generative-ai/routes';
import { ActiveTenantRoute } from '@optimium/webapp-tenants/components/routes/activeTenantRoute';
import { PermissionAuthRoute } from '@optimium/webapp-tenants/components/routes/permissionAuthRoute';
import { TenantBackupSettings } from '@optimium/webapp-backup';
import {
  AccessDenied,
  AddTenantForm,
  TenantActivityLogs,
  TenantDevelopers,
  TenantGeneralSettings,
  TenantInvitation,
  TenantMembers,
  TenantRoles,
  TenantSecuritySettings,
  TenantSettings,
} from '@optimium/webapp-tenants/routes';
import { Route, Routes } from 'react-router-dom';

import { Role } from '../modules/auth/auth.types';
import { PasswordReset } from '../routes/auth/passwordReset';
import ValidateOtp from '../routes/auth/validateOtp';
import { AnonymousRoute, AuthRoute } from '../shared/components/routes';
import {
  Admin,
  AdminActivity,
  AdminMessages,
  AdminOrganization,
  AdminOrganizations,
  AdminOverview,
  AdminUsers,
  ConfirmEmail,
  Home,
  Login,
  Logout,
  NotFound,
  Profile,
  Signup,
  SSOCallback,
  SSOError,
  SSOLogin,
} from './asyncComponents';
import { LegalPage } from './components/legalPage';
import { LANG_PREFIX, RoutesConfig, TENANT_PREFIX } from './config/routes';
import { ValidRoutesProviders } from './providers';

export const App = () => {
  return (
    <Routes>
      <Route element={<ValidRoutesProviders />}>
        <Route path={LANG_PREFIX}>
          <Route path={RoutesConfig.logout} element={<Logout />} />

          <Route element={<AnonymousRoute />}>
            <Route path={RoutesConfig.signup} element={<Signup />} />
            <Route path={RoutesConfig.login} element={<Login />} />
            <Route path={RoutesConfig.validateOtp} element={<ValidateOtp />} />
            {/* SSO routes - accessible without authentication */}
            <Route path={RoutesConfig.ssoLogin} element={<SSOLogin />} />
            <Route path={RoutesConfig.ssoCallback} element={<SSOCallback />} />
            <Route path={RoutesConfig.ssoError} element={<SSOError />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path={TENANT_PREFIX} element={<AuthRoute />}>
            <Route element={<ActiveTenantRoute />}>
              <Route index element={<Home />} />
              {/* Organization Settings - each sub-route has its own permission check */}
              <Route element={<PermissionAuthRoute permissions={['org.settings.view', 'members.view', 'org.roles.view', 'security.view', 'security.logs.view', 'developers.manage']} mode="any" />}>
                <Route element={<TenantSettings />}>
                  {/* Members route - requires members.view */}
                  <Route element={<PermissionAuthRoute permissions="members.view" />}>
                    <Route path={RoutesConfig.tenant.settings.members} element={<TenantMembers />} />
                  </Route>
                  {/* General settings - requires org.settings.view */}
                  <Route element={<PermissionAuthRoute permissions="org.settings.view" />}>
                    <Route path={RoutesConfig.tenant.settings.general} element={<TenantGeneralSettings />} />
                  </Route>
                  {/* Security settings - requires security.view */}
                  <Route element={<PermissionAuthRoute permissions="security.view" />}>
                    <Route path={RoutesConfig.tenant.settings.security} element={<TenantSecuritySettings />} />
                  </Route>
                  {/* Activity logs - requires security.logs.view */}
                  <Route element={<PermissionAuthRoute permissions="security.logs.view" />}>
                    <Route path={RoutesConfig.tenant.settings.activityLogs} element={<TenantActivityLogs />} />
                  </Route>
                  {/* Roles management - requires org.roles.view to see, org.roles.manage to edit */}
                  <Route element={<PermissionAuthRoute permissions="org.roles.view" />}>
                    <Route path={RoutesConfig.tenant.settings.roles} element={<TenantRoles />} />
                  </Route>
                  {/* API keys and webhooks - requires developers.manage */}
                  <Route element={<PermissionAuthRoute permissions="developers.manage" />}>
                    <Route path={RoutesConfig.tenant.settings.developers} element={<TenantDevelopers />} />
                  </Route>
                  {/* Backup settings - requires backup.view */}
                  <Route element={<PermissionAuthRoute permissions="backup.view" />}>
                    <Route path={RoutesConfig.tenant.settings.backup} element={<TenantBackupSettings />} />
                  </Route>
                </Route>
              </Route>
              {/* Billing/Subscriptions - requires billing.view */}
              <Route element={<PermissionAuthRoute permissions="billing.view" />}>
                <Route element={<ActiveSubscriptionContext />}>
                  <Route element={<Subscriptions />}>
                    <Route index path={RoutesConfig.subscriptions.index} element={<CurrentSubscriptionContent />} />
                    <Route path={RoutesConfig.subscriptions.paymentMethods.index} element={<PaymentMethodContent />} />
                    <Route
                      path={RoutesConfig.subscriptions.transactionHistory.index}
                      element={<TransactionsHistoryContent />}
                    />
                  </Route>
                  <Route path={RoutesConfig.subscriptions.currentSubscription.edit} element={<EditSubscription />} />
                  <Route path={RoutesConfig.subscriptions.currentSubscription.cancel} element={<CancelSubscription />} />
                  <Route path={RoutesConfig.subscriptions.paymentMethods.edit} element={<EditPaymentMethod />} />
                </Route>
                <Route path={RoutesConfig.finances.paymentConfirm} element={<PaymentConfirm />} />
                <Route path={RoutesConfig.subscriptions.transactionHistory.history} element={<TransactionHistory />} />
              </Route>
              {/* Content Items - protected by features.content.view */}
              <Route element={<PermissionAuthRoute permissions="features.content.view" />}>
                <Route path={RoutesConfig.demoItems} element={<DemoItems />} />
                <Route path={RoutesConfig.demoItem} element={<DemoItem routesConfig={{ notFound: RoutesConfig.notFound, list: RoutesConfig.demoItems }} />} />
              </Route>
              {/* CRUD Demo - protected by features.crud.view */}
              <Route element={<PermissionAuthRoute permissions="features.crud.view" />}>
                <Route path={RoutesConfig.crudDemoItem.index} element={<CrudDemoItem routesConfig={RoutesConfig} />} />
              </Route>
              {/* Documents - protected by features.documents.view */}
              <Route element={<PermissionAuthRoute permissions="features.documents.view" />}>
                <Route path={RoutesConfig.documents} element={<Documents />} />
              </Route>
              {/* OpenAI Integration - protected by features.ai.use */}
              <Route element={<PermissionAuthRoute permissions="features.ai.use" />}>
                <Route path={RoutesConfig.saasIdeas} element={<SaasIdeas />} />
              </Route>
              <Route path={RoutesConfig.tenant.accessDenied} element={<AccessDenied />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>

          <Route element={<AuthRoute />}>
            <Route path={RoutesConfig.profile} element={<Profile />} />
            <Route path={RoutesConfig.addTenant} element={<AddTenantForm />} />
            <Route path={RoutesConfig.tenantInvitation} element={<TenantInvitation />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<AuthRoute allowedRoles={Role.ADMIN} />}>
            <Route path={RoutesConfig.admin.index} element={<Admin />}>
              <Route index element={<AdminOverview />} />
              <Route path={RoutesConfig.admin.getRelativeUrl('organizations')} element={<AdminOrganizations />} />
              <Route path={RoutesConfig.admin.getRelativeUrl('organization')} element={<AdminOrganization />} />
              <Route path={RoutesConfig.admin.getRelativeUrl('users')} element={<AdminUsers />} />
              <Route path={RoutesConfig.admin.getRelativeUrl('messages')} element={<AdminMessages />} />
              <Route path={RoutesConfig.admin.getRelativeUrl('activity')} element={<AdminActivity />} />
            </Route>
          </Route>

          <Route path={RoutesConfig.confirmEmail} element={<ConfirmEmail />} />
          <Route path={RoutesConfig.privacyPolicy} element={<LegalPage page="privacy" fallback={<PrivacyPolicy />} />} />
          <Route path={RoutesConfig.termsAndConditions} element={<LegalPage page="terms" fallback={<TermsAndConditions />} />} />
          <Route path={RoutesConfig.passwordReset.index} element={<PasswordReset />} />
        </Route>

        {/* <-- INJECT ROUTE --> */}

        <Route
          path="*"
          element={
            <DynamicIntlProvider locale={DEFAULT_LOCALE}>
              <NotFound />
            </DynamicIntlProvider>
          }
        />
      </Route>
    </Routes>
  );
};

export default App;
