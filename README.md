<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/images/logo-dark.png">
    <img src=".github/images/logo-light.png" alt="Optimium SaaS" width="360">
  </picture>
</p>

<p align="center">
  <b>La souche pour construire des SaaS multi-organisations sécurisés, sur votre propre serveur.</b>
</p>

<p align="center">
  <a href="https://github.com/optimiumnexusllc/optimium-saas/actions/workflows/ci.yml"><img src="https://github.com/optimiumnexusllc/optimium-saas/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://github.com/optimiumnexusllc/optimium-saas/actions/workflows/production-stack.yml"><img src="https://github.com/optimiumnexusllc/optimium-saas/actions/workflows/production-stack.yml/badge.svg?branch=main" alt="Mise en production"></a>
  <a href="https://github.com/optimiumnexusllc/optimium-saas/actions/workflows/security.yml"><img src="https://github.com/optimiumnexusllc/optimium-saas/actions/workflows/security.yml/badge.svg?branch=main" alt="Sécurité"></a>
</p>

<p align="center">
  <a href="#créer-un-nouveau-saas">Créer un SaaS</a> ·
  <a href="#développer-sur-votre-machine">Développer</a> ·
  <a href="#mettre-en-ligne-sur-un-vps">Mettre en ligne</a> ·
  <a href="packages/internal/docs/docs">Documentation</a> ·
  <a href="CHANGELOG.md">Nouveautés</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/screenshots/dashboard-dark.webp">
  <img src=".github/images/screenshots/dashboard.webp" alt="Tableau de bord d’une organisation fictive : premiers pas, chiffres clés, activité et rôles de l’équipe">
</picture>

Site vitrine, application, console opérateur, API et déploiement sont déjà en place. Il reste à écrire ce qui fait votre
produit.

## En images

<table>
<tr>
<td width="50%" valign="top"><img src=".github/images/screenshots/website.webp" alt="Page d’accueil du site vitrine"><br><b>Site vitrine</b><br>Public, en français et en anglais, avec contact et pages légales.</td>
<td width="50%" valign="top"><img src=".github/images/screenshots/website-pricing.webp" alt="Page des tarifs"><br><b>Tarifs</b><br>Lus dans le fichier qui crée les offres dans Stripe.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src=".github/images/screenshots/console-organizations.webp" alt="Liste des organisations dans la console opérateur"><br><b>Console opérateur</b><br>Toutes les organisations, pour votre équipe seulement.</td>
<td width="50%" valign="top"><img src=".github/images/screenshots/console-messages.webp" alt="Messages reçus dans la console opérateur"><br><b>Messages</b><br>Ceux du formulaire de contact du site.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src=".github/images/screenshots/members.webp" alt="Membres"><br><b>Membres</b><br>Invitations par e-mail, rôles et suivi des acceptations.</td>
<td width="50%" valign="top"><img src=".github/images/screenshots/roles.webp" alt="Rôles sur mesure"><br><b>Rôles sur mesure</b><br>Rôles système et personnalisés, avec 27 autorisations.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src=".github/images/screenshots/security.webp" alt="SSO d’entreprise"><br><b>SSO d’entreprise</b><br>SAML et OIDC, avec preuve de propriété du domaine par DNS.</td>
<td width="50%" valign="top"><img src=".github/images/screenshots/developers.webp" alt="API et webhooks"><br><b>API et webhooks</b><br>Clés à portée limitée, webhooks signés et relancés.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src=".github/images/screenshots/activity.webp" alt="Journal d’activité"><br><b>Journal d’activité</b><br>Qui a changé quoi, et quand. Filtrable et exportable.</td>
<td width="50%" valign="top"><img src=".github/images/screenshots/backups.webp" alt="Sauvegardes"><br><b>Sauvegardes</b><br>Chiffrées, avec une clé par organisation, et restaurables.</td>
</tr>
<tr>
<td width="50%" valign="top"><img src=".github/images/screenshots/profile.webp" alt="Profil"><br><b>Profil</b><br>Photo, langue, mot de passe, double authentification, passkeys.</td>
<td width="50%" valign="top"><img src=".github/images/screenshots/login.webp" alt="Connexion"><br><b>Connexion</b><br>Seules les méthodes que vous configurez s’affichent.</td>
</tr>
</table>

<sub>L’entreprise et les personnes affichées sont fictives.</sub>

## Créer un nouveau SaaS

1. Créez un dépôt GitHub vide, puis copiez-y la souche :

   ```bash
   git clone https://github.com/optimiumnexusllc/optimium-saas mon-produit && cd mon-produit
   git remote rename origin souche
   git remote add origin https://github.com/optimiumnexusllc/mon-produit
   ```

2. Donnez-lui son identité. La commande change le nom partout et régénère logos, icônes et couleurs
   ([uv](https://docs.astral.sh/uv/getting-started/installation/) est nécessaire) :

   ```bash
   uv run scripts/brand/apply.py --name "Mon Produit" --slug mon-produit \
     --repository optimiumnexusllc/mon-produit --color "#7a3e9d"
   ```

3. Relisez les changements avec `git diff`, puis `git commit` et `git push -u origin main`.
4. Remplacez le module d'exemple `packages/backend/apps/demo` par votre première fonctionnalité.
5. [Refaites les captures](#refaire-les-captures) de ce README avec votre logo.

Gardez `LICENSE` et `NOTICE.md` : la licence MIT du code d'origine l'exige.

## Ce qui est inclus

| Domaine      | Contenu                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Site vitrine | Accueil, fonctionnalités, sécurité, tarifs, contact, pages légales, en français et en anglais                             |
| Console      | Organisations, utilisateurs, suspension avec motif, messages, état des services, journal des actions                      |
| Comptes      | E-mail, Google, Facebook, double authentification, passkeys                                                               |
| Entreprise   | SSO SAML et OIDC avec domaines vérifiés, annuaire SCIM, rôles personnalisables, journal d'activité                        |
| Isolation    | Organisations séparées par le code **et** par PostgreSQL (Row-Level Security)                                             |
| Développeurs | Clés d'API, API REST publique, webhooks signés et relancés                                                                |
| Facturation  | Abonnements et paiements Stripe                                                                                           |
| Interface    | React, thème clair et sombre, en français et en anglais ; polonais, allemand, espagnol, chinois, hindi et arabe en partie |
| Exploitation | Déploiement VPS, sauvegardes, copie chiffrée hors site ; AWS et Render aussi possibles                                    |

## Architecture

```mermaid
flowchart LR
  navigateur([Navigateur]) --> caddy
  clients([Outils de vos clients]) -->|clé d'API| caddy
  subgraph vps [Votre VPS]
    caddy[Caddy<br>HTTPS] -->|domaine| site[Site vitrine<br>Astro]
    caddy -->|app.domaine| web[Application<br>React]
    caddy --> api[API<br>Django]
    api --> pg[(PostgreSQL<br>isolation par organisation)]
    api --> file[(Valkey)]
    file --> taches[Tâches de fond<br>Celery]
    taches --> pg
  end
  taches -->|webhooks signés| externes([Serveurs de vos clients])
  taches -->|copie chiffrée| stockage[(Stockage externe)]
```

Seul Caddy est ouvert sur Internet.

## Développer sur votre machine

Il faut [Docker](https://docs.docker.com/get-docker), [Node.js](https://nodejs.org) 22.19 ou plus et
[pnpm](https://pnpm.io/installation) 10.

```bash
pnpm install
pnpm saas up
```

L'application s'ouvre sur http://localhost:3000, l'administration sur http://admin.localhost:5001 et les e-mails
envoyés s'affichent sur http://localhost:1080.

Le site vitrine se lance à part, sur http://localhost:4321 : `pnpm nx run website:start` (Node.js 22.23.4 ou plus).

Tests : `pnpm nx run backend:test`, `pnpm nx run webapp:test` et `pnpm nx run website:test`.

## Mettre en ligne sur un VPS

```bash
./scripts/vps/init.sh mondomaine.com moi@mondomaine.com
nano .env.prod              # remplissez les lignes EMAIL_*
./scripts/vps/deploy.sh
```

Le site s'ouvre sur `mondomaine.com` et l'application sur `app.mondomaine.com` : créez les deux enregistrements DNS, et
`www`. Le [guide VPS](packages/internal/docs/docs/deployment/vps.mdx) couvre aussi les sauvegardes et la restauration.

### Ouvrir la console opérateur

Créez votre compte dans l'application et activez la double authentification, puis sur le serveur :

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend uv run python manage.py operator add moi@mondomaine.com
```

Reconnectez-vous avec votre code : la console est dans le menu. Personne ne peut devenir opérateur depuis l'application.

### Avant d'accueillir de vrais clients

- [ ] Testez une restauration avec `./scripts/vps/restore.sh`, et activez la copie hors site.
- [ ] Activez la double authentification sur chaque compte administrateur.
- [ ] Remplissez `packages/website/src/site.config.ts` : les pages légales signalent « à compléter » ce qui manque. Faites
      relire leur texte par un juriste.
- [ ] Fixez vos prix dans `packages/backend/apps/finances/plans.json` (29 € par mois est un exemple), décrivez vos offres
      dans `useSubscriptionPlanDetails.hook.ts` et `packages/website/src/content`, puis essayez un paiement avec les clés
      de test Stripe.
- [ ] Faites réaliser un audit de sécurité externe.

## Où trouver quoi

| Dossier                                   | Contenu                                                      |
| ----------------------------------------- | ------------------------------------------------------------ |
| `packages/backend`                        | API Django : GraphQL pour l'interface, REST pour vos clients |
| `packages/webapp`, `packages/webapp-libs` | Application React                                            |
| `packages/website`                        | Site vitrine : textes dans `src/content`                     |
| `packages/backend/apps/console`           | Console opérateur, côté serveur                              |
| `packages/infra`, `packages/workers`      | Déploiement AWS                                              |
| `packages/internal/docs/docs`             | Documentation, en anglais                                    |
| `scripts/vps`, `scripts/brand`            | Mise en ligne, changement d'identité                         |

## Refaire les captures

`seed_demo` crée une organisation fictive. La commande est refusée en production.

```bash
pnpm saas backend shell
./manage.py seed_demo --password "un-mot-de-passe"
exit

uvx playwright@1.63.0 install chromium
DEMO_PASSWORD="un-mot-de-passe" uv run scripts/screenshots/capture.py --website-url http://localhost:4321
```

## Règle à respecter pour vos données

Tout modèle lié à une organisation a besoin de l'isolation PostgreSQL. Ajoutez à sa migration :

```python
from common.rls import EnableTenantIsolation

operations = [..., EnableTenantIsolation("monapp_facture")]
```

Si vous l'oubliez, le test `test_every_tenant_table_is_isolated` échoue.

## Sécurité

Signalez une faille par un [avis privé](https://github.com/optimiumnexusllc/optimium-saas/security/advisories/new).
