# CHAOS ENGINE

> **Submit your idea. Watch it break.**
>
> An open-source stress-tester for ideas, decisions, arguments, and plans. Six mutations attack. You defend. The act of defending — or failing to — reveals what is solid and what is wishful thinking.

Built on Next.js + Tailwind + your choice of LLM (Anthropic Claude or Moonshot Kimi). Two modes, no database, BYOK.

---

## Two modes

**THE ARENA** — six mutations are generated in parallel and laid out as cards. Each is a different angle of attack: THE INVERSION, DEAD ASSUMPTION, HISTORICAL LENS, THE ALIEN, BROKE USER, THE SKEPTIC. Pick which to defend. End with a Battle Report.

**INTERROGATION ROOM** — five personas press you in sequence, one at a time, can't skip*: THE CYNIC, THE DEVIL'S ADVOCATE, THE FORENSIC ACCOUNTANT, THE FIRST PRINCIPLES THINKER, THE USER FROM HELL. Ends with a Debrief.

(*you can manually advance with `[ SKIP TO NEXT ]` if you must.)

---

## Run it locally

```bash
git clone <this repo>
cd chaos-engine
npm install
cp .env.example .env.local
# add your ANTHROPIC_API_KEY, or leave it blank and paste your key in the UI
npm run dev
```

Open <http://localhost:3000>.

---

## Deploy on Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FYOUR-FORK%2Fchaos-engine&env=ANTHROPIC_API_KEY&envDescription=Anthropic%20API%20key%20%E2%80%94%20optional%20if%20your%20deploy%20will%20accept%20user-supplied%20keys%20instead.)

(Update the URL above to your fork before publishing.)

You can deploy without setting `ANTHROPIC_API_KEY` on the server — the landing page accepts a user-supplied key stored only in the browser's `localStorage`.

---

## BYOK (Bring Your Own Key) — Anthropic or Kimi

Two providers are supported. Pick one per request:

- **Anthropic** — default. Model: `claude-sonnet-4-6`. Env var: `ANTHROPIC_API_KEY`.
- **Moonshot / Kimi** — OpenAI-compatible (`https://api.moonshot.ai/v1`). Model: `kimi-k2-0905-preview`. Env var: `MOONSHOT_API_KEY` (or `KIMI_API_KEY`).

Two-tier resolution:

1. **Server-side env var** — used if set. If both are set, set `LLM_PROVIDER=anthropic|kimi` to pick.
2. **Client UI input** — if no server key is set, the landing page exposes a provider toggle + key field. Both are stored in browser `localStorage` and sent as `x-chaos-key` + `x-llm-provider` headers. Keys are never logged, never persisted server-side, never sent anywhere except `api.anthropic.com` or `api.moonshot.ai`.

The server-side resolver in `lib/llm.ts` checks the headers first, then falls back to env vars.

---

## Stack

- **Next.js (App Router)** with TypeScript
- **Tailwind CSS v4**
- **Anthropic SDK** + **OpenAI SDK** (for Moonshot/Kimi via OpenAI-compatible API), streaming on chat and report endpoints
- **No DB.** All session state lives in React + `sessionStorage`. Each new idea is a clean slate.
- **No tracking.** No analytics, no third-party calls except `api.anthropic.com`.

### Project layout

```
app/
  page.tsx                — landing
  arena/page.tsx          — Arena mode
  interrogation/page.tsx  — Interrogation Room
  api/
    generate/route.ts     — POST: generate the 6 Arena mutations
    chat/route.ts         — POST: streaming chat (Arena defense + Interrogation)
    report/route.ts       — POST: streaming Battle Report / Debrief

components/
  landing/InputForm.tsx
  arena/ArenaView.tsx
  arena/MutationCard.tsx
  arena/DefensePanel.tsx
  arena/BattleReport.tsx
  interrogation/InterrogationView.tsx

lib/
  llm.ts                  — provider abstraction (Anthropic + Kimi) + key resolver
  apiKey.ts               — client-side key + provider storage
  colorMap.ts             — mutation type → CSS class
  mutations.ts            — 6 mutation definitions + system prompts
  personas.ts             — 5 interrogation personas + system prompts
  prompts.ts              — generation, report system prompts
  sessionStore.ts         — sessionStorage wrapper
  stream.ts               — fetch-and-stream helper
  types.ts
```

---

## Design

Pixelated UI, warm brown rustic palette. Press Start 2P for headlines + VT323 for body. The aesthetic is closer to a medieval tavern notice board than a SaaS dashboard — that's intentional. The engine should feel like a place you go to be tested, not a tool that flatters you.

---

## License

MIT. Do whatever. If you ship something interesting with it, I'd love to see it.
