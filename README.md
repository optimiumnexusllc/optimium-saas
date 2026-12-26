<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/images/logo-dark.png">
    <img src=".github/images/logo-light.png" alt="Optimium SaaS" width="360">
  </picture>
</p>

La souche à partir de laquelle Optimium Nexus LLC construit ses SaaS : comptes, organisations, facturation, API et
déploiement sont déjà en place. Il reste à écrire ce qui fait votre produit.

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

Gardez `LICENSE` et `NOTICE.md` : la licence MIT du code d'origine l'exige.

## Ce qui est inclus

| Domaine      | Contenu                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Comptes      | E-mail, Google, Facebook, double authentification, passkeys                                                               |
| Entreprise   | SSO SAML et OIDC avec domaines vérifiés, annuaire SCIM, rôles personnalisables, journal d'activité                        |
| Isolation    | Organisations séparées par le code **et** par PostgreSQL (Row-Level Security)                                             |
| Développeurs | Clés d'API, API REST publique, webhooks signés et relancés                                                                |
| Facturation  | Abonnements et paiements Stripe                                                                                           |
| Interface    | React, thème clair et sombre, en français et en anglais ; polonais, allemand, espagnol, chinois, hindi et arabe en partie |
| Exploitation | Déploiement VPS, sauvegardes, copie chiffrée hors site ; AWS et Render aussi possibles                                    |

## Développer sur votre machine

Il faut [Docker](https://docs.docker.com/get-docker), [Node.js](https://nodejs.org) 22.19 ou plus et
[pnpm](https://pnpm.io/installation) 10.

```bash
pnpm install
pnpm saas up
```

L'application s'ouvre sur http://localhost:3000, l'administration sur http://admin.localhost:5001 et les e-mails
envoyés s'affichent sur http://localhost:1080.

Tests : `pnpm nx run backend:test` et `pnpm nx run webapp:test`.

## Mettre en ligne sur un VPS

```bash
./scripts/vps/init.sh mondomaine.com moi@mondomaine.com
nano .env.prod              # remplissez les lignes EMAIL_*
./scripts/vps/deploy.sh
```

Le [guide VPS](packages/internal/docs/docs/deployment/vps.mdx) couvre le DNS, les sauvegardes et la restauration.

## Où trouver quoi

| Dossier                                   | Contenu                                                      |
| ----------------------------------------- | ------------------------------------------------------------ |
| `packages/backend`                        | API Django : GraphQL pour l'interface, REST pour vos clients |
| `packages/webapp`, `packages/webapp-libs` | Interface React                                              |
| `packages/infra`, `packages/workers`      | Déploiement AWS                                              |
| `packages/internal/docs/docs`             | Documentation, en anglais                                    |
| `scripts/vps`, `scripts/brand`            | Mise en ligne, changement d'identité                         |

## Règle à respecter pour vos données

Tout modèle lié à une organisation a besoin de l'isolation PostgreSQL. Ajoutez à sa migration :

```python
from common.rls import EnableTenantIsolation

operations = [..., EnableTenantIsolation("monapp_facture")]
```

Si vous l'oubliez, le test `test_every_tenant_table_is_isolated` échoue.

## Sécurité

Signalez une faille par un [avis privé](https://github.com/optimiumnexusllc/optimium-saas/security/advisories/new).
