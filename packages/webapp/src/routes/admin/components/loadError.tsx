import { Button } from '@optimium/webapp-core/components/buttons';
import { FormattedMessage } from 'react-intl';

export const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-destructive/40 p-4 text-sm">
    <p className="flex-1">
      <FormattedMessage defaultMessage="The data could not be loaded." id="Admin / Load error" />
    </p>
    <Button variant="outline" size="sm" onClick={onRetry}>
      <FormattedMessage defaultMessage="Try again" id="Admin / Load again" />
    </Button>
  </div>
);
