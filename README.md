# Chaos Engine

**Submit your idea. Watch it break.** A pixel-art stress test for startup ideas, career moves, arguments and plans. AI opponents attack what you wrote, and you find out which parts hold up.

![The Arena: six attack cards criticising a dinner-kit business idea from different angles](docs/arena.png)

## Two ways to be proved wrong

**The Arena.** Six opponents attack at once, each from a different angle: the Inversion, Dead Assumption, Historical Lens, the Alien, Broke User and the Skeptic. Choose which to fight. Your integrity score moves with every answer, and a battle report sums up what survived.

**The Interrogation Room.** Five characters question you one after another: the Cynic, the Devil's Advocate, the Forensic Accountant, the First Principles Thinker and the User from Hell. It ends with a debrief on what cracked.

| Defending an idea | The Interrogation Room |
|---|---|
| ![The defence panel with an integrity bar at 83 and four suggested replies](docs/defend.png) | ![The Cynic asks why anyone would pay for the idea, with suggested replies below](docs/interrogation.png) |

## Run it

```bash
git clone https://github.com/mzthzw/chaos-engine.git
cd chaos-engine
npm install
npm run dev        # http://localhost:3000
```

Open **API key** on the home page and paste a key from Anthropic, OpenAI, Google Gemini or Moonshot (Kimi). You pay your provider for what you use.

To set a key on the server instead, copy `.env.example` to `.env.local`. If you set several, the order is Anthropic, OpenAI, Gemini, then Kimi; `LLM_PROVIDER` overrides it.

## Your ideas and your key

- There is no database, account or analytics. Your session stays in the browser tab.
- A key you paste is kept in your browser's local storage. It goes through the app's own server to the provider you chose, and is not saved or logged there.
- Your idea is sent to that provider so it can answer.

## Built with

Next.js 16, React 19, TypeScript and Tailwind CSS 4. The opponents live in `lib/mutations.ts` and `lib/personas.ts`, so adding your own is mostly writing a prompt.

## Licence

MIT
