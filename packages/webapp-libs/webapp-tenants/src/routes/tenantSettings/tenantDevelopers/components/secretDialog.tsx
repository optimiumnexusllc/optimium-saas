import { Button } from '@optimium/webapp-core/components/buttons';
import { Input } from '@optimium/webapp-core/components/forms';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@optimium/webapp-core/components/ui/dialog';
import { ReactNode, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';

export type SecretDialogProps = {
  title: ReactNode;
  /** The dialog is open while there is a secret */
  secret: string | null;
  onClose: () => void;
};

/** Shows a secret that cannot be displayed again. */
export const SecretDialog = ({ title, secret, onClose }: SecretDialogProps) => {
  const intl = useIntl();
  const [copied, setCopied] = useState(false);

  const close = () => {
    setCopied(false);
    onClose();
  };
  const copy = async () => {
    await navigator.clipboard.writeText(secret ?? '');
    setCopied(true);
  };

  return (
    <Dialog open={secret !== null} onOpenChange={(open) => !open && close()}>
      {/* A click outside must not lose the secret */}
      <DialogContent onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            <FormattedMessage
              defaultMessage="Copy it now and store it safely. You will not be able to see it again."
              id="Developers / Secret warning"
            />
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            readOnly
            value={secret ?? ''}
            className="font-mono text-xs"
            aria-label={intl.formatMessage({ defaultMessage: 'Secret', id: 'Developers / Secret label' })}
          />
          <Button variant="outline" onClick={() => void copy()}>
            {copied ? (
              <FormattedMessage defaultMessage="Copied" id="Developers / Copied" />
            ) : (
              <FormattedMessage defaultMessage="Copy" id="Developers / Copy" />
            )}
          </Button>
        </div>
        <Button onClick={close}>
          <FormattedMessage defaultMessage="Done" id="Developers / Done" />
        </Button>
      </DialogContent>
    </Dialog>
  );
};
