# Rules

## Git

- **Commit message.** `type(scope): description`, as Conventional Commits: lowercase, imperative, no trailing period. The type is the dominant intent of the diff (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`). Add a scope only when one fits (`feat(scene): ...`). Add a body only when it adds clarity.
- **PR title.** Plain English, imperative, the outcome, under 72 characters. No `feat:` prefix and no ticket ID (`Fix session token expiry on login`).
- **PR body.** Read `.github/PULL_REQUEST_TEMPLATE.md` and replace each comment with content. Write from `git diff origin/main...HEAD`, not from the commit list.
- **PR flow.** Show the title and body and wait for approval. Then run `git push -u origin HEAD` and `gh pr create` with `--title` and `--body`.

## Tools

- **Svelte MCP.** For Svelte work, use the `mcp__svelte__*` tools (`list-sections`, `get-documentation`, `svelte-autofixer`). Ignore the failed `plugin:svelte:svelte` server. `npx` fails in this repo because of `devEngines`, so the CLI form is `pnpm dlx @sveltejs/mcp`.
- **Image generation.** Use Codex (the `codex` CLI) for every image generation task. Do not draw or generate images another way. Each image goes through `tools/assets/` before it enters `static/assets/`.
