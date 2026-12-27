import { BRAND } from '../env';
import type { Content } from './types';

const name = BRAND.name;

export const en: Content = {
  meta: {
    home: {
      title: `${name}: the walled-off workspace`,
      description: `Accounts, roles, documents and billing for your team in one place. Every organization is isolated, down to the database.`,
    },
    features: {
      title: `Features – ${name}`,
      description: `Members, custom roles, single sign-on, activity log, encrypted backups, API and webhooks.`,
    },
    security: {
      title: `Security – ${name}`,
      description: `Isolation between organizations, two-factor authentication, passkeys, SSO, backups: answers for your IT department.`,
    },
    pricing: {
      title: `Pricing – ${name}`,
      description: `A free plan and one subscription, monthly or yearly, with no limit on members.`,
    },
    contact: { title: `Contact – ${name}`, description: `A question about ${name}? Write to us.` },
    legal: { title: `Legal notice – ${name}`, description: `Publisher and host of the ${name} website.` },
    privacy: {
      title: `Privacy policy – ${name}`,
      description: `The data that ${name} processes, why, for how long, and your rights.`,
    },
    terms: { title: `Terms and conditions – ${name}`, description: `Terms of use and sale of ${name}.` },
  },
  nav: {
    label: 'Main navigation',
    skip: 'Skip to content',
    features: 'Features',
    security: 'Security',
    pricing: 'Pricing',
    contact: 'Contact',
    signIn: 'Sign in',
    signUp: 'Create an account',
    otherLanguage: 'Français',
    legal: 'Legal notice',
    privacy: 'Privacy',
    terms: 'Terms and conditions',
    footer: 'Information',
  },
  home: {
    title: 'Every customer sees only their own data.',
    lead: `${name} brings together your team’s accounts, roles, documents and billing. Even when the application makes a mistake, the database refuses to show the rows of another organization.`,
    register: {
      caption: 'The same table, seen by three customers',
      choose: 'Who is signed in?',
      columns: ['Organization', 'Document', 'Changed'],
      organizations: ['Atelier Lumen', 'Cabinet Verne', 'Studio Nord'],
      rows: [
        [0, 'Quote for the lobby', '12 March'],
        [1, 'Service agreement', '12 March'],
        [2, 'Shooting schedule', '11 March'],
        [0, 'Lighting plan, v3', '10 March'],
        [1, 'Hearing report', '9 March'],
        [2, 'March budget', '8 March'],
        [0, 'Supplier invoice', '7 March'],
      ],
      note: 'Fictional example',
    },
    workspace: {
      title: 'One space for each organization',
      text: 'A person can belong to several organizations and move between them, with a different role in each.',
      alt: 'Dashboard of an organization: first steps, key figures and activity of the week',
      items: [
        { title: 'Invite', text: 'An e-mail address is enough. You see who has accepted and who has not answered.' },
        { title: 'Share out', text: 'Build roles one permission at a time, from billing to backups.' },
        { title: 'Check', text: 'The log keeps who changed what, and when. Filter it and export it.' },
      ],
    },
    access: {
      title: 'Your directory decides who gets in',
      text: 'Connect your identity provider with SAML or OpenID Connect, and your directory with SCIM. When someone leaves your directory, their access here ends too, with nothing to do.',
      link: 'See all the features',
    },
    questions: { title: 'What your IT department will ask', link: 'Read all the answers' },
    closing: {
      title: 'Start without a payment card',
      free: 'The free plan has no time limit. The subscription costs {price} a month, for the whole team.',
      link: 'Compare the plans',
    },
  },
  features: {
    title: 'What your team can do',
    lead: 'The pictures come from the app, filled with a fictional company.',
    summary: 'On this page',
    items: [
      {
        id: 'members',
        title: 'Members',
        text: 'Invite by e-mail, choose the role, and follow the pending invitations.',
        points: ['A person can belong to several organizations', 'Removing a member ends their access at once'],
        shot: 'members',
        alt: 'List of members with their role and the state of their invitation',
      },
      {
        id: 'roles',
        title: 'Custom roles',
        text: 'Start from the roles provided, or build your own by ticking permissions.',
        points: ['27 permissions, grouped by subject', 'One person can hold several roles'],
        shot: 'roles',
        alt: 'List of the system roles and of the roles created by the organization',
      },
      {
        id: 'sign-on',
        title: 'Single sign-on',
        text: 'Your colleagues sign in with their company account.',
        points: [
          'SAML 2.0 and OpenID Connect',
          'Accounts created and removed automatically with SCIM',
          'A DNS record proves that you own the domain',
        ],
        shot: 'security',
        alt: 'Security settings with the verified domains and single sign-on',
      },
      {
        id: 'log',
        title: 'Activity log',
        text: 'Find who made a change and when, with the values before and after.',
        points: ['Filters by person, type and period', 'Export of the result'],
        shot: 'activity',
        alt: 'Log listing the recent actions and their author',
      },
      {
        id: 'backups',
        title: 'Backups',
        text: 'Schedule backups of your organization, and restore them from the app.',
        points: ['Encrypted with a key for each organization', 'You choose the data to include'],
        shot: 'backups',
        alt: 'Settings of the scheduled backups and list of backups',
      },
      {
        id: 'api',
        title: 'API and webhooks',
        text: 'Connect your tools: read and write through the API, or receive a call when something changes.',
        points: ['Keys with a limited scope and an expiry date', 'Signed webhooks, sent again after a failure'],
        shot: 'developers',
        alt: 'List of the API keys and webhooks of the organization',
      },
    ],
  },
  security: {
    title: 'The answers, before the questions',
    lead: 'What you need to fill in the security questionnaire of your IT department.',
    items: [
      {
        question: 'Can another customer see our data?',
        answer:
          'No. The application filters every request by organization, then PostgreSQL checks again, row by row (Row-Level Security). If a developer forgets the filter, the database returns nothing from other organizations.',
      },
      {
        question: 'How do our colleagues sign in?',
        answer:
          'With your company account (SAML or OpenID Connect), a passkey, or a password completed by a one-time code.',
      },
      {
        question: 'What happens when someone leaves the company?',
        answer:
          'If your directory is connected with SCIM, their access is removed automatically. Otherwise an administrator removes it in one click. The change is immediate.',
      },
      {
        question: 'Can your team look at our data?',
        answer:
          'The console of our team shows the name of your organization, its members and its plan, not the content of your documents. It requires two-factor authentication, and every suspension is recorded with its reason. As with any host, the administrators of the server have technical access to the database.',
      },
      {
        question: 'How are exchanges and secrets protected?',
        answer:
          'Every exchange goes through HTTPS. Passwords and API keys are never kept in clear: only their fingerprint is stored. The secrets of the webhooks are encrypted.',
      },
      {
        question: 'Is the data backed up?',
        answer:
          'The database is copied every day. You can also schedule backups of your organization, encrypted with its own key, and restore them yourself.',
      },
      {
        question: 'How do we get our data back?',
        answer: 'Through the API, with the export of the activity log, or by asking us for a full copy.',
      },
    ],
    report: {
      title: 'Have you found a vulnerability?',
      text: 'Describe it in a message, without publishing it. We will answer and keep you informed of the fix.',
      link: 'Report a vulnerability',
    },
  },
  pricing: {
    title: 'One price for the organization, not for each person',
    lead: 'Invite the whole team: the price stays the same.',
    plans: { free: 'Free', monthly: 'Monthly', yearly: 'Yearly' },
    per: { month: 'a month', year: 'a year' },
    noTax: 'Prices exclude tax.',
    yearlyNote: 'that is {price} a month',
    included: 'Included',
    notIncluded: 'Not included',
    offer: 'Plan',
    rows: [
      { label: 'Unlimited members', free: true },
      { label: 'Two-factor authentication and passkeys', free: true },
      { label: 'Creation of API keys and webhooks', free: false },
      { label: 'Setup of single sign-on (SSO)', free: false },
      { label: 'Activity log', free: false },
    ],
    choose: 'Create an account',
    faqTitle: 'Before you subscribe',
    faq: [
      {
        question: 'Do I need a payment card to try it?',
        answer: 'No. Every account starts on the free plan. The card is only asked for when you subscribe.',
      },
      {
        question: 'How do I move from monthly to yearly?',
        answer: 'In the app, under Subscriptions. You must own the organization, or have a role that manages billing.',
      },
      {
        question: 'How do I cancel?',
        answer:
          'In the same place, at any time. The subscription stays active until the end of the paid period, then the organization goes back to the free plan. Your data stays in place, and the settings that need a subscription can no longer be changed.',
      },
      {
        question: 'Where does my card data go?',
        answer: 'To Stripe, our payment provider. We only see the last four digits and the expiry date.',
      },
    ],
  },
  contact: {
    title: 'Write to us',
    lead: 'A question about the plans, a demonstration, a special need: someone from the team will answer.',
    name: 'Name',
    email: 'E-mail',
    company: 'Company',
    optional: 'optional',
    message: 'Your message',
    trap: 'Leave this field empty',
    privacy: 'We use this information to answer you, then delete it after 12 months.',
    privacyLink: 'Read more',
    submit: 'Send the message',
    sending: 'Sending',
    sent: 'Message sent. We will answer at the address you gave.',
    errors: {
      limit: 'You have sent several messages in a short time. Try again in an hour.',
      server: 'The message was not sent. Check your connection and try again: your text is still here.',
      invalid: 'Correct the fields shown, then send the message again.',
      email: 'Give a full address, such as name@example.com.',
      required: 'Fill in this field.',
    },
    noScript: 'This form needs JavaScript.',
  },
  notFound: {
    title: 'This page does not exist',
    text: 'The address has changed, or it contains a mistake.',
    link: 'Back to the home page',
  },
  toComplete: 'to be completed',
  updated: 'Last updated:',
};
