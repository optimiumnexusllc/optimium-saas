import { useMutation, useQuery } from '@apollo/client/react';
import { Badge } from '@optimium/webapp-core/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@optimium/webapp-core/components/ui/table';
import { FormattedDate, FormattedMessage, useIntl } from 'react-intl';

import { operatorUsersQuery, setUserSuspendedMutation } from '../admin.graphql';
import { ListPage } from '../components/listPage';
import { ListToolbar } from '../components/listToolbar';
import { SuspendButton } from '../components/suspendButton';
import { useListParams } from '../useListParams';

export const UsersPage = () => {
  const intl = useIntl();
  const list = useListParams();
  const { data, previousData, error, refetch } = useQuery(operatorUsersQuery, {
    variables: { ...list.variables, search: list.search, onlySuspended: list.isFiltered },
    fetchPolicy: 'cache-and-network',
  });
  const [setSuspended] = useMutation(setUserSuspendedMutation);

  return (
    <div className="space-y-6">
      <ListToolbar
        list={list}
        searchLabel={intl.formatMessage({ defaultMessage: 'Name or e-mail', id: 'Admin / Search users' })}
        filterLabel={<FormattedMessage defaultMessage="Suspended only" id="Admin / Suspended only" />}
      />
      <ListPage
        list={list}
        result={(data ?? previousData)?.operatorUsers}
        hasError={!!error}
        onRetry={() => void refetch()}
        empty={<FormattedMessage defaultMessage="No user matches this search." id="Admin / No user" />}
      >
        {(users) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <FormattedMessage defaultMessage="User" id="Admin / User column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Signed up" id="Admin / Signed up column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Two factors" id="Admin / Two factors column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Status" id="Admin / Status column" />
                </TableHead>
                <TableHead>
                  <span className="sr-only">
                    <FormattedMessage defaultMessage="Actions" id="Admin / Actions column" />
                  </span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <p className="font-medium">{user.fullName || user.email}</p>
                    {user.fullName && <p className="text-muted-foreground">{user.email}</p>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <FormattedDate value={user.createdAt} dateStyle="medium" />
                  </TableCell>
                  <TableCell>
                    {user.hasTwoFactor ? (
                      <FormattedMessage defaultMessage="On" id="Admin / Two factors on" />
                    ) : (
                      <FormattedMessage defaultMessage="Off" id="Admin / Two factors off" />
                    )}
                  </TableCell>
                  <TableCell>
                    <UserStatus {...user} />
                  </TableCell>
                  <TableCell className="text-right">
                    {!user.isOperator && (
                      <SuspendButton
                        name={user.fullName || user.email}
                        isSuspended={!!user.suspendedAt}
                        consequence={
                          <FormattedMessage
                            defaultMessage="This person is signed out at once and cannot sign in again, in any organization. Nothing is deleted."
                            id="Admin / Suspend user consequence"
                          />
                        }
                        onConfirm={(change) => setSuspended({ variables: { id: user.id, ...change } })}
                        onDone={refetch}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ListPage>
    </div>
  );
};

type UserStatusProps = { suspendedAt?: string | null; isActive: boolean; isConfirmed: boolean; isOperator: boolean };

const UserStatus = ({ suspendedAt, isActive, isConfirmed, isOperator }: UserStatusProps) => {
  if (suspendedAt) {
    return (
      <Badge variant="warning">
        <FormattedMessage defaultMessage="Suspended" id="Admin / Suspended status" />
      </Badge>
    );
  }
  if (!isActive) {
    return (
      <Badge variant="muted">
        <FormattedMessage defaultMessage="Disabled by its directory" id="Admin / Directory status" />
      </Badge>
    );
  }
  if (isOperator) {
    return (
      <Badge>
        <FormattedMessage defaultMessage="Operator" id="Admin / Operator status" />
      </Badge>
    );
  }
  if (!isConfirmed) {
    return (
      <Badge variant="muted">
        <FormattedMessage defaultMessage="E-mail not confirmed" id="Admin / Unconfirmed status" />
      </Badge>
    );
  }
  return (
    <Badge variant="success">
      <FormattedMessage defaultMessage="Active" id="Admin / Active status" />
    </Badge>
  );
};

export default UsersPage;
