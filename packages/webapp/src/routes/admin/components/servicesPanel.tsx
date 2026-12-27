import { useQuery } from '@apollo/client/react';
import { ChartContainer } from '@optimium/webapp-core/components/ui/chart';
import { Skeleton } from '@optimium/webapp-core/components/ui/skeleton';
import { cn } from '@optimium/webapp-core/lib/utils';
import { ReactNode } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';

import { operatorServicesQuery } from '../admin.graphql';
import { LoadError } from './loadError';

type Service = { name: string; status: string; value: number };

const NAMES: Record<string, ReactNode> = {
  database: <FormattedMessage defaultMessage="Database" id="Admin / Service database" />,
  cache: <FormattedMessage defaultMessage="Cache" id="Admin / Service cache" />,
  workers: <FormattedMessage defaultMessage="Background tasks" id="Admin / Service workers" />,
  email: <FormattedMessage defaultMessage="E-mail sending" id="Admin / Service email" />,
  webhooks: <FormattedMessage defaultMessage="Webhooks" id="Admin / Service webhooks" />,
};

const describe = ({ name, status, value }: Service): ReactNode => {
  if (name === 'email') {
    return status === 'ok' ? (
      <FormattedMessage defaultMessage="Configured" id="Admin / Service configured" />
    ) : (
      <FormattedMessage defaultMessage="No mail server configured" id="Admin / Service not configured" />
    );
  }
  if (status === 'error') return <FormattedMessage defaultMessage="Does not answer" id="Admin / Service down" />;
  if (name === 'workers') {
    return (
      <FormattedMessage
        defaultMessage="{count, plural, one {# process answers} other {# processes answer}}"
        id="Admin / Service worker count"
        values={{ count: value }}
      />
    );
  }
  if (name === 'webhooks') {
    return (
      <FormattedMessage
        defaultMessage="{count, plural, =0 {No failure in 24 hours} one {# failure in 24 hours} other {# failures in 24 hours}}"
        id="Admin / Service webhook failures"
        values={{ count: value }}
      />
    );
  }
  return <FormattedMessage defaultMessage="Answers in {value} ms" id="Admin / Service latency" values={{ value }} />;
};

export const ServicesPanel = () => {
  const intl = useIntl();
  const { data, error, refetch } = useQuery(operatorServicesQuery, { fetchPolicy: 'network-only' });

  const renderContent = () => {
    if (error) return <LoadError onRetry={() => void refetch()} />;
    if (!data?.operatorServices) return <Skeleton className="h-52 w-full" />;
    return (
      <ul className="space-y-4 text-sm">
        {data.operatorServices.map((service) => (
          <li key={service.name} className="flex gap-3">
            <span
              aria-hidden
              className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full bg-green-600', {
                'bg-amber-500': service.status === 'warning',
                'bg-destructive': service.status === 'error',
              })}
            />
            <div>
              <p className="font-medium">{NAMES[service.name] ?? service.name}</p>
              <p className={service.status === 'error' ? 'text-destructive' : 'text-muted-foreground'}>
                {describe(service)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <ChartContainer title={intl.formatMessage({ defaultMessage: 'Services', id: 'Admin / Services title' })}>
      {renderContent()}
    </ChartContainer>
  );
};
