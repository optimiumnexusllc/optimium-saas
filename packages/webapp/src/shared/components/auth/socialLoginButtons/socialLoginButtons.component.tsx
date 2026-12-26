import { useOAuthLogin } from '@optimium/webapp-api-client/api/auth';
import { Button } from '@optimium/webapp-core/components/ui/button';
import { ENV } from '@optimium/webapp-core/config/env';
import { HTMLAttributes } from 'react';
import { FormattedMessage } from 'react-intl';

import { FacebookIcon, GoogleIcon } from '../../../../images/icons';
import { OAuthProvider } from '../../../../modules/auth/auth.types';

export enum SignupButtonsVariant {
  LOGIN,
  SIGNUP,
}

export type SocialLoginButtonsProps = HTMLAttributes<HTMLDivElement> & {
  variant: SignupButtonsVariant;
};

export const SocialLoginButtons = ({ variant, ...props }: SocialLoginButtonsProps) => {
  const oAuthLogin = useOAuthLogin();
  const handleGoogleLogin = () => oAuthLogin(OAuthProvider.Google);
  const handleFacebookLogin = () => oAuthLogin(OAuthProvider.Facebook);

  return (
    <div className="flex w-full flex-col gap-4" {...props}>
      {ENV.ENABLE_FACEBOOK_LOGIN && (
        <Button variant="outline" size="lg" className="w-full" onClick={handleFacebookLogin}>
          <FacebookIcon size={20} className="h-5 w-5" />
          {variant === SignupButtonsVariant.LOGIN ? (
            <FormattedMessage defaultMessage="Log in with Facebook" id="Auth / Login / Facebook login button" />
          ) : (
            <FormattedMessage defaultMessage="Sign up with Facebook" id="Auth / Signup / Facebook signup button" />
          )}
        </Button>
      )}

      {ENV.ENABLE_GOOGLE_LOGIN && (
        <Button variant="outline" size="lg" className="w-full" onClick={handleGoogleLogin}>
        <GoogleIcon size={20} className="h-5 w-5" />
        {variant === SignupButtonsVariant.LOGIN ? (
          <FormattedMessage defaultMessage="Log in with Google" id="Auth / Login / Google login button" />
        ) : (
          <FormattedMessage defaultMessage="Sign up with Google" id="Auth / Signup / Google signup button" />
        )}
        </Button>
      )}
    </div>
  );
};
