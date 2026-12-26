import { FormattedMessage } from 'react-intl';

import { useTenantDevelopers } from '../../../hooks/useTenantDevelopers';
import { useCurrentTenant } from '../../../providers';
import { ApiKeysCard } from './components/apiKeysCard';
import { WebhookDeliveriesCard } from './components/webhookDeliveriesCard';
import { WebhooksCard } from './components/webhooksCard';

export type DevelopersCardProps = {
  tenantId: string;
  developers: ReturnType<typeof useTenantDevelopers>;
};

export const TenantDevelopers = () => {
  const { data: currentTenant } = useCurrentTenant();
  const developers = useTenantDevelopers(currentTenant?.id);

  if (!currentTenant || developers.loading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        <FormattedMessage defaultMessage="Loading…" id="Developers / Loading" />
      </p>
    );
  }
  if (developers.error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        <FormattedMessage defaultMessage="Could not load the developer settings." id="Developers / Load error" />
      </p>
    );
  }

  const props = { tenantId: currentTenant.id, developers };
  return (
    <div className="space-y-6">
      <ApiKeysCard {...props} />
      <WebhooksCard {...props} />
      <WebhookDeliveriesCard {...props} />
    </div>
  );
};
