import { gql } from '@optimium/webapp-api-client/graphql';

export const authConfirmUserEmailMutation = gql(/* GraphQL */ `
  mutation authConfirmUserEmailMutation($input: ConfirmEmailMutationInput!) {
    confirm(input: $input) {
      ok
    }
  }
`);
