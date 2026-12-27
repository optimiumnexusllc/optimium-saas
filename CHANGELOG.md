# Changelog

## 1.2.0

### Security

Update every installation: the first item lets a stolen password open an account protected by two-factor authentication.

- The temporary token given after the password, before the code, worked as a full session. It now only serves to check
  the code.
- Any website open in the same browser could send requests to the GraphQL API with the session of the user. The API now
  refuses the origins that are not its own.
- The GraphQL field `node` read almost any object of any organization with its id. It is removed.
- With the id of a backup, a member of another organization could download, restore or delete it.
- A session opened without the second factor could replace the code generator or add a passkey, and so make itself a
  second factor. It must now sign in again with the current one.
- A passkey that checks neither fingerprint nor PIN no longer replaces the code of an account that has one.
- Another website could open the live notifications (WebSocket) or use the assistant with the session of the user.
- A disabled account could still obtain tokens, that would have worked once it was enabled again.
- A right removed from a role stayed active for up to 5 minutes on some screens.
- A GraphQL list could lose the permission check of its class when the schemas are assembled. No published field was
  exposed. A test now fails when a field has no permission check.

### Added

- Public website in French and English (`packages/website`): home, features, security, pricing, contact and legal pages.
  Its prices come from the file that creates the plans in Stripe, its colour from `brand.json`.
- Operator console: organizations, users, suspension with a reason, messages of the contact form, state of the services
  and action log. Reserved to the accounts added with `manage.py operator add`, in a session with a second factor.
- Suspension of an organization: members, API keys, webhooks, SSO and SCIM stop, the data stays.

### Changed

- On a VPS the website takes the domain, and the app moves to `app.` followed by the domain. Read "From version 1.1 or
  older" in the VPS guide before you update.
- API keys, webhooks, single sign-on settings and the activity log need a paid plan once Stripe is connected, as the
  plans announced. What already exists keeps working. See `PAID_PERMISSIONS` in `apps/finances/constants.py`.
- `deleteBackup`, `restoreBackup` and `downloadBackupDecrypted` take a `tenantId`.
- Changing an amount in `plans.json` creates the new price in Stripe. It was ignored.
- The legal pages no longer need Contentful when the website is deployed.
- The administration page of the app, which only explained the roles, is replaced by the console.

### Fixed

- Downloading, restoring and deleting a backup from the app were always refused.
- Prices were shown in dollars whatever their currency, and the yearly plan as monthly in the other languages.

## 1.1.0

### Fixed

- Creating a custom role emptied the whole Roles page.
- More than 100 texts, including the whole Backups screen, could not be translated: the extraction ignored them.
- The activity log showed internal names such as `tenant_membership`.
- The Google and Facebook buttons appeared on a VPS without their keys, and led to an error.
- The plans were described with placeholder text.
- The development server accepted requests for a personal tunnel address left by the original project.

### Changed

- The dashboard is made for the users of your product: first steps, activity and team. It showed developer commands and
  the default administrator password.
- Charts, badges and confetti follow the colour of your brand.
- French translation of every text of the interface. The names of the permissions stay in English.
- Dependencies updated, including the SAML signature library.

### Added

- `seed_demo` creates a fictional organization, and `scripts/screenshots/capture.py` takes the screenshots of the README.

## 1.0.0

First version of Optimium SaaS. See `NOTICE.md` for its origin.

### Security

- The WebSocket served every query and mutation without any permission check, and the whole API schema to anonymous
  visitors. It now only accepts subscriptions.
- A permission check answered "allowed" when the user was not a member of the requested organization. It now refuses.
- The administrator of an organization could open the account of any user, in any organization, by declaring an
  identity provider that claims their e-mail address. An organization must now prove with a DNS record that it owns a
  domain before its SSO or directory is trusted for it.
- Somebody could create an account with the address of another person and keep its password after the real owner had
  signed in with Google or SSO. These credentials are now removed.
- PostgreSQL hides the data of other organizations from the GraphQL API (`common/rls.py`), and a test fails when a new
  table is not isolated.
- The vulnerable Python packages of the backend were updated.
- The command-line tool no longer sends usage statistics to a third party.

### Fixed

- Renaming and deleting an organization always failed.
- A visitor who was not signed in got an internal error instead of "permission denied" on organization data.
- The VPS deployment could not work: wrong port, missing CORS settings, no e-mail templates in the image, and a task
  queue emptied at every restart.

### Added

- API keys, public REST API and signed webhooks for the developers of each organization.
- VPS deployment on one domain, with daily backups and an optional encrypted off-site copy.
- `scripts/brand/apply.py`: turns this repository into a new product (name, logos, icons, colour).
- Continuous integration that also builds and starts the production images, looks for leaked secrets and checks the
  dependencies.
