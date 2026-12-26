import { apiURL } from '@optimium/webapp-api-client/api';
import { Button } from '@optimium/webapp-core/components/buttons';
import { ConfirmDialog } from '@optimium/webapp-core/components/confirmDialog';
import { Input } from '@optimium/webapp-core/components/forms';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@optimium/webapp-core/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@optimium/webapp-core/components/ui/dialog';
import { Label } from '@optimium/webapp-core/components/ui/label';
import { FormEvent, useState } from 'react';
import { FormattedDate, FormattedMessage } from 'react-intl';

import type { DevelopersCardProps } from '../tenantDevelopers.component';
import { CheckboxGroup } from './checkboxGroup';
import { SecretDialog } from './secretDialog';
import { useAction } from './useAction';

const SCOPES = [
  {
    value: 'organization:read',
    label: <FormattedMessage defaultMessage="Read the organization" id="Developers / Scope organization read" />,
  },
  {
    value: 'members:read',
    label: <FormattedMessage defaultMessage="Read members" id="Developers / Scope members read" />,
  },
  { value: 'items:read', label: <FormattedMessage defaultMessage="Read items" id="Developers / Scope items read" /> },
  {
    value: 'items:write',
    label: <FormattedMessage defaultMessage="Create, update and delete items" id="Developers / Scope items write" />,
  },
];

export const ApiKeysCard = ({ tenantId, developers }: DevelopersCardProps) => {
  const { run, pending } = useAction();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<string[]>([]);
  const [expiresInDays, setExpiresInDays] = useState('90');
  const [secret, setSecret] = useState<string | null>(null);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const result = await run(() =>
      developers.createApiKey({
        variables: { tenantId, name, scopes, expiresInDays: expiresInDays ? Number(expiresInDays) : null },
      })
    );
    const rawKey = result?.data?.createApiKey?.rawKey;
    if (!rawKey) return;
    setIsFormOpen(false);
    setName('');
    setScopes([]);
    setSecret(rawKey);
    await developers.refresh();
  };

  const revoke = (id: string) =>
    run(async () => {
      await developers.revokeApiKey({ variables: { tenantId, id } });
      await developers.refresh();
    });

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="text-lg">
            <FormattedMessage defaultMessage="API keys" id="Developers / API keys title" />
          </CardTitle>
          <CardDescription>
            <FormattedMessage
              defaultMessage="Connect your own tools to this organization. Base URL: {url}"
              id="Developers / API keys description"
              values={{ url: <code>{new URL(apiURL('/v1'), window.location.origin).href}</code> }}
            />
          </CardDescription>
        </div>
        <Button size="sm" onClick={() => setIsFormOpen(true)}>
          <FormattedMessage defaultMessage="Create API key" id="Developers / Create API key" />
        </Button>
      </CardHeader>
      <CardContent>
        {developers.apiKeys.length === 0 && (
          <p className="text-sm text-muted-foreground">
            <FormattedMessage defaultMessage="No API key yet." id="Developers / No API key" />
          </p>
        )}
        <ul className="divide-y">
          {developers.apiKeys.map((key) => (
            <li key={key.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-medium break-words">
                  {key.name} <code className="text-xs text-muted-foreground">{key.keyPrefix}…</code>
                </p>
                <p className="text-xs text-muted-foreground">{key.scopes.join(', ')}</p>
                <p className="text-xs text-muted-foreground">
                  {!key.expiresAt ? (
                    <FormattedMessage defaultMessage="Never expires" id="Developers / Never expires" />
                  ) : new Date(key.expiresAt as string) < new Date() ? (
                    <span className="text-destructive">
                      <FormattedMessage defaultMessage="Expired" id="Developers / Expired" />
                    </span>
                  ) : (
                    <FormattedMessage
                      defaultMessage="Expires on {date}"
                      id="Developers / Expires on"
                      values={{ date: <FormattedDate value={key.expiresAt as string} dateStyle="medium" /> }}
                    />
                  )}
                  {' · '}
                  {key.lastUsedAt ? (
                    <FormattedMessage
                      defaultMessage="Last used on {date}"
                      id="Developers / Last used on"
                      values={{ date: <FormattedDate value={key.lastUsedAt as string} dateStyle="medium" /> }}
                    />
                  ) : (
                    <FormattedMessage defaultMessage="Never used" id="Developers / Never used" />
                  )}
                </p>
              </div>
              <ConfirmDialog
                variant="destructive"
                onContinue={() => void revoke(key.id)}
                title={<FormattedMessage defaultMessage="Revoke this API key?" id="Developers / Revoke title" />}
                description={
                  <FormattedMessage
                    defaultMessage="Every tool that uses “{name}” will immediately lose access. This cannot be undone."
                    id="Developers / Revoke description"
                    values={{ name: key.name }}
                  />
                }
              >
                <Button variant="outline" size="sm" disabled={pending}>
                  <FormattedMessage defaultMessage="Revoke" id="Developers / Revoke" />
                </Button>
              </ConfirmDialog>
            </li>
          ))}
        </ul>
      </CardContent>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              <FormattedMessage defaultMessage="Create API key" id="Developers / Create API key" />
            </DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => void create(event)}>
            <div className="space-y-2">
              <Label htmlFor="api-key-name">
                <FormattedMessage defaultMessage="Name" id="Developers / Key name" />
              </Label>
              <Input
                id="api-key-name"
                required
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <CheckboxGroup
              legend={<FormattedMessage defaultMessage="Permissions" id="Developers / Key permissions" />}
              options={SCOPES}
              selected={scopes}
              onChange={setScopes}
            />
            <div className="space-y-2">
              <Label htmlFor="api-key-expiry">
                <FormattedMessage defaultMessage="Expires in (days, empty for never)" id="Developers / Key expiry" />
              </Label>
              <Input
                id="api-key-expiry"
                type="number"
                min={1}
                max={3650}
                value={expiresInDays}
                onChange={(event) => setExpiresInDays(event.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending || !name.trim() || scopes.length === 0}>
              <FormattedMessage defaultMessage="Create" id="Developers / Create" />
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <SecretDialog
        title={<FormattedMessage defaultMessage="Your new API key" id="Developers / New key title" />}
        secret={secret}
        onClose={() => setSecret(null)}
      />
    </Card>
  );
};
