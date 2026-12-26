import { CrudItemCreated, CrudItemUpdated } from '@optimium/webapp-crud-demo/notifications';

import { NotificationTypes } from '@optimium/webapp-notifications';
import { backupNotificationTemplates } from '@optimium/webapp-backup';
import {
  ActionLogExportFailed,
  ActionLogExportReady,
  TenantInvitationAccepted,
  TenantInvitationCreated,
  TenantInvitationDeclined,
} from '@optimium/webapp-tenants/notifications';
import { ElementType } from 'react';

const templates: Record<NotificationTypes, ElementType> = {
  [NotificationTypes.CRUD_ITEM_CREATED]: CrudItemCreated,
  [NotificationTypes.CRUD_ITEM_UPDATED]: CrudItemUpdated,
  [NotificationTypes.TENANT_INVITATION_CREATED]: TenantInvitationCreated,
  [NotificationTypes.TENANT_INVITATION_ACCEPTED]: TenantInvitationAccepted,
  [NotificationTypes.TENANT_INVITATION_DECLINED]: TenantInvitationDeclined,
  [NotificationTypes.ACTION_LOG_EXPORT_READY]: ActionLogExportReady,
  [NotificationTypes.ACTION_LOG_EXPORT_FAILED]: ActionLogExportFailed,
  // Backup notifications
  ...backupNotificationTemplates,
};
export default templates;
