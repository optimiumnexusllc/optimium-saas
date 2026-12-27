import { useQuery } from '@apollo/client/react';
import { PageHeadline } from '@optimium/webapp-core/components/pageHeadline';
import { PageLayout } from '@optimium/webapp-core/components/pageLayout';
import { Skeleton } from '@optimium/webapp-core/components/ui/skeleton';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { cn } from '@optimium/webapp-core/lib/utils';
import { Helmet } from 'react-helmet-async';
import { FormattedMessage, useIntl } from 'react-intl';
import { NavLink, Outlet } from 'react-router-dom';

import { RoutesConfig } from '../../app/config/routes';
import { operatorAccessQuery } from './admin.graphql';
import { LoadError } from './components/loadError';
import { StrongSessionRequired } from './components/strongSessionRequired';

const TABS = [
  { path: RoutesConfig.admin.index, label: <FormattedMessage defaultMessage="Overview" id="Admin / Overview tab" /> },
  {
    path: RoutesConfig.admin.organizations,
    label: <FormattedMessage defaultMessage="Organizations" id="Admin / Organizations tab" />,
  },
  { path: RoutesConfig.admin.users, label: <FormattedMessage defaultMessage="Users" id="Admin / Users tab" /> },
  { path: RoutesConfig.admin.messages, label: <FormattedMessage defaultMessage="Messages" id="Admin / Messages tab" /> },
  {
    path: RoutesConfig.admin.activity,
    label: <FormattedMessage defaultMessage="Action log" id="Admin / Action log tab" />,
  },
];

/** Frame of the operator console. The server checks the rights again for each request: this only explains a refusal. */
export const Admin = () => {
  const intl = useIntl();
  const generateLocalePath = useGenerateLocalePath();
  const { data, error, refetch } = useQuery(operatorAccessQuery, { fetchPolicy: 'network-only' });
  const access = data?.operatorAccess;

  const renderContent = () => {
    if (error) return <LoadError onRetry={() => void refetch()} />;
    if (!access) return <Skeleton className="h-64 w-full" />;
    if (!access.hasStrongSession) return <StrongSessionRequired />;

    return (
      <>
        <nav
          aria-label={intl.formatMessage({ defaultMessage: 'Console sections', id: 'Admin / Navigation label' })}
          className="-mx-1 flex gap-1 overflow-x-auto border-b px-1"
        >
          {TABS.map(({ path, label }) => (
            <NavLink
              key={path}
              to={generateLocalePath(path)}
              end={path === RoutesConfig.admin.index}
              className={({ isActive }) =>
                cn(
                  '-mb-px whitespace-nowrap rounded-t-md border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  isActive && 'border-primary text-foreground'
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <Outlet />
      </>
    );
  };

  return (
    <PageLayout>
      <Helmet title={intl.formatMessage({ defaultMessage: 'Operator console', id: 'Admin / Page title' })} />
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <PageHeadline
          header={<FormattedMessage defaultMessage="Operator console" id="Admin / Page title" />}
          subheader={
            <FormattedMessage
              defaultMessage="Every organization of the platform. Reserved to your team: suspensions are recorded in the action log."
              id="Admin / Page description"
            />
          }
        />
        {renderContent()}
      </div>
    </PageLayout>
  );
};

export default Admin;
