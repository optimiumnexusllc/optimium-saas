import { useQuery } from '@apollo/client/react';
import { Link } from '@optimium/webapp-core/components/buttons';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@optimium/webapp-core/components/ui/table';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { FormattedDate, FormattedMessage, useIntl } from 'react-intl';

import { RoutesConfig } from '../../../app/config/routes';
import { operatorOrganizationsQuery } from '../admin.graphql';
import { ListPage } from '../components/listPage';
import { ListToolbar } from '../components/listToolbar';
import { OrganizationStatus } from '../components/organizationStatus';
import { useListParams } from '../useListParams';

export const OrganizationsPage = () => {
  const intl = useIntl();
  const generateLocalePath = useGenerateLocalePath();
  const list = useListParams();
  const { data, previousData, error, refetch } = useQuery(operatorOrganizationsQuery, {
    variables: { ...list.variables, search: list.search, onlySuspended: list.isFiltered },
    fetchPolicy: 'cache-and-network',
  });

  return (
    <div className="space-y-6">
      <ListToolbar
        list={list}
        searchLabel={intl.formatMessage({
          defaultMessage: 'Name of the organization or e-mail of its owner',
          id: 'Admin / Search organizations',
        })}
        filterLabel={<FormattedMessage defaultMessage="Suspended only" id="Admin / Suspended only" />}
      />
      <ListPage
        list={list}
        result={(data ?? previousData)?.operatorOrganizations}
        hasError={!!error}
        onRetry={() => void refetch()}
        empty={
          <FormattedMessage defaultMessage="No organization matches this search." id="Admin / No organization" />
        }
      >
        {(organizations) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <FormattedMessage defaultMessage="Organization" id="Admin / Organization column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Owner" id="Admin / Owner column" />
                </TableHead>
                <TableHead className="text-right">
                  <FormattedMessage defaultMessage="Members" id="Admin / Members column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Plan" id="Admin / Plan column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Created" id="Admin / Created column" />
                </TableHead>
                <TableHead>
                  <FormattedMessage defaultMessage="Status" id="Admin / Status column" />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.map((organization) => (
                <TableRow key={organization.id}>
                  <TableCell className="min-w-48">
                    <Link
                      className="h-auto justify-start whitespace-normal p-0 text-left font-medium"
                      to={generateLocalePath(RoutesConfig.admin.organization, { organizationId: organization.id })}
                    >
                      {organization.name}
                    </Link>
                    {organization.isPersonal && (
                      <p className="text-xs text-muted-foreground">
                        <FormattedMessage defaultMessage="Personal space" id="Admin / Personal organization" />
                      </p>
                    )}
                  </TableCell>
                  <TableCell>{organization.ownerEmail}</TableCell>
                  <TableCell className="text-right tabular-nums">{organization.memberCount}</TableCell>
                  <TableCell>{organization.plan ?? '–'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <FormattedDate value={organization.createdAt} dateStyle="medium" />
                  </TableCell>
                  <TableCell>
                    <OrganizationStatus suspendedAt={organization.suspendedAt} />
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

export default OrganizationsPage;
