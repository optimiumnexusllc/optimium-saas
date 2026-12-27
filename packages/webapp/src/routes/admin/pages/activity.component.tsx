import { useQuery } from '@apollo/client/react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@optimium/webapp-core/components/ui/table';
import { ReactNode } from 'react';
import { FormattedDate, FormattedMessage } from 'react-intl';

import { operatorActionsQuery } from '../admin.graphql';
import { ListPage } from '../components/listPage';
import { useListParams } from '../useListParams';

const ACTIONS: Record<string, ReactNode> = {
  suspend_organization: (
    <FormattedMessage defaultMessage="Organization suspended" id="Admin / Action suspend organization" />
  ),
  reactivate_organization: (
    <FormattedMessage defaultMessage="Organization reactivated" id="Admin / Action reactivate organization" />
  ),
  suspend_user: <FormattedMessage defaultMessage="User suspended" id="Admin / Action suspend user" />,
  reactivate_user: <FormattedMessage defaultMessage="User reactivated" id="Admin / Action reactivate user" />,
  grant_operator: <FormattedMessage defaultMessage="Operator added" id="Admin / Action grant operator" />,
  revoke_operator: <FormattedMessage defaultMessage="Operator removed" id="Admin / Action revoke operator" />,
};

export const ActivityPage = () => {
  const list = useListParams();
  const { data, previousData, error, refetch } = useQuery(operatorActionsQuery, {
    variables: list.variables,
    fetchPolicy: 'cache-and-network',
  });

  return (
    <ListPage
      list={list}
      result={(data ?? previousData)?.operatorActions}
      hasError={!!error}
      onRetry={() => void refetch()}
      empty={
        <FormattedMessage
          defaultMessage="No action yet. Suspensions and changes of operators are recorded here, with their reason."
          id="Admin / No action"
        />
      }
    >
      {(actions) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <FormattedMessage defaultMessage="Date" id="Admin / Date column" />
              </TableHead>
              <TableHead>
                <FormattedMessage defaultMessage="Action" id="Admin / Action column" />
              </TableHead>
              <TableHead>
                <FormattedMessage defaultMessage="Target" id="Admin / Target column" />
              </TableHead>
              <TableHead>
                <FormattedMessage defaultMessage="Reason" id="Admin / Reason column" />
              </TableHead>
              <TableHead>
                <FormattedMessage defaultMessage="By" id="Admin / By column" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {actions.map((action) => (
              <TableRow key={action.id}>
                <TableCell className="whitespace-nowrap">
                  <FormattedDate value={action.createdAt} dateStyle="medium" timeStyle="short" />
                </TableCell>
                <TableCell className="whitespace-nowrap font-medium">{ACTIONS[action.action] ?? action.action}</TableCell>
                <TableCell>{action.targetLabel}</TableCell>
                <TableCell className="min-w-56 break-words">{action.reason || '–'}</TableCell>
                <TableCell>
                  {action.actorEmail || (
                    <FormattedMessage defaultMessage="Command on the server" id="Admin / Server actor" />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ListPage>
  );
};

export default ActivityPage;
