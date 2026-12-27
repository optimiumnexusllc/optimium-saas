import { useQuery } from '@apollo/client/react';
import { Link } from '@optimium/webapp-core/components/buttons';
import { EmptyState } from '@optimium/webapp-core/components/emptyState';
import { Skeleton } from '@optimium/webapp-core/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@optimium/webapp-core/components/ui/table';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { useTenantRoles } from '@optimium/webapp-tenants/hooks';
import { FormattedDate, FormattedMessage } from 'react-intl';
import { useParams } from 'react-router-dom';

import { RoutesConfig } from '../../../app/config/routes';
import { operatorOrganizationQuery } from '../admin.graphql';
import { LoadError } from '../components/loadError';
import { OrganizationStatus } from '../components/organizationStatus';
import { SuspendOrganizationButton } from '../components/suspendOrganizationButton';

export const OrganizationPage = () => {
  const { organizationId = '' } = useParams<{ organizationId: string }>();
  const generateLocalePath = useGenerateLocalePath();
  const { getRoleTranslation } = useRoleLabel();
  const { data, error, refetch } = useQuery(operatorOrganizationQuery, {
    variables: { organizationId },
    fetchPolicy: 'cache-and-network',
  });

  if (error) return <LoadError onRetry={() => void refetch()} />;
  if (!data) return <Skeleton className="h-64 w-full" />;

  const organization = data.operatorOrganization;
  if (!organization) {
    return (
      <EmptyState>
        <FormattedMessage defaultMessage="This organization does not exist any more." id="Admin / Organization missing" />
      </EmptyState>
    );
  }

  const details = [
    {
      label: <FormattedMessage defaultMessage="Owner" id="Admin / Owner column" />,
      value: organization.ownerEmail,
    },
    { label: <FormattedMessage defaultMessage="Plan" id="Admin / Plan column" />, value: organization.plan ?? '–' },
    {
      label: <FormattedMessage defaultMessage="Created" id="Admin / Created column" />,
      value: <FormattedDate value={organization.createdAt} dateStyle="long" />,
    },
    ...(organization.suspendedAt
      ? [
          {
            label: <FormattedMessage defaultMessage="Suspended since" id="Admin / Suspended since" />,
            value: <FormattedDate value={organization.suspendedAt} dateStyle="long" timeStyle="short" />,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <Link className="h-auto p-0 text-sm" to={generateLocalePath(RoutesConfig.admin.organizations)}>
        <FormattedMessage defaultMessage="Back to the organizations" id="Admin / Back to organizations" />
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 break-words text-2xl font-semibold tracking-tight">{organization.name}</h2>
        <OrganizationStatus suspendedAt={organization.suspendedAt} />
        <div className="ml-auto">
          <SuspendOrganizationButton organization={organization} onDone={refetch} />
        </div>
      </div>

      <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {details.map(({ label, value }, index) => (
          <div key={index} className="min-w-0">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="space-y-3">
        <h3 className="text-base font-semibold">
          <FormattedMessage
            defaultMessage="{count, plural, one {# member} other {# members}}"
            id="Admin / Member count"
            values={{ count: organization.memberCount }}
          />
        </h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <FormattedMessage defaultMessage="E-mail" id="Admin / Email column" />
              </TableHead>
              <TableHead>
                <FormattedMessage defaultMessage="Role" id="Admin / Role column" />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {organization.members.map((member) => (
              <TableRow key={member.userId}>
                <TableCell>{member.email}</TableCell>
                <TableCell>{getRoleTranslation(member.role)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {organization.members.length < organization.memberCount && (
          <p className="text-sm text-muted-foreground">
            <FormattedMessage
              defaultMessage="Only the first {count} members are shown."
              id="Admin / Members cut"
              values={{ count: organization.members.length }}
            />
          </p>
        )}
      </section>
    </div>
  );
};

const useRoleLabel = () => {
  const { roleTranslations } = useTenantRoles();
  return {
    getRoleTranslation: (role: string) => roleTranslations[role.toUpperCase() as keyof typeof roleTranslations] ?? role,
  };
};

export default OrganizationPage;
