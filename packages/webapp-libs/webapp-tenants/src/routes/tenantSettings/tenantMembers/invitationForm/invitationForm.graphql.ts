import { gql } from '@optimium/webapp-api-client/graphql';

export const createTenantInvitation = gql(/* GraphQL */ `
  mutation createTenantInvitationMutation($input: CreateTenantInvitationMutationInput!) {
    createTenantInvitation(input: $input) {
      ok
    }
  }
`);
