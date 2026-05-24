# Handoff — 2026-05-24

**Goal**
Chaos Engine — open-source idea stress-tester. App shipped, public repo live. Current cycle: post-launch hardening (full UX audit + multi-provider BYOK expansion both landed). No active in-flight feature; the next session will likely be incremental polish or whatever the user names next.

**Stack**
- Repo: `~/Desktop/public/chaos-engine`, branch `main`
- Next.js **16.2.6** App Router — **non-standard vs training data**. Read `node_modules/next/dist/docs/` before writing route handlers / pages. The repo's `AGENTS.md` enforces this.
- React 19, Tailwind v4, TypeScript 5
- Deploy: none — public GitHub only, no Vercel / no hosting wired

**Constraints**
- BYOK only. Keys never persisted server-side, never logged. Browser → `x-chaos-key` header → SDK → upstream.
- The auth header is `x-chaos-key` (renamed from `x-api-key` to avoid collision with Anthropic SDK's own outbound header).
- Stream error pipeline uses a NUL byte (`\u0000`) sentinel: anything after the NUL is error metadata, never rendered. Both server (`app/api/chat/route.ts`, `app/api/report/route.ts`) and client (`lib/stream.ts`) participate. Do not introduce error text into the streamed body without using this channel.
- No tests, ever (explicit user preference).
- All animations gated by `prefers-reduced-motion: reduce` at the bottom of `app/globals.css`. New keyframes must be added there too.
- `.env*` gitignored except `.env.example`.
- `~/Desktop/WIKILLM/wiki/` is off-limits for direct writes from project sessions (global rule). `raw/exports/` only. This project is filed under the vault's **`public`** slug (umbrella for `~/Desktop/public/`), not its own `chaos-engine` slug.

**Access**
- `gh` CLI authenticated as `mzthzw` (HTTPS, keyring-stored token). Survives shells.

**Service state**
- Repo: https://github.com/mzthzw/chaos-engine (public, default branch `main`)
- Production: same as `main` — no deploy target
- Local dev server may still be running on `http://localhost:3000` from earlier in the session; check with `curl -sS -o /dev/null -w "%{http_code}\n" http://localhost:3000/` before assuming it's down

**Recent work** (all direct-to-main; no PRs in repo history)
- `b1e5588` Initial release: full app + Sev-3 a11y fixes from the UX audit
- `239ead4` Remove Vercel references (logo, README section, gitignore line)
- `71a738e` Add OpenAI and Gemini providers (provider expanded from 2 → 4: anthropic, openai, gemini, kimi)
- `c9f896e` Fix footer source link to point at the actual repo

**Outstanding** (from the most recent code review)
- **Verify Gemini end-to-end** with a real `AIza…` key. The OpenAI-compat endpoint at `generativelanguage.googleapis.com/v1beta/openai` historically treats `system`-role messages as hints, not directives — the `[INTEGRITY:NN]` suffix in `lib/prompts.ts:INTEGRITY_SUFFIX` may be silently dropped, breaking the integrity bar on Gemini specifically. If it is, prepend system content to the first user message for `provider === "gemini"` only.
- `isProvider` is duplicated in `lib/llm.ts:24-26` and `lib/apiKey.ts:11-13`. Drift risk if a 5th provider is added. Move to a shared export from `lib/llm.ts`.
- `max_tokens` (used in `lib/llm.ts:108,147` for the OpenAI-compat path) will fail on newer OpenAI reasoning models (`o1`, `o3`, `gpt-5` line) — they require `max_completion_tokens`. Add a TODO if anyone bumps `DEFAULT_MODEL.openai` past `gpt-4o`.
- README implies a deterministic provider fallback when multiple env vars are set; current behaviour is "anthropic wins unless `LLM_PROVIDER` overrides". Document more prominently or change to "first set var wins."
- Sev-1 cosmetic items from the UX audit are unaddressed: `<a href="/">` instead of `<Link>` everywhere, MutationCard argument area has no overflow bound, spacing scale (`gap-2`/`gap-3`/`gap-4`/`gap-6`) is inconsistent, `nanoid` is in deps but unused.
- Medium items from the earlier code review: `parseIntegrity` duplicated 3x (in `DefensePanel`, `InterrogationView`, `app/api/choices/route.ts`); `streamText` accepts a `signal` but no caller passes one (closing the panel mid-stream keeps the BYOK request alive); `StoredSession.mutations` field is declared but never written (live arena state is in the newer `loadArenaState` path).

**Gotchas**
- `DefensePanel.tsx` auto-CONCEDE effect uses a `concededRef` guard and intentionally omits `onSave`/`onClose` from its dep array. Don't "fix" the eslint warning — the rule rewrite breaks it.
- The textarea on the landing page now `autoFocus`es. If you add a route that lands somewhere else first, drop the autoFocus or it'll yank focus inappropriately.
- The OpenAI SDK is used for *three* providers (openai / gemini / kimi) via `openAICompatBaseURL` in `lib/llm.ts:29-34`. The Anthropic SDK is its own code path. Add a 5th OpenAI-compat provider by adding to `Provider` union + `DEFAULT_MODEL` + `openAICompatBaseURL` — no other changes needed.
- The repo's `AGENTS.md` is currently minimal (just the Next 16 warning). Worth seeding more durable conventions there in a separate edit — see `## Knowledge base` proposal below if the user accepts it.

**Start here**
Ask the user what's next. If they want to keep hardening, test Gemini end-to-end first (the integrity-bar suffix concern above is the biggest unknown). One-line check: paste a Gemini key, run an arena round, watch the integrity number change vs sticking at 100.
