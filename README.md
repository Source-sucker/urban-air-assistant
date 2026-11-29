# AirMitra — Urban Air Quality Assistant

A GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution: **low-emission daily routines, indoor air-quality hacks, and sustainable alternatives tailored to location and lifestyle, with the direct impact of every choice spelled out in numbers.**

Built for **PromptWars Virtual — Main Challenge 06** (Google for Developers × Hack2skill), using **Google Antigravity** as the development environment and the **Gemini API** for the explanation layer.

## First run: the onboarding wizard

First-time visitors land on `/onboarding` — a seven-step animated setup that tunes every module to one household:

1. **Welcome** — what AirMitra computes and why the answers matter
2. **Family** — a household/RWA name for the shareable Family Card (optional)
3. **City** — searchable picker of the 16 covered cities, served from `GET /api/meta`
4. **Home** — home type, main-room size and one-time budget (scale the indoor-air maths)
5. **Day anchors** — school runs, commutes, exercise, market, airing (the Day Planner shifts the flexible ones)
6. **Current habits** — commute/heating/waste baselines, so swap deltas are measured against what the household actually does
7. **Ready** — a summary of the profile, then straight into the app

Choices persist in `localStorage` (no account, no server). Every catalog in the wizard is fetched from the backend — a failed fetch shows an honest retry state instead of a fake list. The **Setup** button in the top bar re-runs the wizard at any time; skipping it keeps sensible defaults.

## The five modules

| Module | What it does |
| --- | --- |
| **My Air Now** | Live AQI + PM2.5 for the family's city, CPCB band, active GRAP stage, cleanest-hour forecast — with data provenance and timestamps on every reading |
| **Day Planner** | Moves flexible activities (school runs, commutes, exercise, errands) out of the dirtiest hours; quantifies the exposure (µg/m³-hours) moved out of peak |
| **Indoor Hacks** | Ranked indoor interventions — DIY box-fan filter (MERV13), ventilation timing, wet mopping — scored on rupees-per-clean-air with evidence labels |
| **Sustainable Swaps** | Commute, heating and waste-burning alternatives with weekly CO₂/PM2.5 avoided translated into scooter-km and cigarette-equivalents |
| **Impact Ledger** | The family's running ledger of adopted actions and avoided emissions — the direct impact of every choice, persisted across sessions |

## Product principles: code decides, Gemini explains

Air-quality advice fails when the model invents the facts. AirMitra inverts the trust model:

1. **A deterministic engine computes every number** the app displays: AQI bands use CPCB breakpoints; GRAP stages follow the graded response plan; safe hours, filter gains and emissions avoided come from published profiles (`src/lib/air/engine.ts`). No model touches the maths.
2. **Gemini receives only verified structured data** and personalises the explanation — it never decides and never invents a figure (`src/lib/ai.ts`).
3. **A mechanical number-lock strips invented figures.** Before any Gemini sentence reaches the screen, every number in it is matched against the verified payload; anything the payload does not contain is cut and the strip reports it. If Gemini is unreachable, a deterministic template narrates the same payload — and the UI always discloses which path produced the text.

### GenAI stack

- **Google Gemini** via `@google/generative-ai`, with a resilient model cascade:
  `gemini-flash-latest → gemini-2.5-flash → gemini-2.5-flash-lite → gemini-1.5-flash`.
- Built and iterated with **Google Antigravity** as the development environment.

## Tech stack

- **Next.js 16** (App Router) + **TypeScript 5**
- **Tailwind CSS 4** + **shadcn/ui** (New York, pruned to what the app imports) + **Lucide** icons
- **Framer Motion** for the non-static interface: dock navigation with sliding active indicator, blur/fade module transitions, scroll-reveal sections, count-up figures, spring-smoothed gauges, live-feed provenance chips
- **Recharts** for the 24-hour PM2.5 forecast chart
- **Zustand** (localStorage-persisted) for the family's shared state across modules
- Air-quality data: **Open-Meteo Air-Quality API (CAMS global forecast)**, requested per city with a real 24-hour PM2.5 series anchored on the current hour; if the feed is unreachable the UI shows an honest "feed unavailable" state with retry — never estimated numbers

## Getting started

```bash
# with bun (recommended, lockfile included)
bun install
bun run dev          # http://localhost:3000

# or with npm
npm install
npm run dev
```

Health check: `GET /api` returns service status.

### Environment variables

Copy `.env.example` to `.env.local` and fill what you have:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | For live Gemini narration | Gemini API key from Google AI Studio. Without it the app falls back to the deterministic narrator, honestly labelled in the UI |

Air-quality data needs no key (Open-Meteo is free). Keys are read server-side only and are never exposed to the browser.

## Data sources & attribution

- **Air quality:** Open-Meteo Air Quality API (CAMS). Every response carries its source and timestamp in the UI; if the feed is down, modules show an explicit unavailable state with retry instead of substitute data.
- **Bands & GRAP:** CPCB National AQI breakpoints and the CAQM Graded Response Action Plan.
- **Conversion factors:** published emission profiles for two-wheelers, buses and household fuels, used for the impact translations (scooter-km, cigarette-equivalents).

## Deployment (Vercel)

The repository is deploy-ready: framework auto-detects as Next.js, no custom configuration needed.

1. Go to https://vercel.com/new/Source-sucker/urban-air-assistant
2. Import the repository, keep the detected build settings (`next build`)
3. Add `GEMINI_API_KEY` in project settings
4. Deploy — every push to `main` redeploys automatically

## Repository notes

- `<!-- DEPLOYED_URL -->` and `<!-- VIDEO_URL -->` placeholders are filled at submission time.
- Air-quality data attribution is displayed in-app next to every reading, as required by the data providers.
- Hackathon: PromptWars Virtual bi-weekly format — build with Google Antigravity, submit repo + live preview + LinkedIn build-in-public post.

## License

MIT — see [LICENSE](LICENSE).
