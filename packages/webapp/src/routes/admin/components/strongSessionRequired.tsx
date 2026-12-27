import { Link } from '@optimium/webapp-core/components/buttons';
import { Card, CardContent, CardHeader, CardTitle } from '@optimium/webapp-core/components/ui/card';
import { useGenerateLocalePath } from '@optimium/webapp-core/hooks';
import { FormattedMessage } from 'react-intl';

import { RoutesConfig } from '../../../app/config/routes';
import { useAuth } from '../../../shared/hooks';

export const StrongSessionRequired = () => {
  const generateLocalePath = useGenerateLocalePath();
  const { currentUser } = useAuth();

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle className="text-lg">
          <FormattedMessage defaultMessage="Prove that it is you" id="Admin / Strong session title" />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <p>
          <FormattedMessage
            defaultMessage="The console gives access to all the organizations. It only opens in a session that was started with a second factor: a code from your authenticator app, or a passkey."
            id="Admin / Strong session description"
          />
        </p>
        {currentUser?.otpEnabled ? (
          <Link to={generateLocalePath(RoutesConfig.logout)}>
            <FormattedMessage defaultMessage="Sign out, then sign in with a code" id="Admin / Strong session sign out" />
          </Link>
        ) : (
          <Link to={generateLocalePath(RoutesConfig.profile)}>
            <FormattedMessage
              defaultMessage="Turn on two-factor authentication, then sign in again"
              id="Admin / Strong session enable"
            />
          </Link>
        )}
      </CardContent>
    </Card>
  );
};
