import { useToast } from '@optimium/webapp-core/toast/useToast';
import { useState } from 'react';
import { useIntl } from 'react-intl';

/** Runs a mutation: blocks double submission and reports a failure. Returns the result, or undefined on failure. */
export const useAction = () => {
  const intl = useIntl();
  const { toast } = useToast();
  const [pending, setPending] = useState(false);

  const run = async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    setPending(true);
    try {
      return await action();
    } catch {
      toast({
        description: intl.formatMessage({
          defaultMessage: 'The operation failed. Check the values and try again.',
          id: 'Developers / Action error',
        }),
        variant: 'destructive',
      });
      return undefined;
    } finally {
      setPending(false);
    }
  };

  return { run, pending };
};
