import { useQuery } from '@apollo/client/react';
import { TenantUserRole } from '@optimium/webapp-api-client';
import { Link } from '@optimium/webapp-core/components/buttons';
import { PageLayout } from '@optimium/webapp-core/components/pageLayout';
import { Paragraph } from '@optimium/webapp-core/components/typography';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@optimium/webapp-core/components/ui/card';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ChartContainer,
  ChartEmptyState,
  ChartTooltip,
  ResponsiveContainer,
  StatCard,
  XAxis,
  YAxis,
  axisDefaults,
  chartColors,
  gridDefaults,
} from '@optimium/webapp-core/components/ui/chart';
import { Skeleton } from '@optimium/webapp-core/components/ui/skeleton';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { TenantRoleAccess } from '@optimium/webapp-tenants/components/tenantRoleAccess';
import { useGenerateTenantPath, useTenantRoles } from '@optimium/webapp-tenants/hooks';
import { useCurrentTenant } from '@optimium/webapp-tenants/providers';
import { ArrowUpRight, Bell, Database, FileText, LayoutDashboard, Users } from 'lucide-react';
import { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { FormattedMessage, useIntl } from 'react-intl';

import { RoutesConfig } from '../../app/config/routes';
import { useAuth } from '../../shared/hooks';
import { GettingStarted } from './gettingStarted';
import { dashboardStatsQuery } from './home.graphql';

type DashboardItem = {
  title: string;
  subtitle: string;
  link: string;
  roleAccess?: TenantUserRole[];
};

export const Home = () => {
  const intl = useIntl();
  const generateLocalePath = useGenerateLocalePath();
  const generateTenantPath = useGenerateTenantPath();
  const { data: currentTenant } = useCurrentTenant();
  const { currentUser } = useAuth();
  const { roleTranslations } = useTenantRoles();

  const { data: statsData, loading: statsLoading } = useQuery(dashboardStatsQuery, {
    variables: { tenantId: currentTenant?.id ?? '' },
    skip: !currentTenant,
    fetchPolicy: 'cache-and-network',
  });

  // Process statistics from real data
  const stats = useMemo(() => {
    const crudItems = statsData?.allCrudDemoItems?.edges?.length ?? 0;
    const documents = statsData?.allDocumentDemoItems?.edges?.length ?? 0;
    const notifications = statsData?.allNotifications?.edges?.length ?? 0;
    const unreadNotifications =
      statsData?.allNotifications?.edges?.filter((e) => !e?.node?.readAt)?.length ?? 0;
    const members = statsData?.tenant?.userMemberships?.filter((m) => m?.invitationAccepted)?.length ?? 0;
    const pendingInvites = statsData?.tenant?.userMemberships?.filter((m) => !m?.invitationAccepted)?.length ?? 0;

    return { crudItems, documents, notifications, unreadNotifications, members, pendingInvites };
  }, [statsData]);

  // Generate activity data from notifications (group by day)
  const activityData = useMemo(() => {
    const notifications = statsData?.allNotifications?.edges ?? [];
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        day: intl.formatDate(date, { weekday: 'short' }),
        date: date.toISOString().split('T')[0],
        count: 0,
      };
    });

    notifications.forEach((edge) => {
      if (!edge?.node?.createdAt) return;
      const notifDate = new Date(edge.node.createdAt).toISOString().split('T')[0];
      const dayData = last7Days.find((d) => d.date === notifDate);
      if (dayData) dayData.count += 1;
    });

    return last7Days;
  }, [statsData, intl]);

  const roleDistribution = useMemo(() => {
    const memberships = statsData?.tenant?.userMemberships ?? [];
    return [TenantUserRole.OWNER, TenantUserRole.ADMIN, TenantUserRole.MEMBER].map((role) => ({
      role,
      count: memberships.filter((membership) => membership?.role === role).length,
    }));
  }, [statsData]);
  const memberships = roleDistribution.reduce((sum, { count }) => sum + count, 0);

  const dashboardItems: DashboardItem[] = [
    {
      title: intl.formatMessage({ defaultMessage: 'Payments', id: 'Home / Payments / Title' }),
      subtitle: intl.formatMessage({
        defaultMessage: 'Pay a one-off amount by card.',
        id: 'Home / Payments / Description',
      }),
      link: generateTenantPath(RoutesConfig.finances.paymentConfirm),
      roleAccess: [TenantUserRole.OWNER, TenantUserRole.ADMIN],
    },
    {
      title: intl.formatMessage({ defaultMessage: 'Subscriptions', id: 'Home / Subscriptions / Title' }),
      subtitle: intl.formatMessage({
        defaultMessage: 'Choose a plan and see your invoices.',
        id: 'Home / Subscriptions / Description',
      }),
      link: generateTenantPath(RoutesConfig.subscriptions.index),
      roleAccess: [TenantUserRole.OWNER, TenantUserRole.ADMIN],
    },
    {
      title: intl.formatMessage({ defaultMessage: 'Open AI integration', id: 'Home / Open AI / Title' }),
      subtitle: intl.formatMessage({
        defaultMessage: 'Get ideas from an AI model.',
        id: 'Home / Open AI / Description',
      }),
      link: generateLocalePath(RoutesConfig.saasIdeas),
    },
    {
      title: intl.formatMessage({ defaultMessage: 'Content items', id: 'Home / CMD items / Title' }),
      subtitle: intl.formatMessage({
        defaultMessage: 'Read the content published by your team.',
        id: 'Home / CMD items / Description',
      }),
      link: generateLocalePath(RoutesConfig.demoItems),
    },
    {
      title: intl.formatMessage({ defaultMessage: 'Documents', id: 'Home / Documents / Title' }),
      subtitle: intl.formatMessage({
        defaultMessage: 'Store and share your files.',
        id: 'Home / Documents / Description',
      }),
      link: generateLocalePath(RoutesConfig.documents),
    },
    {
      title: intl.formatMessage({ defaultMessage: 'CRUD', id: 'Home / CRUD / Title' }),
      subtitle: intl.formatMessage({
        defaultMessage: 'Create, edit and organize your items.',
        id: 'Home / CRUD / Description',
      }),
      link: generateLocalePath(RoutesConfig.crudDemoItem.list),
    },
  ];

  const renderItem = (item: DashboardItem, key: number) => (
    <TenantRoleAccess allowedRoles={item.roleAccess} key={key}>
      <Link navLink to={item.link} className="group block h-full">
        <Card className="h-full transition-all duration-200 hover:border-primary/50 hover:shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <CardTitle className="text-lg font-semibold">{item.title}</CardTitle>
              <ArrowUpRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" />
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-sm leading-relaxed">{item.subtitle}</CardDescription>
          </CardContent>
        </Card>
      </Link>
    </TenantRoleAccess>
  );

  const hasActivityData = activityData.some((d) => d.count > 0);

  return (
    <PageLayout>
      <Helmet
        title={intl.formatMessage({
          defaultMessage: 'Homepage',
          id: 'Home / page title',
        })}
      />

      <div className="mx-auto w-full max-w-7xl space-y-8">
        {/* Hero Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold tracking-tight">
              <FormattedMessage defaultMessage="Dashboard" id="Home / header" />
            </h1>
          </div>
          <Paragraph className="text-lg text-muted-foreground">
            {currentUser?.firstName ? (
              <FormattedMessage
                defaultMessage="Hello {name}, here is what is happening in your organization."
                id="Home / Greeting"
                values={{ name: currentUser.firstName }}
              />
            ) : (
              <FormattedMessage
                defaultMessage="Here is what is happening in your organization."
                id="Home / Greeting without name"
              />
            )}
          </Paragraph>
        </div>

        {!statsLoading && statsData && (
          <GettingStarted
            hasTeam={memberships > 1}
            hasTwoFactor={Boolean(currentUser?.otpEnabled)}
            hasItems={stats.crudItems > 0}
          />
        )}

        {/* Statistics Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statsLoading ? (
            <>
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-32 rounded-xl" />
              ))}
            </>
          ) : (
            <>
              <StatCard
                title={intl.formatMessage({ defaultMessage: 'CRUD Items', id: 'Dashboard / CRUD Items' })}
                value={stats.crudItems}
                description={intl.formatMessage({
                  defaultMessage: 'Total items in your organization',
                  id: 'Dashboard / CRUD Items description',
                })}
                icon={<Database className="h-5 w-5" />}
              />
              <StatCard
                title={intl.formatMessage({ defaultMessage: 'Documents', id: 'Dashboard / Documents' })}
                value={stats.documents}
                description={intl.formatMessage({
                  defaultMessage: 'Uploaded files',
                  id: 'Dashboard / Documents description',
                })}
                icon={<FileText className="h-5 w-5" />}
              />
              <StatCard
                title={intl.formatMessage({ defaultMessage: 'Team Members', id: 'Dashboard / Team Members' })}
                value={stats.members}
                description={
                  stats.pendingInvites > 0
                    ? intl.formatMessage(
                        { defaultMessage: '{count} pending invites', id: 'Dashboard / Pending invites' },
                        { count: stats.pendingInvites }
                      )
                    : intl.formatMessage({
                        defaultMessage: 'Active members',
                        id: 'Dashboard / Active members',
                      })
                }
                icon={<Users className="h-5 w-5" />}
              />
              <StatCard
                title={intl.formatMessage({ defaultMessage: 'Notifications', id: 'Dashboard / Notifications' })}
                value={stats.notifications}
                description={
                  stats.unreadNotifications > 0
                    ? intl.formatMessage(
                        { defaultMessage: '{count} unread', id: 'Dashboard / Unread notifications' },
                        { count: stats.unreadNotifications }
                      )
                    : intl.formatMessage({
                        defaultMessage: 'All caught up!',
                        id: 'Dashboard / All caught up',
                      })
                }
                icon={<Bell className="h-5 w-5" />}
              />
            </>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <ChartContainer
            title={intl.formatMessage({ defaultMessage: 'Activity Overview', id: 'Dashboard / Activity title' })}
            description={intl.formatMessage({
              defaultMessage: 'Notifications over the last 7 days',
              id: 'Dashboard / Activity description',
            })}
            className="lg:col-span-2"
          >
            {statsLoading ? (
              <Skeleton className="h-64" />
            ) : hasActivityData ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={activityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} {...gridDefaults} />
                  <XAxis dataKey="day" {...axisDefaults} tickLine={false} axisLine={false} dy={10} />
                  <YAxis {...axisDefaults} tickLine={false} axisLine={false} allowDecimals={false} dx={-10} />
                  <ChartTooltip />
                  <Bar
                    dataKey="count"
                    name={intl.formatMessage({ defaultMessage: 'Notifications', id: 'Dashboard / Notifications' })}
                    fill={chartColors.primary}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={44}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState
                message={intl.formatMessage({
                  defaultMessage: 'No activity in the last 7 days',
                  id: 'Dashboard / No activity',
                })}
              />
            )}
          </ChartContainer>

          <ChartContainer
            title={intl.formatMessage({ defaultMessage: 'Team Roles', id: 'Dashboard / Roles title' })}
            description={intl.formatMessage({
              defaultMessage: 'Distribution of team member roles',
              id: 'Dashboard / Roles description',
            })}
          >
            {statsLoading ? (
              <Skeleton className="h-48" />
            ) : (
              <dl className="space-y-5">
                {roleDistribution.map(({ role, count }) => (
                  <div key={role} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <dt className="text-muted-foreground">{roleTranslations[role]}</dt>
                      <dd className="font-medium tabular-nums">{count}</dd>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${memberships ? (100 * count) / memberships : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </dl>
            )}
          </ChartContainer>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">
            {intl.formatMessage({ defaultMessage: 'Available Features', id: 'Home / Features / Title' })}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{dashboardItems.map(renderItem)}</div>
        </div>
      </div>
    </PageLayout>
  );
};
