import { Button } from '@optimium/webapp-core/components/buttons';
import { ConfirmDialog } from '@optimium/webapp-core/components/confirmDialog';
import { Input } from '@optimium/webapp-core/components/forms';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@optimium/webapp-core/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@optimium/webapp-core/components/ui/dialog';
import { Label } from '@optimium/webapp-core/components/ui/label';
import { Switch } from '@optimium/webapp-core/components/ui/switch';
import { FormEvent, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';

import type { DevelopersCardProps } from '../tenantDevelopers.component';
import { CheckboxGroup } from './checkboxGroup';
import { SecretDialog } from './secretDialog';
import { useAction } from './useAction';

const EVENTS = [
  { value: 'member.added', label: <FormattedMessage defaultMessage="Member added" id="Developers / Event member added" /> },
  {
    value: 'member.role_updated',
    label: <FormattedMessage defaultMessage="Member role updated" id="Developers / Event member role updated" />,
  },
  {
    value: 'member.removed',
    label: <FormattedMessage defaultMessage="Member removed" id="Developers / Event member removed" />,
  },
  { value: 'item.created', label: <FormattedMessage defaultMessage="Item created" id="Developers / Event item created" /> },
  { value: 'item.updated', label: <FormattedMessage defaultMessage="Item updated" id="Developers / Event item updated" /> },
  { value: 'item.deleted', label: <FormattedMessage defaultMessage="Item deleted" id="Developers / Event item deleted" /> },
];

export const WebhooksCard = ({ tenantId, developers }: DevelopersCardProps) => {
  const intl = useIntl();
  const { run, pending } = useAction();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [secret, setSecret] = useState<string | null>(null);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const result = await run(() => developers.createWebhookEndpoint({ variables: { tenantId, url, events } }));
    const newSecret = result?.data?.createWebhookEndpoint?.secret;
    if (!newSecret) return;
    setIsFormOpen(false);
    setUrl('');
    setEvents([]);
    setSecret(newSecret);
    await developers.refresh();
  };

  const act = (action: () => Promise<unknown>) =>
    run(async () => {
      await action();
      await developers.refresh();
    });

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-lg">
            <FormattedMessage defaultMessage="Webhooks" id="Developers / Webhooks title" />
          </CardTitle>
          <CardDescription>
            <FormattedMessage
              defaultMessage="Send a signed request to your server when something happens in this organization."
              id="Developers / Webhooks description"
            />
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setIsFormOpen(true)}>
          <FormattedMessage defaultMessage="Add webhook" id="Developers / Add webhook" />
        </Button>
      </CardHeader>
      <CardContent>
        {developers.webhookEndpoints.length === 0 && (
          <p className="text-sm text-muted-foreground">
            <FormattedMessage defaultMessage="No webhook yet." id="Developers / No webhook" />
          </p>
        )}
        <ul className="divide-y">
          {developers.webhookEndpoints.map((endpoint) => {
            const variables = { tenantId, id: endpoint.id };
            return (
              <li key={endpoint.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-medium break-all">{endpoint.url}</p>
                  <p className="text-xs text-muted-foreground">{endpoint.events.join(', ')}</p>
                </div>
                <Switch
                  checked={endpoint.isActive}
                  disabled={pending}
                  aria-label={intl.formatMessage(
                    { defaultMessage: 'Enable {url}', id: 'Developers / Enable webhook' },
                    { url: endpoint.url }
                  )}
                  onCheckedChange={(isActive) =>
                    void act(() => developers.setWebhookEndpointActive({ variables: { ...variables, isActive } }))
                  }
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending || !endpoint.isActive}
                  onClick={() => void act(() => developers.sendTestWebhook({ variables }))}
                >
                  <FormattedMessage defaultMessage="Send test" id="Developers / Send test" />
                </Button>
                <ConfirmDialog
                  variant="destructive"
                  onContinue={() => void act(() => developers.deleteWebhookEndpoint({ variables }))}
                  title={<FormattedMessage defaultMessage="Delete this webhook?" id="Developers / Delete webhook title" />}
                  description={
                    <FormattedMessage
                      defaultMessage="Its deliveries, including pending ones, will be deleted. This cannot be undone."
                      id="Developers / Delete webhook description"
                    />
                  }
                >
                  <Button variant="outline" size="sm" disabled={pending}>
                    <FormattedMessage defaultMessage="Delete" id="Developers / Delete webhook" />
                  </Button>
                </ConfirmDialog>
              </li>
            );
          })}
        </ul>
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              <FormattedMessage defaultMessage="Add webhook" id="Developers / Add webhook" />
            </DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => void create(event)}>
            <div className="space-y-2">
              <Label htmlFor="webhook-url">
                <FormattedMessage defaultMessage="URL (https)" id="Developers / Webhook URL" />
              </Label>
              <Input
                id="webhook-url"
                type="url"
                required
                maxLength={500}
                placeholder="https://"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
              />
            </div>
            <CheckboxGroup
              legend={<FormattedMessage defaultMessage="Events" id="Developers / Webhook events" />}
              options={EVENTS}
              selected={events}
              onChange={setEvents}
            />
            <Button type="submit" className="w-full" disabled={pending || !url || events.length === 0}>
              <FormattedMessage defaultMessage="Create" id="Developers / Create" />
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <SecretDialog
        title={<FormattedMessage defaultMessage="Signing secret" id="Developers / Signing secret title" />}
        secret={secret}
        onClose={() => setSecret(null)}
      />
    </Card>
  );
};
