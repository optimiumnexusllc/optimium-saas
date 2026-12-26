import { TenantUserRole } from '@optimium/webapp-api-client';
import { useIntl } from 'react-intl';

/**
 * Hook that provides translations for tenant roles.
 *
 * The hook returns an object with two properties:
 * - `roleTranslations`: an object mapping each role to its translated string.
 * - `getRoleTranslation`: a function that takes a role and returns its translated string.
 *
 * @returns {Object} An object containing role translations and a function to get role translation.
 *
 */
export const useTenantRoles = () => {
  const intl = useIntl();

  const roleTranslations = {
    [TenantUserRole.OWNER]: intl.formatMessage({ defaultMessage: 'Owner', id: 'Tenant roles / Owner' }),
    [TenantUserRole.ADMIN]: intl.formatMessage({ defaultMessage: 'Admin', id: 'Tenant roles / Admin' }),
    [TenantUserRole.MEMBER]: intl.formatMessage({ defaultMessage: 'Member', id: 'Tenant roles / Member' }),
  };

  const getRoleTranslation = (role: TenantUserRole) => roleTranslations[role];

  // Names given by create_system_roles_for_tenant() in the backend. A renamed role keeps its new name.
  const systemRoles: Record<string, { name: string; description: string }> = {
    Owner: {
      name: roleTranslations[TenantUserRole.OWNER],
      description: intl.formatMessage({
        defaultMessage: 'Full access to all organization features',
        id: 'Tenant roles / Owner description',
      }),
    },
    Administrator: {
      name: intl.formatMessage({ defaultMessage: 'Administrator', id: 'Tenant roles / Administrator' }),
      description: intl.formatMessage({
        defaultMessage: 'Manage organization settings and members',
        id: 'Tenant roles / Administrator description',
      }),
    },
    Member: {
      name: roleTranslations[TenantUserRole.MEMBER],
      description: intl.formatMessage({
        defaultMessage: 'View access to organization data',
        id: 'Tenant roles / Member description',
      }),
    },
  };

  const getOrganizationRole = (role: { name: string; description?: string | null; isSystemRole?: boolean | null }) => {
    const translation = role.isSystemRole ? systemRoles[role.name] : undefined;
    return translation ?? { name: role.name, description: role.description ?? '' };
  };

  return {
    roleTranslations,
    getRoleTranslation,
    getOrganizationRole,
  };
};
