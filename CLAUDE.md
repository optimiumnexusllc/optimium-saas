### Dev flow bindings

Concrete values for this repo, in one place so every contributor — human or
agent — reads the same ones. Rows are matched by label, so update a row's
value when the thing it names changes, rather than its label.

A row reading `unknown` is an open question, not a thing this repo does
without. A fork of this repo owns none of these values by inheritance: fill
them in with your own, starting with `Board`.

| Binding            | Value                                                                                                                                                                                                                                                                                                                                              |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default branch     | `main`                                                                                                                                                                                                                                                                                                                                             |
| Branching model    | GitHub flow — feature branches off `main`, pull requests based on `main`                                                                                                                                                                                                                                                                           |
| Code host          | GitHub                                                                                                                                                                                                                                                                                                                                             |
| CI provider        | GitHub Actions                                                                                                                                                                                                                                                                                                                                     |
| Issue tracker      | GitHub Issues                                                                                                                                                                                                                                                                                                                                      |
| Stack              | Nx monorepo, pnpm (version pinned in `packageManager`), Node 22 and 24 in CI; React (`packages/webapp`, `packages/webapp-libs`); Django on Python `>=3.11`, uv-managed (`packages/backend`); Astro website with its own lockfile (`packages/website`); Celery (`packages/workers`); AWS CDK (`packages/infra`); MCP server (`packages/mcp-server`) |
| Verification       | Per project via Nx: `pnpm nx run <project>:lint`, `:test`, `:build`, `:type-check` — e.g. `pnpm nx run webapp:lint`, `pnpm nx run backend:test`. Install with `pnpm install --include-workspace-root --frozen-lockfile --filter=<project>...`                                                                                                      |
| Automated reviewer | `unknown`                                                                                                                                                                                                                                                                                                                                          |
| Commit convention  | Conventional Commits                                                                                                                                                                                                                                                                                                                               |
| Specs and plans    | `unknown`                                                                                                                                                                                                                                                                                                                                          |
| Board              | `unknown`                                                                                                                                                                                                                                                                                                                                          |
| Task orchestrator  | none                                                                                                                                                                                                                                                                                                                                               |
| Tracker statuses   | `unknown`                                                                                                                                                                                                                                                                                                                                          |

### Every push keeps the repository presentable

The owner asked for this on every push to `main`, whatever the change:

1. Update `README.md` (French), `CHANGELOG.md` and the documentation in `packages/internal/docs/docs`.
2. Take the screenshots again when a page has changed: `scripts/screenshots/capture.py`, see "Refaire les captures" in the
   README. The website shows the same files, in French and in `en/`.
3. Translate new texts of the app: `pnpm extract-intl:master` in `packages/webapp`, then complete `fr.json` and
   `translations_export.json`. The texts of the website are in `packages/website/src/content`, in both languages.
4. Look for leaked secrets, and check that CI, Production stack and Security are green after the push.

After editing any `project.json` or `nx.json`, run `pnpm nx reset` before verifying, or run the verification with `NX_DAEMON=false`. The Nx daemon caches the project graph, and a stale graph runs the old target's commands.
