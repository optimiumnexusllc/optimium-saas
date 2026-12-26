import { ApiClientEvents, apiEmitter } from '@optimium/webapp-api-client';
import { setupStoreInterceptors } from '@optimium/webapp-api-client/api';
import { CommonQuery } from '@optimium/webapp-api-client/providers';
import { useLocales } from '@optimium/webapp-core/hooks';
import { getLocalePath } from '@optimium/webapp-core/utils';
import { FC, PropsWithChildren, useCallback, useEffect } from 'react';
import { generatePath, useNavigate } from 'react-router';

import { RoutesConfig } from '../config/routes';
import { ApolloProvider } from './apollo';

// Set up the axios interceptors for token refresh on 401 errors
setupStoreInterceptors();

export const ApiProvider: FC<PropsWithChildren> = ({ children }) => {
  const {
    locales: { language },
  } = useLocales();
  const navigate = useNavigate();

  const navigateToLogout = useCallback(() => {
    navigate(generatePath(getLocalePath(RoutesConfig.logout), { lang: language }));
  }, [navigate, language]);

  useEffect(() => {
    apiEmitter.addEventListener(ApiClientEvents.FORCE_LOGOUT_REQUESTED, navigateToLogout);
    return () => {
      apiEmitter.removeEventListener(ApiClientEvents.FORCE_LOGOUT_REQUESTED, navigateToLogout);
    };
  }, [navigateToLogout]);

  useEffect(() => {
    localStorage.setItem('LOCALES_LANGUAGE', language || '');
  }, [language]);

  return (
    <ApolloProvider>
      <CommonQuery>{children}</CommonQuery>
    </ApolloProvider>
  );
};
