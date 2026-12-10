# Project Security Policy


## Environment Protection

- Never read .env.local or other secret files.
- Never print API keys or credentials.
- Never expose secrets in chat responses.
- Never copy secrets into source code.
- Never send credentials to external services.
- Never modify environment files.
- Use process.env.VARIABLE_NAME in server-side code.
- Ask the developer if a configuration value is required.

## Database Protection

- Never use production credentials.
- Use development databases for testing.
- Never expose database passwords.
- Never run destructive database operations without approval.

## Development Rules

- Follow existing project architecture.
- Use TypeScript.
- Do not weaken security restrictions.
- Ask before requesting additional permissions.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
