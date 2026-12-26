import { useMutation } from '@apollo/client/react';
import { gql } from '@optimium/webapp-api-client/graphql';
import { Button } from '@optimium/webapp-core/components/buttons';
import { Badge } from '@optimium/webapp-core/components/ui/badge';
import { useToast } from '@optimium/webapp-core/toast/useToast';
import { CheckCircle2, Globe, Loader2, ShieldAlert } from 'lucide-react';
import { FormattedMessage, useIntl } from 'react-intl';

export type SSODomain = {
  domain: string;
  isVerified: boolean;
  recordName: string;
  recordValue: string;
};

export type SSODomainsProps = {
  tenantId: string;
  domains: SSODomain[];
  onVerified: () => void;
};

const VERIFY_SSO_DOMAIN = gql(`
  mutation TenantSecurityVerifySSODomain($tenantId: ID!, $domain: String!) {
    verifySsoDomain(tenantId: $tenantId, domain: $domain) {
      ssoDomain {
        domain
        isVerified
      }
    }
  }
`);

export const SSODomains = ({ tenantId, domains, onVerified }: SSODomainsProps) => {
  const intl = useIntl();
  const { toast } = useToast();
  const [verifyDomain, { loading }] = useMutation(VERIFY_SSO_DOMAIN);
  const pending = domains.filter((domain) => !domain.isVerified);

  const showNotVerified = (domain: string) =>
    toast({
      description: intl.formatMessage(
        {
          defaultMessage:
            'The DNS record of {domain} was not found. A new record can take up to a few hours to be visible.',
          id: 'SSO Domains / Not verified',
        },
        { domain }
      ),
      variant: 'destructive',
    });

  const handleVerify = async (domain: string) => {
    try {
      const { data } = await verifyDomain({ variables: { tenantId, domain } });
      if (!data?.verifySsoDomain?.ssoDomain.isVerified) {
        showNotVerified(domain);
        return;
      }
      toast({
        description: intl.formatMessage(
          { defaultMessage: '{domain} is verified.', id: 'SSO Domains / Verified' },
          { domain }
        ),
        variant: 'success',
      });
      onVerified();
    } catch {
      toast({
        description: intl.formatMessage({
          defaultMessage: 'The domain could not be checked. Try again.',
          id: 'SSO Domains / Error',
        }),
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="mt-2 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">
          <FormattedMessage defaultMessage="Domains:" id="SSO Card / Domains Label" />
        </span>
        {domains.map(({ domain, isVerified }) => (
          <Badge key={domain} variant="secondary" className="text-xs font-normal">
            {isVerified ? (
              <CheckCircle2
                className="mr-1 h-3 w-3 text-emerald-600 dark:text-emerald-400"
                aria-label={intl.formatMessage({ defaultMessage: 'Verified', id: 'SSO Domains / Verified label' })}
              />
            ) : (
              <ShieldAlert
                className="mr-1 h-3 w-3 text-amber-600 dark:text-amber-400"
                aria-label={intl.formatMessage({
                  defaultMessage: 'Not verified',
                  id: 'SSO Domains / Not verified label',
                })}
              />
            )}
            {domain}
          </Badge>
        ))}
      </div>

      {pending.map(({ domain, recordName, recordValue }) => (
        <div key={domain} className="space-y-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-xs">
          <p>
            <FormattedMessage
              defaultMessage="Nobody with an address at {domain} can sign in with SSO yet. Prove that you own the domain: add this TXT record to its DNS zone, then verify."
              id="SSO Domains / Instructions"
              values={{ domain: <strong>{domain}</strong> }}
            />
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-muted-foreground">
              <FormattedMessage defaultMessage="Name" id="SSO Domains / Record name" />
            </dt>
            <dd className="select-all break-all font-mono">{recordName}</dd>
            <dt className="text-muted-foreground">
              <FormattedMessage defaultMessage="Value" id="SSO Domains / Record value" />
            </dt>
            <dd className="select-all break-all font-mono">{recordValue}</dd>
          </dl>
          <Button size="sm" variant="outline" onClick={() => handleVerify(domain)} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
            <FormattedMessage defaultMessage="Verify {domain}" id="SSO Domains / Verify" values={{ domain }} />
          </Button>
        </div>
      ))}
    </div>
  );
};
