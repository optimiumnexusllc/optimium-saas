import {
  TenantCreateApiKeyDocument,
  TenantDevelopersQueryDocument,
  TenantUserRole,
  TenantWebhookDeliveriesQueryDocument,
} from '@optimium/webapp-api-client';
import { currentUserFactory, fillCommonQueryWithUser } from '@optimium/webapp-api-client/tests/factories';
import { composeMockedQueryResult } from '@optimium/webapp-api-client/tests/utils';
import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';

import { RoutesConfig } from '../../../../config/routes';
import { membershipFactory, tenantFactory } from '../../../../tests/factories/tenant';
import { createMockRouterProps, render } from '../../../../tests/utils/rendering';
import { TenantDevelopers } from '../tenantDevelopers.component';

const TENANT_ID = 'tenant-dev-1';
const variables = { tenantId: TENANT_ID };

const apiKey = {
  id: 'key-1',
  name: 'CI',
  keyPrefix: 'osk_abcd1234',
  scopes: ['items:read'],
  createdAt: '2026-01-01T00:00:00Z',
  expiresAt: '2020-01-01T00:00:00Z',
  lastUsedAt: null,
  createdByEmail: 'a@example.org',
};
const delivery = {
  id: 'delivery-1',
  eventType: 'item.created',
  endpointUrl: 'https://example.com/hook',
  status: 'FAILED',
  attempts: 7,
  responseStatus: 500,
  error: 'The server responded with status 500.',
  createdAt: '2026-01-01T00:00:00Z',
};

const developersMock = (apiKeys: (typeof apiKey)[]) =>
  composeMockedQueryResult(TenantDevelopersQueryDocument, {
    variables,
    data: {
      apiKeys,
      webhookEndpoints: [{ id: 'hook-1', url: 'https://example.com/hook', events: ['item.created'], isActive: true }],
    },
  });
const deliveriesMock = () =>
  composeMockedQueryResult(TenantWebhookDeliveriesQueryDocument, { variables, data: { webhookDeliveries: [delivery] } });

const renderComponent = (extraMocks: ReturnType<typeof composeMockedQueryResult>[] = [], keys = [apiKey]) => {
  const tenant = tenantFactory({ id: TENANT_ID, membership: membershipFactory({ role: TenantUserRole.OWNER }) });
  return render(<TenantDevelopers />, {
    apolloMocks: [
      fillCommonQueryWithUser(currentUserFactory({ tenants: [tenant] })),
      developersMock(keys),
      deliveriesMock(),
      ...extraMocks,
    ],
    routerProps: createMockRouterProps(RoutesConfig.tenant.settings.developers, { tenantId: TENANT_ID }),
  });
};

describe('TenantDevelopers: Component', () => {
  it('lists keys, webhooks and failed deliveries', async () => {
    renderComponent();

    expect(await screen.findByText('osk_abcd1234…')).toBeInTheDocument();
    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'Enable https://example.com/hook' })).toBeChecked();
    expect(await screen.findByText('The server responded with status 500.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled();
  });

  it('creates a key and shows it once', async () => {
    renderComponent(
      [
        composeMockedQueryResult(TenantCreateApiKeyDocument, {
          variables: { ...variables, name: 'Deploy', scopes: ['items:read'], expiresInDays: 90 },
          data: { createApiKey: { rawKey: 'osk_the-raw-key' } },
        }),
        developersMock([apiKey]),
        deliveriesMock(),
      ],
      []
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Create API key' }));
    const submit = screen.getByRole('button', { name: 'Create' });
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Name'), 'Deploy');
    await userEvent.click(screen.getByRole('checkbox', { name: /read items/i }));
    await userEvent.click(submit);

    expect(await screen.findByDisplayValue('osk_the-raw-key')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByDisplayValue('osk_the-raw-key')).not.toBeInTheDocument();
    expect(await screen.findByText('osk_abcd1234…')).toBeInTheDocument();
  });
});
