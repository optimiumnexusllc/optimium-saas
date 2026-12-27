import { currentUserFactory, fillCommonQueryWithUser } from '@optimium/webapp-api-client/tests/factories';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';

import { tenantFactory } from '../../../../tests/factories/tenant';
import { render } from '../../../../tests/utils/rendering';
import { ActiveTenantRoute } from '..';

const closed = tenantFactory({ id: 'closed', name: 'Atelier Lumen', isSuspended: true });
const active = tenantFactory({ id: 'active', name: 'Studio Nord' });

// Without an organization in the address, the first one is the current one
const open = (...tenants: (typeof active)[]) =>
  render(
    <Routes>
      <Route element={<ActiveTenantRoute />}>
        <Route path="*" element={<p>Content</p>} />
      </Route>
    </Routes>,
    {
      apolloMocks: [fillCommonQueryWithUser(currentUserFactory({ tenants }))],
    }
  );

describe('ActiveTenantRoute: Component', () => {
  it('opens an active organization', async () => {
    open(active, closed);

    expect(await screen.findByText('Content')).toBeInTheDocument();
  });

  it('explains why a suspended organization is closed, and leads to the others', async () => {
    open(closed, active);

    expect(await screen.findByRole('heading', { name: 'Atelier Lumen is suspended' })).toBeInTheDocument();
    expect(screen.queryByText('Content')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Studio Nord' })).toHaveAttribute('href', '/en/active');
  });
});
