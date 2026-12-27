import { useQuery } from '@apollo/client/react';
import { Link } from '@optimium/webapp-core/components/buttons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ChartContainer,
  ChartEmptyState,
  ChartTooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
  axisDefaults,
  chartColors,
  gridDefaults,
} from '@optimium/webapp-core/components/ui/chart';
import { Skeleton } from '@optimium/webapp-core/components/ui/skeleton';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { ReactNode } from 'react';
import { FormattedMessage, FormattedNumber, useIntl } from 'react-intl';

import { RoutesConfig } from '../../../app/config/routes';
import { operatorOverviewQuery } from '../admin.graphql';
import { LoadError } from '../components/loadError';
import { ServicesPanel } from '../components/servicesPanel';

type FigureProps = { label: ReactNode; value: number; to: string; note?: ReactNode };

const Figure = ({ label, value, to, note }: FigureProps) => (
  <div className="min-w-0 border-l-2 border-primary/30 pl-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="mt-1">
      <Link className="h-auto p-0 text-3xl font-semibold tabular-nums tracking-tight text-foreground" to={to}>
        <FormattedNumber value={value} />
      </Link>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </dd>
  </div>
);

export const OverviewPage = () => {
  const intl = useIntl();
  const generateLocalePath = useGenerateLocalePath();
  const { data, error, refetch } = useQuery(operatorOverviewQuery, { fetchPolicy: 'cache-and-network' });
  const overview = data?.operatorOverview;

  if (error) return <LoadError onRetry={() => void refetch()} />;
  if (!overview) return <Skeleton className="h-96 w-full" />;

  const signups = overview.signups.map(({ day, count }) => ({
    // Noon: the day stays the same in every time zone
    day: intl.formatDate(`${day}T12:00:00`, { day: 'numeric', month: 'short' }),
    count,
  }));

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
        <Figure
          label={<FormattedMessage defaultMessage="Organizations" id="Admin / Organizations figure" />}
          value={overview.organizationCount}
          to={generateLocalePath(RoutesConfig.admin.organizations)}
        />
        <Figure
          label={<FormattedMessage defaultMessage="Suspended organizations" id="Admin / Suspended figure" />}
          value={overview.suspendedOrganizationCount}
          to={`${generateLocalePath(RoutesConfig.admin.organizations)}?filter=on`}
        />
        <Figure
          label={<FormattedMessage defaultMessage="Users" id="Admin / Users figure" />}
          value={overview.userCount}
          to={generateLocalePath(RoutesConfig.admin.users)}
          note={
            <FormattedMessage
              defaultMessage="{count} in 30 days"
              id="Admin / Recent users"
              values={{ count: intl.formatNumber(overview.recentUserCount, { signDisplay: 'exceptZero' }) }}
            />
          }
        />
        <Figure
          label={<FormattedMessage defaultMessage="Messages to handle" id="Admin / Messages figure" />}
          value={overview.newMessageCount}
          to={`${generateLocalePath(RoutesConfig.admin.messages)}?filter=on`}
        />
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        <ChartContainer
          className="lg:col-span-2"
          title={intl.formatMessage({ defaultMessage: 'Sign-ups in the last 30 days', id: 'Admin / Sign-ups title' })}
        >
          {overview.recentUserCount > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={signups} margin={{ left: -24, right: 0 }}>
                <CartesianGrid {...gridDefaults} vertical={false} />
                <XAxis dataKey="day" {...axisDefaults} tickLine={false} minTickGap={24} />
                <YAxis allowDecimals={false} {...axisDefaults} axisLine={false} tickLine={false} />
                <ChartTooltip />
                <Bar
                  dataKey="count"
                  name={intl.formatMessage({ defaultMessage: 'Sign-ups', id: 'Admin / Sign-ups' })}
                  fill={chartColors.primary}
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmptyState
              message={intl.formatMessage({
                defaultMessage: 'Nobody has signed up in the last 30 days.',
                id: 'Admin / No sign-up',
              })}
            />
          )}
        </ChartContainer>

        <ServicesPanel />
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          <FormattedMessage defaultMessage="Active subscriptions" id="Admin / Subscriptions title" />
        </h2>
        {overview.plans.length > 0 ? (
          <dl className="max-w-md divide-y border-y text-sm">
            {overview.plans.map(({ plan, count }) => (
              <div key={plan} className="flex justify-between gap-4 py-2">
                <dt>{plan}</dt>
                <dd className="font-medium tabular-nums">
                  <FormattedNumber value={count} />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            <FormattedMessage
              defaultMessage="No subscription yet. They appear here once Stripe is connected."
              id="Admin / No subscription"
            />
          </p>
        )}
      </section>
    </div>
  );
};

export default OverviewPage;
