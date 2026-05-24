<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Conventions to preserve

- **BYOK header is `x-chaos-key`** — never `x-api-key` (collides with Anthropic SDK's own outbound header). Server-side normalization in `lib/llm.ts:resolveLLM`.
- **Stream errors use a `\u0000` (NUL) sentinel** — anything after the NUL byte is error metadata, never rendered. Implemented in `lib/stream.ts:STREAM_ERROR_SENTINEL` and emitted by `app/api/chat/route.ts` + `app/api/report/route.ts`. Don't introduce error text into the streamed body any other way.
- **All animations gated by `prefers-reduced-motion`** — keyframes go above the media query at the bottom of `app/globals.css`; the gate at the bottom must include any new animation class.
- **OpenAI-compat providers share one path** — `lib/llm.ts:openAICompatBaseURL` selects the baseURL per provider. Adding an OpenAI-compatible provider = three edits (Provider union, DEFAULT_MODEL, openAICompatBaseURL).
- **No tests.** Explicit user preference — don't propose adding them.

## Knowledge base

This project is filed under the WIKILLM vault's `public` slug (umbrella for `~/Desktop/public/`). Its wiki page lives at `~/Desktop/WIKILLM/wiki/projects/public.md`. Session handoffs mirror to `~/Desktop/WIKILLM/raw/exports/<date>-public-chaos-engine-<topic>.md` via the `/chat-handoff` skill. **Never write directly into `~/Desktop/WIKILLM/wiki/`** — only `raw/exports/` is fair game from a project session.
