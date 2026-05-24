# Session log

Append-only record of session outcomes. The current pickup state lives in HANDOFF.md.

## 2026-05-24 — Repo public, UX audit Sev-3+2 shipped, OpenAI/Gemini added

- Earlier this session: code-review subagent pass found 7 High items (hydration in AmbientBackground, swallowed 5th interrogation message, DefensePanel auto-CONCEDE refire, stream-error inlining, `x-api-key` collision, no origin check, no input length caps) — all fixed. `x-api-key` → `x-chaos-key`. Stream errors now use `\u0000` NUL sentinel.
- Full frontend-design-audit skill run: 11 Sev-3 + 13 Sev-2 findings. All Sev-3 shipped (focus-visible, prefers-reduced-motion, dialog semantics + focus trap, `[ ? GLOSSARY ]` button, aria-live streams, sessionStorage persistence + beforeunload, retry buttons, h1s, pre→div, 4.5:1 contrast). All Sev-2 shipped too (44px touch floor, 5s persona auto-advance with pause, `[ WRITE YOUR OWN ]` promoted, autoFocus, skeleton cards, BYOK hint after 2 retry failures, glossary panel, overlay-click safety during stream).
- Published public repo at github.com/mzthzw/chaos-engine. Squashed Create Next App scaffold + all session work into single initial commit per user request.
- Removed Vercel scaffolding (svg, README section, gitignore line) — user wanted no Vercel signal.
- Provider expansion 2 → 4: added OpenAI (`gpt-4o`) and Gemini (`gemini-2.5-pro` via OpenAI-compat endpoint). One shared OpenAI-SDK path with per-provider `baseURL` via new `openAICompatBaseURL` helper. README + `.env.example` updated in lockstep.
- Code-review pass on the three commits since init found 4 items worth fixing (footer link, isProvider dupe, max_tokens vs newer OpenAI models, fallback-order docs). User picked #1; shipped as `c9f896e`.
- Sev-1 items from the UX audit deferred: `<Link>` swap, argument overflow, spacing scale, unused `nanoid`.
