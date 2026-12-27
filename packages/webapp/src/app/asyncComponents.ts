import { asyncComponent } from '@optimium/webapp-core/utils/asyncComponent';

export const Home = asyncComponent(() => import('../routes/home'));
export const NotFound = asyncComponent(() => import('../routes/notFound'));
export const Signup = asyncComponent(() => import('../routes/auth/signup'));
export const Login = asyncComponent(() => import('../routes/auth/login'));
export const Logout = asyncComponent(() => import('../routes/auth/logout'));
export const Profile = asyncComponent(() => import('../routes/profile'));
export const ConfirmEmail = asyncComponent(() => import('../routes/auth/confirmEmail'));
export const SSOCallback = asyncComponent(() => import('../routes/auth/ssoCallback'));
export const SSOError = asyncComponent(() => import('../routes/auth/ssoError'));
export const SSOLogin = asyncComponent(() => import('../routes/auth/ssoLogin'));

// The operator console is loaded only when it is opened
export const Admin = asyncComponent(() => import('../routes/admin/admin.component'));
export const AdminOverview = asyncComponent(() => import('../routes/admin/pages/overview.component'));
export const AdminOrganizations = asyncComponent(() => import('../routes/admin/pages/organizations.component'));
export const AdminOrganization = asyncComponent(() => import('../routes/admin/pages/organization.component'));
export const AdminUsers = asyncComponent(() => import('../routes/admin/pages/users.component'));
export const AdminMessages = asyncComponent(() => import('../routes/admin/pages/messages.component'));
export const AdminActivity = asyncComponent(() => import('../routes/admin/pages/activity.component'));
//<-- IMPORT ROUTE -->
