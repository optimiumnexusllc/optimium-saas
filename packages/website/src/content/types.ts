import type { RouteName } from '../routes';

export type Shot = 'dashboard' | 'members' | 'roles' | 'security' | 'activity' | 'backups' | 'developers';

export type Feature = { id: string; title: string; text: string; points: string[]; shot: Shot; alt: string };
export type Question = { question: string; answer: string };

export type Content = {
  meta: Record<RouteName, { title: string; description: string }>;
  nav: {
    label: string;
    skip: string;
    features: string;
    security: string;
    pricing: string;
    contact: string;
    signIn: string;
    signUp: string;
    otherLanguage: string;
    legal: string;
    privacy: string;
    terms: string;
    footer: string;
  };
  home: {
    title: string;
    lead: string;
    register: {
      caption: string;
      choose: string;
      columns: [organization: string, document: string, date: string];
      organizations: [string, string, string];
      rows: [organization: number, document: string, date: string][];
      note: string;
    };
    workspace: { title: string; text: string; alt: string; items: { title: string; text: string }[] };
    access: { title: string; text: string; link: string };
    questions: { title: string; link: string };
    closing: { title: string; free: string; link: string };
  };
  features: { title: string; lead: string; summary: string; items: Feature[] };
  security: { title: string; lead: string; items: Question[]; report: { title: string; text: string; link: string } };
  pricing: {
    title: string;
    lead: string;
    plans: { free: string; monthly: string; yearly: string };
    per: { month: string; year: string };
    noTax: string;
    yearlyNote: string;
    included: string;
    notIncluded: string;
    offer: string;
    rows: { label: string; free: boolean }[];
    choose: string;
    faqTitle: string;
    faq: Question[];
  };
  contact: {
    title: string;
    lead: string;
    name: string;
    email: string;
    company: string;
    optional: string;
    message: string;
    trap: string;
    privacy: string;
    privacyLink: string;
    submit: string;
    sending: string;
    sent: string;
    errors: { limit: string; server: string; invalid: string; email: string; required: string };
    noScript: string;
  };
  notFound: { title: string; text: string; link: string };
  toComplete: string;
  updated: string;
};
