# AGENTS.md

## Scope
- Applies to everything under `apps/web/`.
- Inherits `/AGENTS.md`.
- This file is the source of truth for conflicting rules within `apps/web/`.

## Web App Defaults
- Treat this as a Next.js app with React + TypeScript conventions.
- Keep route-level concerns inside `src/app` boundaries.
- Avoid introducing duplicate domain logic that already exists in shared
  workspace packages.

## Web Validation
- Type check web app changes: `pnpm --filter web check`
- Run unit tests when relevant: `pnpm --filter web test:unit`
- Run e2e tests for user flow changes: `pnpm --filter web test`
- Run repository formatting/linting before handoff: `pnpm format`, `pnpm lint`

## Project Structure
- Keep page-specific code colocated with said page.
- Use the `lib` folder for app-wide code, reusable code.

## Type Usage
- Do not re-import types already defined globally in the `apps/web/src/types/global.d.ts` file.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
