export const LANGUAGES = ['fr', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

// The app links to `privacy` and `terms`: see legalPage.component.tsx in packages/webapp
export const ROUTES = {
  home: { fr: '/', en: '/en' },
  features: { fr: '/fonctionnalites', en: '/en/features' },
  security: { fr: '/securite', en: '/en/security' },
  pricing: { fr: '/tarifs', en: '/en/pricing' },
  contact: { fr: '/contact', en: '/en/contact' },
  legal: { fr: '/mentions-legales', en: '/en/legal-notice' },
  privacy: { fr: '/confidentialite', en: '/en/privacy' },
  terms: { fr: '/conditions', en: '/en/terms' },
} as const satisfies Record<string, Record<Language, string>>;

export type RouteName = keyof typeof ROUTES;
