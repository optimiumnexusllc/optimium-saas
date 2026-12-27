import { Button } from '@optimium/webapp-core/components/buttons';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@optimium/webapp-core/components/ui/dialog';
import { Label } from '@optimium/webapp-core/components/ui/label';
import { useToast } from '@optimium/webapp-core/toast/useToast';
import { reportError } from '@optimium/webapp-core/utils/reportError';
import { FormEvent, ReactNode, useId, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';

const REASON_MAX_LENGTH = 500;

type SuspendButtonProps = {
  name: string;
  isSuspended: boolean;
  /** What the suspension changes for the people concerned */
  consequence: ReactNode;
  onConfirm: (change: { isSuspended: boolean; reason: string }) => Promise<unknown>;
  /** Loads the page again. Its failure is reported by the page: the action itself has succeeded */
  onDone: () => Promise<unknown>;
};

export const SuspendButton = ({ name, isSuspended, consequence, onConfirm, onDone }: SuspendButtonProps) => {
  const intl = useIntl();
  const { toast } = useToast();
  const reasonId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [reason, setReason] = useState('');

  const verb = isSuspended ? (
    <FormattedMessage defaultMessage="Reactivate" id="Admin / Reactivate" />
  ) : (
    <FormattedMessage defaultMessage="Suspend" id="Admin / Suspend" />
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsPending(true);
    try {
      await onConfirm({ isSuspended: !isSuspended, reason: reason.trim() });
      setIsOpen(false);
      setReason('');
      toast({
        description: isSuspended
          ? intl.formatMessage({ defaultMessage: '{name} reactivated.', id: 'Admin / Reactivated' }, { name })
          : intl.formatMessage({ defaultMessage: '{name} suspended.', id: 'Admin / Suspended' }, { name }),
        variant: 'success',
      });
      onDone().catch(reportError);
    } catch {
      toast({
        description: intl.formatMessage(
          { defaultMessage: 'Nothing was changed for {name}: the server refused. Try again.', id: 'Admin / Suspend error' },
          { name }
        ),
        variant: 'destructive',
      });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={
          isSuspended
            ? intl.formatMessage({ defaultMessage: 'Reactivate {name}', id: 'Admin / Reactivate title' }, { name })
            : intl.formatMessage({ defaultMessage: 'Suspend {name}', id: 'Admin / Suspend title' }, { name })
        }
        onClick={() => setIsOpen(true)}
      >
        {verb}
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <form className="space-y-4" onSubmit={(event) => void submit(event)}>
            <DialogHeader>
              <DialogTitle className="break-words pr-6">
                {isSuspended ? (
                  <FormattedMessage defaultMessage="Reactivate {name}" id="Admin / Reactivate title" values={{ name }} />
                ) : (
                  <FormattedMessage defaultMessage="Suspend {name}" id="Admin / Suspend title" values={{ name }} />
                )}
              </DialogTitle>
              <DialogDescription>
                {isSuspended ? (
                  <FormattedMessage
                    defaultMessage="Access comes back at once, with the same data and the same rights."
                    id="Admin / Reactivate description"
                  />
                ) : (
                  consequence
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor={reasonId}>
                <FormattedMessage defaultMessage="Reason, kept in the action log" id="Admin / Reason" />
              </Label>
              <textarea
                id={reasonId}
                required
                rows={3}
                maxLength={REASON_MAX_LENGTH}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                <FormattedMessage defaultMessage="Cancel" id="Admin / Cancel" />
              </Button>
              <Button
                type="submit"
                variant={isSuspended ? 'default' : 'destructive'}
                disabled={isPending || !reason.trim()}
              >
                {verb}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
