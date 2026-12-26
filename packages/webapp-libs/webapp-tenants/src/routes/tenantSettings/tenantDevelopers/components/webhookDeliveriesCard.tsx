import { Button } from '@optimium/webapp-core/components/buttons';
import { Badge } from '@optimium/webapp-core/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@optimium/webapp-core/components/ui/card';
import { FormattedDate, FormattedMessage } from 'react-intl';

import type { DevelopersCardProps } from '../tenantDevelopers.component';
import { useAction } from './useAction';

const DeliveryStatus = ({ status }: { status: string }) => {
  if (status === 'SUCCEEDED')
    return (
      <Badge variant="secondary">
        <FormattedMessage defaultMessage="Delivered" id="Developers / Status delivered" />
      </Badge>
    );
  if (status === 'FAILED')
    return (
      <Badge variant="destructive">
        <FormattedMessage defaultMessage="Failed" id="Developers / Status failed" />
      </Badge>
    );
  return (
    <Badge variant="outline">
      <FormattedMessage defaultMessage="Pending" id="Developers / Status pending" />
    </Badge>
  );
};

export const WebhookDeliveriesCard = ({ tenantId, developers }: DevelopersCardProps) => {
  const { run, pending } = useAction();

  const retry = (id: string) =>
    run(async () => {
      await developers.retryWebhookDelivery({ variables: { tenantId, id } });
      await developers.refresh();
    });

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-lg">
            <FormattedMessage defaultMessage="Recent deliveries" id="Developers / Deliveries title" />
          </CardTitle>
          <CardDescription>
            <FormattedMessage
              defaultMessage="A failed delivery is retried for about 35 hours. The history is kept for 30 days."
              id="Developers / Deliveries description"
            />
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" disabled={pending} onClick={() => void run(developers.refresh)}>
          <FormattedMessage defaultMessage="Refresh" id="Developers / Refresh" />
        </Button>
      </CardHeader>
      <CardContent>
        {developers.webhookDeliveries.length === 0 && (
          <p className="text-sm text-muted-foreground">
            <FormattedMessage defaultMessage="No delivery yet." id="Developers / No delivery" />
          </p>
        )}
        <ul className="divide-y">
          {developers.webhookDeliveries.map((delivery) => (
            <li key={delivery.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-medium">{delivery.eventType}</p>
                <p className="text-xs text-muted-foreground break-all">{delivery.endpointUrl}</p>
                {delivery.error && <p className="text-xs text-destructive">{delivery.error}</p>}
              </div>
              <span className="text-xs text-muted-foreground">
                <FormattedDate value={delivery.createdAt as string} dateStyle="medium" timeStyle="short" />
              </span>
              <DeliveryStatus status={delivery.status} />
              {delivery.status === 'FAILED' && (
                <Button variant="outline" size="sm" disabled={pending} onClick={() => void retry(delivery.id)}>
                  <FormattedMessage defaultMessage="Retry" id="Developers / Retry" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
