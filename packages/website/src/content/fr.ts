import { BRAND } from '../env';
import type { Content } from './types';

const name = BRAND.name;

export const fr: Content = {
  meta: {
    home: {
      title: `${name} : l’espace de travail cloisonné`,
      description: `Comptes, rôles, documents et facturation de votre équipe au même endroit. Chaque organisation est isolée jusque dans la base de données.`,
    },
    features: {
      title: `Fonctionnalités – ${name}`,
      description: `Membres, rôles sur mesure, connexion d’entreprise, journal d’activité, sauvegardes chiffrées, API et webhooks.`,
    },
    security: {
      title: `Sécurité – ${name}`,
      description: `Isolation des organisations, double authentification, passkeys, SSO, sauvegardes : les réponses aux questions de votre service informatique.`,
    },
    pricing: {
      title: `Tarifs – ${name}`,
      description: `Une offre gratuite et un abonnement au mois ou à l’année, sans limite de membres.`,
    },
    contact: { title: `Contact – ${name}`, description: `Une question sur ${name} ? Écrivez-nous.` },
    legal: { title: `Mentions légales – ${name}`, description: `Éditeur et hébergeur du site ${name}.` },
    privacy: {
      title: `Politique de confidentialité – ${name}`,
      description: `Les données que ${name} traite, pourquoi, combien de temps, et vos droits.`,
    },
    terms: { title: `Conditions générales – ${name}`, description: `Conditions générales d’utilisation et de vente de ${name}.` },
  },
  nav: {
    label: 'Navigation principale',
    skip: 'Aller au contenu',
    features: 'Fonctionnalités',
    security: 'Sécurité',
    pricing: 'Tarifs',
    contact: 'Contact',
    signIn: 'Se connecter',
    signUp: 'Créer un compte',
    otherLanguage: 'English',
    legal: 'Mentions légales',
    privacy: 'Confidentialité',
    terms: 'Conditions générales',
    footer: 'Informations',
  },
  home: {
    title: 'Chaque client ne voit que ses données.',
    lead: `${name} réunit les comptes, les rôles, les documents et la facturation de votre équipe. Même en cas d’erreur dans l’application, la base de données refuse de montrer les lignes d’une autre organisation.`,
    register: {
      caption: 'La même table, vue par trois clients',
      choose: 'Qui est connecté ?',
      columns: ['Organisation', 'Document', 'Modifié'],
      organizations: ['Atelier Lumen', 'Cabinet Verne', 'Studio Nord'],
      rows: [
        [0, 'Devis rénovation du hall', '12 mars'],
        [1, 'Contrat de prestation', '12 mars'],
        [2, 'Planning de tournage', '11 mars'],
        [0, 'Plan d’éclairage, v3', '10 mars'],
        [1, 'Compte rendu d’audience', '9 mars'],
        [2, 'Budget de mars', '8 mars'],
        [0, 'Facture fournisseur', '7 mars'],
      ],
      note: 'Exemple fictif',
    },
    workspace: {
      title: 'Un espace par organisation',
      text: 'Une personne peut appartenir à plusieurs organisations et passer de l’une à l’autre, avec un rôle différent dans chacune.',
      alt: 'Tableau de bord d’une organisation : premiers pas, chiffres clés et activité de la semaine',
      items: [
        { title: 'Inviter', text: 'Une adresse e-mail suffit. Vous voyez qui a accepté et qui n’a pas répondu.' },
        { title: 'Répartir', text: 'Les rôles se composent autorisation par autorisation, de la facturation aux sauvegardes.' },
        { title: 'Vérifier', text: 'Le journal garde qui a changé quoi, et quand. Il se filtre et s’exporte.' },
      ],
    },
    access: {
      title: 'Votre annuaire décide qui entre',
      text: 'Reliez votre fournisseur d’identité avec SAML ou OpenID Connect, et votre annuaire avec SCIM. Un départ enregistré dans votre annuaire retire l’accès ici, sans intervention.',
      link: 'Voir toutes les fonctionnalités',
    },
    questions: { title: 'Ce que votre service informatique va demander', link: 'Lire toutes les réponses' },
    closing: {
      title: 'Commencez sans carte bancaire',
      free: 'L’offre gratuite n’a pas de limite de durée. L’abonnement coûte {price} par mois, pour toute l’équipe.',
      link: 'Comparer les offres',
    },
  },
  features: {
    title: 'Ce que votre équipe peut faire',
    lead: 'Les captures viennent de l’application, remplie avec une entreprise fictive.',
    summary: 'Sur cette page',
    items: [
      {
        id: 'membres',
        title: 'Membres',
        text: 'Invitez par e-mail, choisissez le rôle, et suivez les invitations en attente.',
        points: [
          'Une personne peut appartenir à plusieurs organisations',
          'Le retrait d’un membre coupe son accès immédiatement',
        ],
        shot: 'members',
        alt: 'Liste des membres avec leur rôle et l’état de leur invitation',
      },
      {
        id: 'roles',
        title: 'Rôles sur mesure',
        text: 'Partez des rôles fournis, ou créez les vôtres en cochant les autorisations.',
        points: ['27 autorisations, par thème', 'Une même personne peut cumuler plusieurs rôles'],
        shot: 'roles',
        alt: 'Liste des rôles système et des rôles créés par l’organisation',
      },
      {
        id: 'connexion',
        title: 'Connexion d’entreprise',
        text: 'Vos collaborateurs se connectent avec le compte de l’entreprise.',
        points: [
          'SAML 2.0 et OpenID Connect',
          'Création et retrait automatiques des comptes avec SCIM',
          'La propriété du domaine est prouvée par un enregistrement DNS',
        ],
        shot: 'security',
        alt: 'Réglages de sécurité avec les domaines vérifiés et la connexion d’entreprise',
      },
      {
        id: 'journal',
        title: 'Journal d’activité',
        text: 'Retrouvez l’auteur et la date d’un changement, avec les valeurs avant et après.',
        points: ['Filtres par personne, type et période', 'Export du résultat'],
        shot: 'activity',
        alt: 'Journal listant les actions récentes et leur auteur',
      },
      {
        id: 'sauvegardes',
        title: 'Sauvegardes',
        text: 'Programmez des sauvegardes de votre organisation, et restaurez-les depuis l’application.',
        points: ['Chiffrées avec une clé propre à chaque organisation', 'Vous choisissez les données à inclure'],
        shot: 'backups',
        alt: 'Réglages des sauvegardes programmées et liste des sauvegardes',
      },
      {
        id: 'api',
        title: 'API et webhooks',
        text: 'Reliez vos outils : lisez et écrivez par l’API, ou recevez un appel quand quelque chose change.',
        points: [
          'Des clés à portée limitée, avec une date d’expiration',
          'Des webhooks signés, relancés en cas d’échec',
        ],
        shot: 'developers',
        alt: 'Liste des clés d’API et des webhooks de l’organisation',
      },
    ],
  },
  security: {
    title: 'Les réponses, avant les questions',
    lead: 'De quoi remplir le questionnaire de sécurité de votre service informatique.',
    items: [
      {
        question: 'Un autre client peut-il voir nos données ?',
        answer:
          'Non. L’application filtre chaque demande par organisation, puis PostgreSQL refait ce contrôle ligne par ligne (Row-Level Security). Si un développeur oublie le filtre, la base ne renvoie rien des autres organisations.',
      },
      {
        question: 'Comment nos collaborateurs se connectent-ils ?',
        answer:
          'Avec le compte de votre entreprise (SAML ou OpenID Connect), une passkey, ou un mot de passe complété par un code à usage unique.',
      },
      {
        question: 'Que se passe-t-il quand quelqu’un quitte l’entreprise ?',
        answer:
          'Si votre annuaire est relié par SCIM, son accès est retiré automatiquement. Sinon, un administrateur le retire en un clic. Le changement est immédiat.',
      },
      {
        question: 'Votre équipe peut-elle consulter nos données ?',
        answer:
          'La console de notre équipe montre le nom de votre organisation, ses membres et son offre, pas le contenu de vos documents. Elle exige une double authentification, et chaque suspension y est enregistrée avec son motif. Comme chez tout hébergeur, les administrateurs du serveur ont un accès technique à la base.',
      },
      {
        question: 'Comment les échanges et les secrets sont-ils protégés ?',
        answer:
          'Tous les échanges passent par HTTPS. Les mots de passe et les clés d’API ne sont jamais conservés en clair : seule leur empreinte est enregistrée. Les secrets des webhooks sont chiffrés.',
      },
      {
        question: 'Les données sont-elles sauvegardées ?',
        answer:
          'La base est copiée chaque jour. Vous pouvez aussi programmer les sauvegardes de votre organisation, chiffrées avec une clé qui lui est propre, et les restaurer vous-même.',
      },
      {
        question: 'Comment récupérer nos données ?',
        answer: 'Par l’API, par l’export du journal d’activité, ou en nous demandant une copie complète.',
      },
    ],
    report: {
      title: 'Vous avez trouvé une faille ?',
      text: 'Décrivez-la dans un message, sans la publier. Nous vous répondons et nous vous tenons au courant de la correction.',
      link: 'Signaler une faille',
    },
  },
  pricing: {
    title: 'Un prix par organisation, pas par personne',
    lead: 'Invitez toute l’équipe : le prix ne change pas.',
    plans: { free: 'Gratuit', monthly: 'Mensuel', yearly: 'Annuel' },
    per: { month: 'par mois', year: 'par an' },
    noTax: 'Prix hors taxes.',
    yearlyNote: 'soit {price} par mois',
    included: 'Inclus',
    notIncluded: 'Non inclus',
    offer: 'Offre',
    rows: [
      { label: 'Membres sans limite', free: true },
      { label: 'Double authentification et passkeys', free: true },
      { label: 'Création de clés d’API et de webhooks', free: false },
      { label: 'Réglage de la connexion d’entreprise (SSO)', free: false },
      { label: 'Journal d’activité', free: false },
    ],
    choose: 'Créer un compte',
    faqTitle: 'Avant de vous abonner',
    faq: [
      {
        question: 'Faut-il une carte bancaire pour essayer ?',
        answer: 'Non. Tout compte commence avec l’offre gratuite. La carte n’est demandée qu’au moment de l’abonnement.',
      },
      {
        question: 'Comment passer du mois à l’année ?',
        answer: 'Dans l’application, rubrique Abonnements. Il faut être propriétaire de l’organisation, ou avoir un rôle qui gère la facturation.',
      },
      {
        question: 'Comment résilier ?',
        answer:
          'Dans la même rubrique, à tout moment. L’abonnement reste actif jusqu’à la fin de la période payée, puis l’organisation repasse à l’offre gratuite. Vos données restent en place, et les réglages réservés à l’abonnement ne sont plus modifiables.',
      },
      {
        question: 'Où vont les données de ma carte ?',
        answer: 'Chez Stripe, notre prestataire de paiement. Nous ne voyons que les quatre derniers chiffres et la date d’expiration.',
      },
    ],
  },
  contact: {
    title: 'Écrivez-nous',
    lead: 'Une question sur l’offre, une démonstration, un besoin particulier : une personne de l’équipe vous répond.',
    name: 'Nom',
    email: 'E-mail',
    company: 'Entreprise',
    optional: 'facultatif',
    message: 'Votre message',
    trap: 'Laissez ce champ vide',
    privacy: 'Nous utilisons ces informations pour vous répondre, puis nous les supprimons au bout de 12 mois.',
    privacyLink: 'En savoir plus',
    submit: 'Envoyer le message',
    sending: 'Envoi en cours',
    sent: 'Message envoyé. Nous vous répondrons à l’adresse indiquée.',
    errors: {
      limit: 'Vous avez envoyé plusieurs messages en peu de temps. Réessayez dans une heure.',
      server: 'Le message n’est pas parti. Vérifiez votre connexion et réessayez : votre texte est toujours là.',
      invalid: 'Corrigez les champs signalés, puis renvoyez le message.',
      email: 'Indiquez une adresse complète, comme nom@exemple.fr.',
      required: 'Remplissez ce champ.',
    },
    noScript: 'Ce formulaire a besoin de JavaScript.',
  },
  notFound: {
    title: 'Cette page n’existe pas',
    text: 'L’adresse a changé, ou elle contient une erreur.',
    link: 'Revenir à l’accueil',
  },
  toComplete: 'à compléter',
  updated: 'Dernière mise à jour :',
};
