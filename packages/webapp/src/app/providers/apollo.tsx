import { ApolloProvider as Provider } from '@apollo/client/react';
import { apolloClient, apolloEmitter } from '@optimium/webapp-api-client';
import { useLocales } from '@optimium/webapp-core/hooks';
import { ToastEmitterActions } from '@optimium/webapp-core/toast/toastProvider/toastProvider.types';
import { useToast } from '@optimium/webapp-core/toast/useToast';
import { ReactNode, useEffect } from 'react';

export const ApolloProvider = ({ children }: { children: ReactNode }) => {
  const { toast } = useToast();
  const {
    locales: { language },
  } = useLocales();

  useEffect(() => {
    apolloEmitter.addEventListener(ToastEmitterActions.ADD_TOAST, toast);

    return () => {
      apolloEmitter.removeEventListener(ToastEmitterActions.ADD_TOAST, toast);
    };
  }, [toast]);

  useEffect(() => {
    localStorage.setItem('LOCALES_LANGUAGE', language || '');
  }, [language]);

  return <Provider client={apolloClient as any}>{children}</Provider>;
};
