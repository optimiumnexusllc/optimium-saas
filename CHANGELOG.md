# Changelog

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
