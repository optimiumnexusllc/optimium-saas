import { gql } from '@optimium/webapp-api-client/graphql';

export const notificationMutation = gql(/* GraphQL */ `
  mutation notificationMutation($input: UpdateNotificationMutationInput!) {
    updateNotification(input: $input) {
      hasUnreadNotifications
      unreadNotificationsCount
      notificationEdge {
        node {
          id
          readAt
        }
      }
    }
  }
`);
