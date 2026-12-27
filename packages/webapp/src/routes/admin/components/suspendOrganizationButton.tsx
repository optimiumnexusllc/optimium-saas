import { useMutation } from '@apollo/client/react';
import { FormattedMessage } from 'react-intl';

import { setOrganizationSuspendedMutation } from '../admin.graphql';
import { SuspendButton } from './suspendButton';

type SuspendOrganizationButtonProps = {
  organization: { id: string; name: string; suspendedAt?: string | null };
  onDone: () => Promise<unknown>;
};

export const SuspendOrganizationButton = ({ organization, onDone }: SuspendOrganizationButtonProps) => {
  const [setSuspended] = useMutation(setOrganizationSuspendedMutation);

  return (
    <SuspendButton
      name={organization.name}
      isSuspended={!!organization.suspendedAt}
      consequence={
        <FormattedMessage
          defaultMessage="Its members lose access to its data at once. Its API keys, webhooks and directory synchronization stop. Nothing is deleted, and its Stripe subscription goes on: cancel it in Stripe if needed."
          id="Admin / Suspend organization consequence"
        />
      }
      onConfirm={(change) => setSuspended({ variables: { id: organization.id, ...change } })}
      onDone={onDone}
    />
  );
};
