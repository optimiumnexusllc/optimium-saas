import { gql } from '@optimium/webapp-api-client/graphql';

export const operatorAccessQuery = gql(/* GraphQL */ `
  query operatorAccessQuery {
    operatorAccess {
      isOperator
      hasStrongSession
    }
  }
`);

export const operatorOverviewQuery = gql(/* GraphQL */ `
  query operatorOverviewQuery {
    operatorOverview {
      organizationCount
      suspendedOrganizationCount
      userCount
      recentUserCount
      newMessageCount
      signups {
        day
        count
      }
      plans {
        plan
        count
      }
    }
  }
`);

// Asked separately: waiting for the workers takes one second
export const operatorServicesQuery = gql(/* GraphQL */ `
  query operatorServicesQuery {
    operatorServices {
      name
      status
      value
    }
  }
`);

export const operatorOrganizationsQuery = gql(/* GraphQL */ `
  query operatorOrganizationsQuery($search: String, $onlySuspended: Boolean, $offset: Int, $limit: Int) {
    operatorOrganizations(search: $search, onlySuspended: $onlySuspended, offset: $offset, limit: $limit) {
      total
      items {
        id
        name
        isPersonal
        createdAt
        suspendedAt
        ownerEmail
        memberCount
        plan
      }
    }
  }
`);

export const operatorOrganizationQuery = gql(/* GraphQL */ `
  query operatorOrganizationQuery($organizationId: ID!) {
    operatorOrganization(organizationId: $organizationId) {
      id
      name
      isPersonal
      createdAt
      suspendedAt
      ownerEmail
      memberCount
      plan
      members {
        userId
        email
        role
      }
    }
  }
`);

export const operatorUsersQuery = gql(/* GraphQL */ `
  query operatorUsersQuery($search: String, $onlySuspended: Boolean, $offset: Int, $limit: Int) {
    operatorUsers(search: $search, onlySuspended: $onlySuspended, offset: $offset, limit: $limit) {
      total
      items {
        id
        email
        fullName
        createdAt
        isActive
        suspendedAt
        isConfirmed
        hasTwoFactor
        isOperator
      }
    }
  }
`);

export const operatorActionsQuery = gql(/* GraphQL */ `
  query operatorActionsQuery($offset: Int, $limit: Int) {
    operatorActions(offset: $offset, limit: $limit) {
      total
      items {
        id
        createdAt
        actorEmail
        action
        targetLabel
        reason
      }
    }
  }
`);

export const contactMessagesQuery = gql(/* GraphQL */ `
  query contactMessagesQuery($onlyNew: Boolean, $offset: Int, $limit: Int) {
    contactMessages(onlyNew: $onlyNew, offset: $offset, limit: $limit) {
      total
      items {
        id
        createdAt
        name
        email
        company
        message
        handledAt
      }
    }
  }
`);

export const setOrganizationSuspendedMutation = gql(/* GraphQL */ `
  mutation setOrganizationSuspendedMutation($id: ID!, $isSuspended: Boolean!, $reason: String!) {
    setOrganizationSuspended(organizationId: $id, isSuspended: $isSuspended, reason: $reason) {
      organization {
        id
        suspendedAt
      }
    }
  }
`);

export const setUserSuspendedMutation = gql(/* GraphQL */ `
  mutation setUserSuspendedMutation($id: ID!, $isSuspended: Boolean!, $reason: String!) {
    setUserSuspended(userId: $id, isSuspended: $isSuspended, reason: $reason) {
      user {
        id
        isActive
        suspendedAt
      }
    }
  }
`);

export const setContactMessageHandledMutation = gql(/* GraphQL */ `
  mutation setContactMessageHandledMutation($id: ID!, $isHandled: Boolean!) {
    setContactMessageHandled(messageId: $id, isHandled: $isHandled) {
      contactMessage {
        id
        handledAt
      }
    }
  }
`);
