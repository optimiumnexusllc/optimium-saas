import { Badge } from '@optimium/webapp-core/components/ui/badge';
import { FormattedMessage } from 'react-intl';

export const OrganizationStatus = ({ suspendedAt }: { suspendedAt?: string | null }) =>
  suspendedAt ? (
    <Badge variant="warning">
      <FormattedMessage defaultMessage="Suspended" id="Admin / Suspended status" />
    </Badge>
  ) : (
    <Badge variant="success">
      <FormattedMessage defaultMessage="Active" id="Admin / Active status" />
    </Badge>
  );
