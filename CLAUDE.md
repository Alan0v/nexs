# Nexş: notes for Claude

Handmade crochet clothing: storefront, shop and a custom-order stitch studio.
Stack: pnpm monorepo, Next 16 (App Router, next-intl), TypeScript, Firebase, Playwright, Vitest.
Commands, layout and env setup are in [README.md](README.md). Read it instead of exploring.

## First session on a new machine (onboarding)

If `graphify-out/` does not exist in the repo root, this machine is not set up yet. Do these steps in order, then tell the user "You're all set" with a one-line summary of each step.

1. **Dependencies:** `corepack enable pnpm` if pnpm is missing, then `pnpm install`. If `apps/web/.env.local` is missing, copy it from `apps/web/.env.example`. Never commit it, and never ask for or write real keys.
2. **Ponytail plugin:** `.claude/settings.json` registers the marketplace and enables `ponytail@ponytail`. If it is not installed yet, ask the user to accept the plugin prompt, or to run `/plugin install ponytail@ponytail`. The level is set to `full` through `PONYTAIL_DEFAULT_MODE` in the same file. Confirm with `/ponytail`.
3. **Graphify skill:** `pip install graphifyy` (or `uv tool install graphifyy`), then `graphify install --platform claude`. Restart the session if `/graphify` is not listed yet.
4. **Build the graph:** run `/graphify .`. The output goes to `graphify-out/`, which is gitignored and stays local.
5. **Handoff file:** create `.claude/handoff.md` from the template below.

What the tools are for:
- **ponytail:** keeps changes minimal (smallest diff that solves the task, reuse before writing, no unrequested abstractions). It is always on through its hooks. `/ponytail-review` reviews a change.
- **graphify:** a knowledge graph of the codebase. Read `graphify-out/GRAPH_REPORT.md` before broad searches, and use `/graphify query` or `graphify explain "X"` for "where/how does X work". Refresh it with `/graphify . --update` after big changes.

## Handoff (every time you change code)

After each piece of code work, before you finish your reply, update `.claude/handoff.md`. It is local only and gitignored. It exists so a fresh session can pick up after hours away without rereading everything. Rewrite it; don't append history.

```markdown
# Handoff (updated <date time>)
Branch: <branch> · Last commit: <short sha> <subject> · Uncommitted: <yes/no, which files>
## Goal
<what the user is trying to achieve, one or two lines>
## Done
- <change> (`path/to/file.ts`)
## Not done / next step
- <the very next step, concrete>
## Watch out
- <failing tests, decisions taken, open questions>
```

At the start of a new session, if `.claude/handoff.md` exists, read it first and summarize it in two lines before doing anything else.

## Working rules

- Work on a feature branch and merge to `main` through a PR. Don't push to `main` directly.
- Run only the tests that the change touches (`pnpm --filter <pkg> test <file>`, or a single Playwright spec). Run the full suite only when asked.
- `core`, `stitch` and `config` never import React or Next.
- Secrets live only in `.env.local` (gitignored). Never commit keys, and never paste them into chat.
- Each developer uses their own Bedrock/AWS credentials. The AI designer is off unless `NEXS_AI_PATTERNS` is set. Use `fake` for local tests.
- `PLAN.md` and `docs/design/` are local-only to one machine and are not in the repo. Don't assume they exist.
