import { ENV } from '@optimium/webapp-core/config/env';
import { useLocale } from '@optimium/webapp-core/hooks';
import { ReactElement, useEffect } from 'react';

// Addresses of the legal pages in packages/website
const PATHS = {
  fr: { privacy: '/confidentialite', terms: '/conditions' },
  en: { privacy: '/en/privacy', terms: '/en/terms' },
};

type LegalPageProps = {
  page: 'privacy' | 'terms';
  /** Shown when the app is deployed without the website */
  fallback: ReactElement;
};

/** The website holds the legal pages: one text, that visitors can read before they have an account. */
export const LegalPage = ({ page, fallback }: LegalPageProps) => {
  const locale = useLocale();
  const url = ENV.WEBSITE_URL && ENV.WEBSITE_URL + (locale === 'fr' ? PATHS.fr : PATHS.en)[page];

  useEffect(() => {
    if (url) window.location.replace(url);
  }, [url]);

  return url ? null : fallback;
};
