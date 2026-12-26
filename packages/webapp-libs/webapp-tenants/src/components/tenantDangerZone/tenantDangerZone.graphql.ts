import { gql } from '@optimium/webapp-api-client/graphql';

export const deleteTenantMutation = gql(/* GraphQL */ `
  mutation deleteTenantMutation($input: DeleteTenantMutationInput!) {
    deleteTenant(input: $input) {
      deletedIds
      clientMutationId
    }
  }
`);
