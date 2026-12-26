import { useMutation, useQuery } from '@apollo/client/react';
import { gql } from '@optimium/webapp-api-client/graphql';

export const tenantDevelopersQuery = gql(`
  query TenantDevelopersQuery($tenantId: ID!) {
    apiKeys(tenantId: $tenantId) {
      id
      name
      keyPrefix
      scopes
      createdAt
      expiresAt
      lastUsedAt
      createdByEmail
    }
    webhookEndpoints(tenantId: $tenantId) {
      id
      url
      events
      isActive
    }
  }
`);

export const tenantWebhookDeliveriesQuery = gql(`
  query TenantWebhookDeliveriesQuery($tenantId: ID!) {
    webhookDeliveries(tenantId: $tenantId) {
      id
      eventType
      endpointUrl
      status
      attempts
      responseStatus
      error
      createdAt
    }
  }
`);

export const createApiKeyMutation = gql(`
  mutation TenantCreateApiKey($tenantId: ID!, $name: String!, $scopes: [String!]!, $expiresInDays: Int) {
    createApiKey(tenantId: $tenantId, name: $name, scopes: $scopes, expiresInDays: $expiresInDays) {
      rawKey
    }
  }
`);

export const revokeApiKeyMutation = gql(`
  mutation TenantRevokeApiKey($tenantId: ID!, $id: ID!) {
    revokeApiKey(tenantId: $tenantId, id: $id) {
      ok
    }
  }
`);

export const createWebhookEndpointMutation = gql(`
  mutation TenantCreateWebhookEndpoint($tenantId: ID!, $url: String!, $events: [String!]!) {
    createWebhookEndpoint(tenantId: $tenantId, url: $url, events: $events) {
      secret
    }
  }
`);

export const setWebhookEndpointActiveMutation = gql(`
  mutation TenantSetWebhookEndpointActive($tenantId: ID!, $id: ID!, $isActive: Boolean!) {
    setWebhookEndpointActive(tenantId: $tenantId, id: $id, isActive: $isActive) {
      webhookEndpoint {
        id
        isActive
      }
    }
  }
`);

export const deleteWebhookEndpointMutation = gql(`
  mutation TenantDeleteWebhookEndpoint($tenantId: ID!, $id: ID!) {
    deleteWebhookEndpoint(tenantId: $tenantId, id: $id) {
      ok
    }
  }
`);

export const sendTestWebhookMutation = gql(`
  mutation TenantSendTestWebhook($tenantId: ID!, $id: ID!) {
    sendTestWebhook(tenantId: $tenantId, id: $id) {
      ok
    }
  }
`);

export const retryWebhookDeliveryMutation = gql(`
  mutation TenantRetryWebhookDelivery($tenantId: ID!, $id: ID!) {
    retryWebhookDelivery(tenantId: $tenantId, id: $id) {
      ok
    }
  }
`);

/** API keys, webhooks and their recent deliveries for one organization. */
export function useTenantDevelopers(tenantId: string | undefined) {
  const options = { variables: { tenantId: tenantId ?? '' }, skip: !tenantId };
  const { data, loading, error, refetch } = useQuery(tenantDevelopersQuery, options);
  const deliveries = useQuery(tenantWebhookDeliveriesQuery, { ...options, fetchPolicy: 'cache-and-network' });

  const refresh = async () => {
    await Promise.all([refetch(), deliveries.refetch()]);
  };

  const [createApiKey] = useMutation(createApiKeyMutation);
  const [revokeApiKey] = useMutation(revokeApiKeyMutation);
  const [createWebhookEndpoint] = useMutation(createWebhookEndpointMutation);
  const [setWebhookEndpointActive] = useMutation(setWebhookEndpointActiveMutation);
  const [deleteWebhookEndpoint] = useMutation(deleteWebhookEndpointMutation);
  const [sendTestWebhook] = useMutation(sendTestWebhookMutation);
  const [retryWebhookDelivery] = useMutation(retryWebhookDeliveryMutation);

  return {
    apiKeys: data?.apiKeys ?? [],
    webhookEndpoints: data?.webhookEndpoints ?? [],
    webhookDeliveries: deliveries.data?.webhookDeliveries ?? [],
    // Only the first load: a refresh must not unmount the page, it may be showing a secret
    loading: loading && !data,
    error,
    refresh,
    createApiKey,
    revokeApiKey,
    createWebhookEndpoint,
    setWebhookEndpointActive,
    deleteWebhookEndpoint,
    sendTestWebhook,
    retryWebhookDelivery,
  };
}
