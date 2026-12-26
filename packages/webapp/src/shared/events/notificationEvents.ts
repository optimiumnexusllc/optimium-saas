import { NotificationTypes } from '@optimium/webapp-notifications';

type GetEventsProps = {
  reloadCommonQuery: () => void;
};

const getNotificationEvents = ({ reloadCommonQuery }: GetEventsProps) => ({
  [NotificationTypes.TENANT_INVITATION_CREATED]: reloadCommonQuery,
});
export default getNotificationEvents;
