import { useIntl } from 'react-intl';

/** Readable names for ActionType and ActionEntityType (apps/multitenancy/constants.py). Add yours here. */
export const useActionLogLabels = () => {
  const intl = useIntl();

  const actionLabels: Record<string, string> = {
    CREATE: intl.formatMessage({ defaultMessage: 'Created', id: 'Activity Logs / Action / Created' }),
    UPDATE: intl.formatMessage({ defaultMessage: 'Updated', id: 'Activity Logs / Action / Updated' }),
    DELETE: intl.formatMessage({ defaultMessage: 'Deleted', id: 'Activity Logs / Action / Deleted' }),
    SETTINGS_CHANGE: intl.formatMessage({ defaultMessage: 'Settings changed', id: 'Activity Logs / Action / Settings changed' }),
    ACTIVATE: intl.formatMessage({ defaultMessage: 'Activated', id: 'Activity Logs / Action / Activated' }),
    DEACTIVATE: intl.formatMessage({ defaultMessage: 'Deactivated', id: 'Activity Logs / Action / Deactivated' }),
    REVOKE: intl.formatMessage({ defaultMessage: 'Revoked', id: 'Activity Logs / Action / Revoked' }),
    IMPORT: intl.formatMessage({ defaultMessage: 'Imported', id: 'Activity Logs / Action / Imported' }),
    SYNC: intl.formatMessage({ defaultMessage: 'Synced', id: 'Activity Logs / Action / Synced' }),
    BULK_UPDATE: intl.formatMessage({ defaultMessage: 'Bulk updated', id: 'Activity Logs / Action / Bulk updated' }),
    BULK_DELETE: intl.formatMessage({ defaultMessage: 'Bulk deleted', id: 'Activity Logs / Action / Bulk deleted' }),
  };

  const entityLabels: Record<string, string> = {
    tenant: intl.formatMessage({ defaultMessage: 'Organization', id: 'Activity Logs / Entity / Organization' }),
    tenant_membership: intl.formatMessage({ defaultMessage: 'Member', id: 'Activity Logs / Entity / Member' }),
    sso_connection: intl.formatMessage({ defaultMessage: 'SSO connection', id: 'Activity Logs / Entity / SSO connection' }),
    scim_token: intl.formatMessage({ defaultMessage: 'SCIM token', id: 'Activity Logs / Entity / SCIM token' }),
    sso_session: intl.formatMessage({ defaultMessage: 'Session', id: 'Activity Logs / Entity / Session' }),
    user_device: intl.formatMessage({ defaultMessage: 'Device', id: 'Activity Logs / Entity / Device' }),
    passkey: intl.formatMessage({ defaultMessage: 'Passkey', id: 'Activity Logs / Entity / Passkey' }),
    subscription: intl.formatMessage({ defaultMessage: 'Subscription', id: 'Activity Logs / Entity / Subscription' }),
    payment_method: intl.formatMessage({ defaultMessage: 'Payment method', id: 'Activity Logs / Entity / Payment method' }),
  };

  return { actionLabels, entityLabels };
};
