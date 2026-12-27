import { Link } from '@optimium/webapp-core/components/buttons';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { FormattedMessage } from 'react-intl';
import { Outlet } from 'react-router-dom';

import { useTenants } from '../../../hooks/useTenants';
import { useCurrentTenant } from '../../../providers';

/**
 * Explains to the members of a suspended organization why it is closed, instead of showing them empty pages.
 * The server refuses its data in any case.
 *
 * @category Component
 */
export const ActiveTenantRoute = () => {
  const { data: tenant } = useCurrentTenant();
  const tenants = useTenants();
  const generateLocalePath = useGenerateLocalePath();

  if (!tenant?.isSuspended) return <Outlet />;

  const others = tenants.filter((item) => item && !item.isSuspended);

  return (
    <div className="mx-auto max-w-xl space-y-4 px-6 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">
        <FormattedMessage
          defaultMessage="{name} is suspended"
          id="Suspended organization / Title"
          values={{ name: tenant.name }}
        />
      </h1>
      <p className="text-muted-foreground">
        <FormattedMessage
          defaultMessage="Its data is kept, but nobody can open it for now. Its owner can contact us to reactivate it."
          id="Suspended organization / Description"
        />
      </p>
      {others.length > 0 && (
        <div className="space-y-2 pt-2">
          <p className="text-sm font-medium">
            <FormattedMessage defaultMessage="Open another organization" id="Suspended organization / Others" />
          </p>
          <ul className="space-y-1">
            {others.map((item) => (
              <li key={item?.id}>
                <Link className="h-auto p-0" to={generateLocalePath(item?.id ?? '')}>
                  {item?.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
