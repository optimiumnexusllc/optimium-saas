import { Role, TenantUserRole } from '@optimium/webapp-api-client';
import { currentUserFactory, fillCommonQueryWithUser } from '@optimium/webapp-api-client/tests/factories';
import { CurrentTenantProvider } from '@optimium/webapp-tenants/providers';
import { tenantFactory } from '@optimium/webapp-tenants/tests/factories/tenant';
import { screen } from '@testing-library/react';

import { render } from '../../../../tests/utils/rendering';
import { GettingStarted, GettingStartedProps } from '../gettingStarted.component';

const renderComponent = (props: Partial<GettingStartedProps>, role = TenantUserRole.OWNER) => {
  const currentUser = currentUserFactory({ roles: [Role.USER], tenants: [tenantFactory({ membership: { role } })] });
  return render(
    <CurrentTenantProvider>
      <GettingStarted hasTeam={false} hasTwoFactor={false} hasItems={false} {...props} />
      <span>end</span>
    </CurrentTenantProvider>,
    { apolloMocks: [fillCommonQueryWithUser(currentUser)] }
  );
};

describe('GettingStarted: Component', () => {
  it('should link to the steps that are left and count the others', async () => {
    renderComponent({ hasItems: true });

    expect(await screen.findByRole('link', { name: 'Invite your team' })).toBeInTheDocument();
    expect(screen.getByText('1 of 3 done')).toBeInTheDocument();
    expect(screen.getByText('Create your first item')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Create your first item' })).not.toBeInTheDocument();
  });

  it('should not ask a member to invite people', async () => {
    renderComponent({}, TenantUserRole.MEMBER);

    expect(await screen.findByText('0 of 2 done')).toBeInTheDocument();
    expect(screen.queryByText('Invite your team')).not.toBeInTheDocument();
  });

  it('should disappear when everything is done', async () => {
    renderComponent({ hasTeam: true, hasTwoFactor: true, hasItems: true });

    expect(await screen.findByText('end')).toBeInTheDocument();
    expect(screen.queryByText('First steps')).not.toBeInTheDocument();
  });
});
