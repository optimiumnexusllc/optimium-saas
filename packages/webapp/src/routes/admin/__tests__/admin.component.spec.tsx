import { currentUserFactory, fillCommonQueryWithUser } from '@optimium/webapp-api-client/tests/factories';
import { composeMockedQueryResult } from '@optimium/webapp-api-client/tests/utils';
import { screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';

import { RoutesConfig } from '../../../app/config/routes';
import { Role } from '../../../modules/auth/auth.types';
import { createMockRouterProps, render } from '../../../tests/utils/rendering';
import {
  ActivityPage,
  Admin,
  MessagesPage,
  OrganizationPage,
  OrganizationsPage,
  OverviewPage,
  UsersPage,
} from '..';
import {
  contactMessagesQuery,
  operatorAccessQuery,
  operatorActionsQuery,
  operatorOrganizationQuery,
  operatorOrganizationsQuery,
  operatorOverviewQuery,
  operatorServicesQuery,
  operatorUsersQuery,
  setContactMessageHandledMutation,
  setOrganizationSuspendedMutation,
  setUserSuspendedMutation,
} from '../admin.graphql';

type Mocks = ReturnType<typeof composeMockedQueryResult>[];

const page = { offset: 0, limit: 20 };
const lumen = {
  id: 'org-1',
  name: 'Atelier Lumen',
  isPersonal: false,
  createdAt: '2026-01-10T09:00:00Z',
  suspendedAt: null as string | null,
  ownerEmail: 'claire@lumen.example',
  memberCount: 6,
  plan: 'Pro',
};
const hugo = {
  id: 'user-1',
  email: 'hugo@lumen.example',
  fullName: 'Hugo Petit',
  createdAt: '2026-01-10T09:00:00Z',
  isActive: true,
  suspendedAt: null as string | null,
  isConfirmed: true,
  hasTwoFactor: true,
  isOperator: false,
};

const accessMock = (hasStrongSession = true) =>
  composeMockedQueryResult(operatorAccessQuery, { data: { operatorAccess: { isOperator: true, hasStrongSession } } });
const organizationsMock = (variables = {}, items = [lumen], total = items.length) =>
  composeMockedQueryResult(operatorOrganizationsQuery, {
    variables: { ...page, search: '', onlySuspended: false, ...variables },
    data: { operatorOrganizations: { total, items } },
  });
const organizationMock = (suspendedAt: string | null = null) =>
  composeMockedQueryResult(operatorOrganizationQuery, {
    variables: { organizationId: 'org-1' },
    data: {
      operatorOrganization: {
        ...lumen,
        suspendedAt,
        members: [{ userId: 'user-1', email: 'hugo@lumen.example', role: 'OWNER' }],
      },
    },
  });
const usersMock = (users = [hugo]) =>
  composeMockedQueryResult(operatorUsersQuery, {
    variables: { ...page, search: '', onlySuspended: false },
    data: { operatorUsers: { total: users.length, items: users } },
  });

const { admin } = RoutesConfig;

const Console = () => (
  <Routes>
    <Route path="/:lang/admin/*" element={<Admin />}>
      <Route index element={<OverviewPage />} />
      <Route path={admin.getRelativeUrl('organizations')} element={<OrganizationsPage />} />
      <Route path={admin.getRelativeUrl('organization')} element={<OrganizationPage />} />
      <Route path={admin.getRelativeUrl('users')} element={<UsersPage />} />
      <Route path={admin.getRelativeUrl('messages')} element={<MessagesPage />} />
      <Route path={admin.getRelativeUrl('activity')} element={<ActivityPage />} />
    </Route>
  </Routes>
);

const open = (path: string, mocks: Mocks, { hasStrongSession = true, user = {} } = {}) =>
  render(<Console />, {
    apolloMocks: [
      fillCommonQueryWithUser(currentUserFactory({ roles: [Role.ADMIN], ...user })),
      accessMock(hasStrongSession),
      ...mocks,
    ],
    routerProps: createMockRouterProps(path as typeof admin.index, { organizationId: 'org-1' }),
  });

describe('Admin: Component', () => {
  describe('without a second factor', () => {
    it('explains how to enter and shows no data', async () => {
      open(admin.index, [], { hasStrongSession: false, user: { otpEnabled: true } });

      expect(await screen.findByText('Prove that it is you')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Sign out, then sign in with a code' })).toHaveAttribute(
        'href',
        '/en/auth/logout'
      );
      expect(screen.queryByRole('navigation', { name: 'Console sections' })).not.toBeInTheDocument();
    });

    it('sends to the profile when no second factor is set', async () => {
      open(admin.index, [], { hasStrongSession: false, user: { otpEnabled: false } });

      expect(await screen.findByRole('link', { name: /turn on two-factor/i })).toHaveAttribute('href', '/en/profile');
    });
  });

  it('shows the figures and the state of the services', async () => {
    open(admin.index, [
      composeMockedQueryResult(operatorOverviewQuery, {
        data: {
          operatorOverview: {
            organizationCount: 1204,
            suspendedOrganizationCount: 2,
            userCount: 3500,
            recentUserCount: 0,
            newMessageCount: 3,
            signups: [{ day: '2026-01-10', count: 0 }],
            plans: [{ plan: 'Pro', count: 7 }],
          },
        },
      }),
      composeMockedQueryResult(operatorServicesQuery, {
        data: {
          operatorServices: [
            { name: 'database', status: 'ok', value: 2 },
            { name: 'workers', status: 'error', value: 0 },
            { name: 'webhooks', status: 'warning', value: 4 },
          ],
        },
      }),
    ]);

    expect(await screen.findByRole('link', { name: '1,204' })).toHaveAttribute('href', '/en/admin/organizations');
    expect(screen.getByRole('link', { name: '3' })).toHaveAttribute('href', '/en/admin/messages?filter=on');
    expect(await screen.findByText('Answers in 2 ms')).toBeInTheDocument();
    expect(screen.getByText('Does not answer')).toBeInTheDocument();
    expect(screen.getByText('4 failures in 24 hours')).toBeInTheDocument();
  });

  describe('organizations', () => {
    it('searches from the first page and keeps the search in the pages', async () => {
      const many = organizationsMock({}, [lumen], 45);
      open(admin.organizations, [
        many,
        organizationsMock({ offset: 20 }, [{ ...lumen, id: 'org-2', name: 'Second page' }], 45),
        organizationsMock({ search: 'lumen' }, [lumen], 1),
      ]);

      expect(await screen.findByText('45 results')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(await screen.findByText('Second page')).toBeInTheDocument();
      await userEvent.type(screen.getByRole('searchbox'), 'lumen{Enter}');

      expect(await screen.findByText('1 result')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Atelier Lumen' })).toHaveAttribute('href', '/en/admin/organizations/org-1');
    });

    it('reports a failure instead of an empty list', async () => {
      open(admin.organizations, [
        {
          ...organizationsMock(),
          result: { data: { operatorOrganizations: null }, errors: [new GraphQLError('permission_denied')] },
        } as Mocks[number],
      ]);

      expect(await screen.findByText('The data could not be loaded.')).toBeInTheDocument();
      expect(screen.queryByText(/no organization/i)).not.toBeInTheDocument();
    });

    it('suspends one with a reason', async () => {
      const mutation = composeMockedQueryResult(setOrganizationSuspendedMutation, {
        variables: { id: 'org-1', isSuspended: true, reason: 'Unpaid invoices' },
        data: { setOrganizationSuspended: { organization: { id: 'org-1', suspendedAt: '2026-02-01T10:00:00Z' } } },
      });
      open(admin.organization, [organizationMock(), mutation, organizationMock('2026-02-01T10:00:00Z')]);

      expect(await screen.findByRole('cell', { name: 'Owner' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Suspend Atelier Lumen' }));
      const dialog = within(await screen.findByRole('dialog'));
      const confirm = dialog.getByRole('button', { name: 'Suspend' });
      await userEvent.type(dialog.getByRole('textbox'), '   ');
      expect(confirm).toBeDisabled();
      await userEvent.type(dialog.getByRole('textbox'), 'Unpaid invoices ');
      await userEvent.click(confirm);

      expect(await screen.findByRole('button', { name: 'Reactivate Atelier Lumen' })).toBeInTheDocument();
      expect(screen.getByText('Suspended since')).toBeInTheDocument();
    });
  });

  describe('users', () => {
    it('does not offer to suspend an operator', async () => {
      open(admin.users, [usersMock([hugo, { ...hugo, id: 'user-2', fullName: 'Ana Silva', isOperator: true }])]);

      expect(await screen.findByRole('button', { name: 'Suspend Hugo Petit' })).toBeInTheDocument();
      expect(screen.getByText('Operator')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Suspend Ana Silva' })).not.toBeInTheDocument();
    });

    it('keeps the dialog and says so when the server refuses', async () => {
      const refusal = composeMockedQueryResult(setUserSuspendedMutation, {
        variables: { id: 'user-1', isSuspended: true, reason: 'Fraud' },
        data: { setUserSuspended: null },
        errors: [new GraphQLError('refused')],
      });
      open(admin.users, [usersMock(), refusal]);

      await userEvent.click(await screen.findByRole('button', { name: 'Suspend Hugo Petit' }));
      const dialog = within(await screen.findByRole('dialog'));
      await userEvent.type(dialog.getByRole('textbox'), 'Fraud');
      await userEvent.click(dialog.getByRole('button', { name: 'Suspend' }));

      await waitFor(() => expect(dialog.getByRole('button', { name: 'Suspend' })).toBeEnabled());
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('goes back when the last page has become empty', async () => {
    open(`${admin.organizations}?page=2`, [
      organizationsMock({ offset: 20 }, [], 20),
      organizationsMock({}, [lumen], 20),
    ]);

    expect(await screen.findByRole('link', { name: 'Atelier Lumen' })).toBeInTheDocument();
    expect(screen.queryByText(/no organization/i)).not.toBeInTheDocument();
  });

  it('marks a message as handled', async () => {
    const message = (handledAt: string | null) =>
      composeMockedQueryResult(contactMessagesQuery, {
        variables: { ...page, onlyNew: false },
        data: {
          contactMessages: {
            total: 1,
            items: [
              {
                id: 'message-1',
                createdAt: '2026-01-10T09:00:00Z',
                name: 'Nora Lind',
                email: 'nora?cc=x@example.org',
                company: '',
                message: '<b>Hello</b>',
                handledAt,
              },
            ],
          },
        },
      });
    open(admin.messages, [
      message(null),
      composeMockedQueryResult(setContactMessageHandledMutation, {
        variables: { id: 'message-1', isHandled: true },
        data: { setContactMessageHandled: { contactMessage: { id: 'message-1', handledAt: '2026-01-11T09:00:00Z' } } },
      }),
      message('2026-01-11T09:00:00Z'),
    ]);

    expect(await screen.findByText('<b>Hello</b>')).toBeInTheDocument();
    // The visitor chose this address: it cannot add a header to the answer
    expect(screen.getByRole('link', { name: /write to/i })).toHaveAttribute(
      'href',
      'mailto:nora%3Fcc%3Dx%40example.org'
    );
    await userEvent.click(screen.getByRole('button', { name: 'Mark as handled' }));

    expect(await screen.findByRole('button', { name: 'Mark as to handle' })).toBeInTheDocument();
  });

  it('shows who did what, and why', async () => {
    open(admin.activity, [
      composeMockedQueryResult(operatorActionsQuery, {
        variables: page,
        data: {
          operatorActions: {
            total: 1,
            items: [
              {
                id: 'action-1',
                createdAt: '2026-01-10T09:00:00Z',
                actorEmail: '',
                action: 'grant_operator',
                targetLabel: 'ana@example.org',
                reason: '',
              },
            ],
          },
        },
      }),
    ]);

    expect(await screen.findByText('Operator added')).toBeInTheDocument();
    expect(screen.getByText('Command on the server')).toBeInTheDocument();
  });
});
