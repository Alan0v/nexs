# Nexş

Handmade crochet clothing: showcase + shop + custom-order stitch studio.
Architecture and roadmap: [PLAN.md](./PLAN.md).

## Prerequisites

- Node 24 (see `.nvmrc`)
- pnpm 12 (`corepack enable pnpm`, or `npm i -g pnpm`)
- Java 21+ for the Firebase emulators (`java -version`). It is only needed for `pnpm emulators`
  and `pnpm test:firebase`; the web app, other tests and builds do not need it.

## Quickstart

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local   # placeholders are fine for local dev
pnpm dev                                        # http://localhost:3000 -> redirects to /en
```

## Commands

| Command          | What it does                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`       | Next.js dev server                                                                                            |
| `pnpm build`     | Production build of `apps/web`                                                                                |
| `pnpm lint`      | ESLint across the workspace                                                                                   |
| `pnpm typecheck` | `tsc --noEmit` across the workspace                                                                           |
| `pnpm test`      | Vitest unit tests in `packages/*`                                                                             |
| `pnpm test:firebase` | The `@nexs/firebase` adapter tests against the Firestore and Storage emulators (needs Java)               |
| `pnpm e2e`       | Playwright (builds and starts the app; first run: `pnpm --filter @nexs/web exec playwright install chromium`) |
| `pnpm emulators` | Firebase Emulator Suite (auth 9099, firestore 8080, storage 9199, UI 4000)                                    |
| `pnpm format`    | Prettier                                                                                                      |

The emulators use the placeholder project `nexs-dev` (`.firebaserc`). No Firebase login is needed locally.
To point the app at them, keep the emulator variables from `apps/web/.env.example` in `.env.local`
and set `NEXS_DATA=firestore`; without it, orders, requests and photos stay in memory.

## Layout

```
apps/web/            Next.js App Router storefront (UI + thin route handlers)
  app/[locale]/      pages (locale routing via next-intl, localePrefix always)
  app/api/v1/        versioned REST API
  components/        ui/ (primitives), brand/ (stitch grid, diorama), features/
  messages/          en, tr, ar, ckb, kmr (non-English files carry "_meta.reviewed": false)
  i18n/              next-intl routing, navigation helpers, request config
  lib/firebase/      client.ts (browser; unused until customer sign-in)
  proxy.ts           locale negotiation / redirect (Next 16 name for middleware)
  app/fonts.ts       the only place font families are chosen
  app/globals.css    design tokens (one marked color block)
packages/
  config/            @nexs/config: locales, currencies, regions, payment methods, flags, brand (zod-validated)
  core/              @nexs/core: domain / ports / services / adapters (framework-free)
  stitch/            @nexs/stitch: stitch engine (framework-free)
  firebase/          @nexs/firebase: Firestore and Cloud Storage adapters for the core ports (server only)
firebase.json, .firebaserc, firestore.rules, storage.rules, firestore.indexes.json
```

`core`, `stitch` and `config` never import React or Next. The web app consumes them as TypeScript
source through `transpilePackages`, so there is no package build step.

Firestore and Storage rules deny all client access: the server uses the Admin SDK.
