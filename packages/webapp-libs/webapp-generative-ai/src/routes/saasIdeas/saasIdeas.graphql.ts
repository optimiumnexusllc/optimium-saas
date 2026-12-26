import { gql } from '@optimium/webapp-api-client/graphql';

export const generateSaasIdeasMutation = gql(/* GraphQL */ `
  mutation generateSaasIdeasMutation($input: GenerateSaasIdeasMutationInput!) {
    generateSaasIdeas(input: $input) {
      response
    }
  }
`);
