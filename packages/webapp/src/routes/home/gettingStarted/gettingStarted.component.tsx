import { TenantUserRole } from '@optimium/webapp-api-client';
import { Link } from '@optimium/webapp-core/components/buttons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@optimium/webapp-core/components/ui/card';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { cn } from '@optimium/webapp-core/lib/utils';
import { useGenerateTenantPath, useTenantRoleAccessCheck } from '@optimium/webapp-tenants/hooks';
import { ArrowRight, Check } from 'lucide-react';
import { FormattedMessage, useIntl } from 'react-intl';

import { RoutesConfig } from '../../../app/config/routes';

export type GettingStartedProps = {
  hasTeam: boolean;
  hasTwoFactor: boolean;
  hasItems: boolean;
};

/** First steps of a new organization. The card disappears once they are all done. */
export const GettingStarted = ({ hasTeam, hasTwoFactor, hasItems }: GettingStartedProps) => {
  const intl = useIntl();
  const generateTenantPath = useGenerateTenantPath();
  const generateLocalePath = useGenerateLocalePath();
  const { isAllowed: canInvite } = useTenantRoleAccessCheck([TenantUserRole.OWNER, TenantUserRole.ADMIN]);

  const steps = [
    ...(canInvite
      ? [
          {
            title: intl.formatMessage({ defaultMessage: 'Invite your team', id: 'Getting Started / Invite' }),
            link: generateTenantPath(RoutesConfig.tenant.settings.members),
            isDone: hasTeam,
          },
        ]
      : []),
    {
      title: intl.formatMessage({
        defaultMessage: 'Protect your account with two-factor authentication',
        id: 'Getting Started / Two-factor',
      }),
      link: generateLocalePath(RoutesConfig.profile),
      isDone: hasTwoFactor,
    },
    {
      title: intl.formatMessage({ defaultMessage: 'Create your first item', id: 'Getting Started / Item' }),
      link: generateTenantPath(RoutesConfig.crudDemoItem.list),
      isDone: hasItems,
    },
  ];
  const done = steps.filter(({ isDone }) => isDone).length;

  if (done === steps.length) return null;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">
          <FormattedMessage defaultMessage="First steps" id="Getting Started / Title" />
        </CardTitle>
        <CardDescription>
          <FormattedMessage
            defaultMessage="{done} of {total} done"
            id="Getting Started / Progress"
            values={{ done, total: steps.length }}
          />
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {steps.map(({ title, link, isDone }) => (
            <li key={title} className="flex items-center gap-3 py-3 text-sm">
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
                  isDone && 'border-primary bg-primary text-primary-foreground'
                )}
              >
                {isDone && (
                  <Check
                    className="h-3.5 w-3.5"
                    aria-label={intl.formatMessage({ defaultMessage: 'Done', id: 'Getting Started / Done' })}
                  />
                )}
              </span>
              {isDone ? (
                <span className="text-muted-foreground">{title}</span>
              ) : (
                <Link navLink to={link} className="flex flex-1 items-center justify-between font-medium hover:underline">
                  {title}
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
