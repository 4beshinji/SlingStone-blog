# CLAUDE.md

## Project

SlingStoneLOG is a Japanese static blog built with Astro 7 and deployed as Cloudflare Workers static assets at <https://4beshinji.com/>.

## Commands

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm lint
pnpm format:check
pnpm astro check
pnpm test
pnpm build
pnpm test:dist
pnpm test:e2e
pnpm test:lighthouse
pnpm audit --prod --audit-level high
pnpm deploy
```

Run `pnpm build` before generated-output, E2E, or Lighthouse tests.

## Architecture

- `src/config.ts`: canonical site identity and feature flags.
- `src/content.config.ts`: Content Layer collection and frontmatter schema.
- `src/data/blog/`: Markdown sources; `_`-prefixed entries are ignored.
- `src/utils/postFilter.ts`: the single publication predicate. Drafts and future posts are excluded in every environment and route.
- `src/layouts/Layout.astro`: canonical/OG metadata and safe WebSite/BlogPosting JSON-LD.
- `src/utils/loadGoogleFont.ts`: despite the legacy filename, loads only locked local OFL font files and makes no network requests.
- `src/pages/search.astro`: Pagefind UI; its index is generated under `dist/pagefind/`.
- `tests/`: unit, generated-site, Playwright/axe, and local static-server support.

Publication dates use exact instants; archive display/grouping uses `Asia/Tokyo`. Cloudflare Workers Builds rebuilds and deploys on every push to `main`, independently of GitHub Actions CI; nothing rebuilds on a schedule, so a future-dated post needs a push or manual rebuild after its publication time. See `docs/PUBLISHING.md` and `docs/ASSET_POLICY.md`.

Do not change existing article URLs. Keep build-time code offline-capable and use pnpm only.
