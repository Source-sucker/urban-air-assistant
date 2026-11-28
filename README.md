# AirMitra - Urban Air Quality Assistant

A GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution: **low-emission daily routines, indoor air-quality hacks, and sustainable alternatives tailored to location and lifestyle, with the direct impact of every choice spelled out in numbers.**

Built for **PromptWars Virtual - Main Challenge 06** (Google for Developers x Hack2skill), using **Google Antigravity** and the **Gemini API**.

## Product principles

Air-quality advice fails when the model invents the facts. AirMitra inverts the trust model:

1. **A deterministic engine computes every number** the app displays: CPCB AQI bands and breakpoints, the active GRAP stage, the safest hour-by-hour activity windows, the estimated PM2.5 reduction of each indoor intervention, and the CO2/PM2.5 avoided by each sustainable swap.
2. **Gemini receives only verified structured data** and personalises the explanation - it never decides and never invents a figure.
3. **A number lock** mechanically rejects any model output containing figures that are not in the verified payload.

All statutory facts (CPCB AQI bands and breakpoints, GRAP stages, WHO 2021 guidelines, NIOSH filter evidence, indicative emission factors) are kept in verified tables with sources.

## Planned modules

| Module | What it does |
| --- | --- |
| My Air Now | Live AQI for your location, active GRAP stage, data provenance and timestamps |
| Day Planner | Hour-by-hour windows for school runs, commutes, exercise and errands |
| Indoor Air Hacks | Ranked indoor actions led by the DIY box-fan filter (MERV13), with estimated reduction and cost |
| Sustainable Swaps | Commute, heating and waste-burning alternatives with quantified CO2/PM2.5 avoided |
| Impact Ledger & Family Card | Weekly exposure summary, exportable as a shareable community checklist |

## Tech stack

- **Next.js 16** (App Router) + **TypeScript 5**
- **Tailwind CSS 4** + **shadcn/ui** (New York) + **Lucide** icons
- **Gemini API** (cascade: gemini-flash-latest -> 2.5-flash -> 2.5-flash-lite -> 1.5-flash) for the explanation layer
- Air-quality data: **Google Air Quality API** primary, **WAQI (aqicn.org)** fallback, bundled winter snapshot for offline demo resilience
- **Vitest** for the engine, route-handler and adversarial number-lock tests (Phase P1+)

## Getting started

```bash
# with bun (recommended, lockfile included)
bun install
bun run dev          # http://localhost:3000

# or with npm
npm install
npm run dev
```

Health check: `GET /api` returns service status and build phase.

### Environment variables

Copy `.env.example` to `.env.local` and fill what you have:

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | From the AI phase on | Gemini API key from Google AI Studio |
| `GOOGLE_AQ_API_KEY` | Optional | Google Maps Platform Air Quality API (current conditions, 96 h forecast, local CPCB index) |
| `WAQI_TOKEN` | Optional | Free fallback token from https://aqicn.org/data-platform/token/ |
| `DATABASE_URL` | Unused in Phase 0 | Prisma/SQLite connection string |

Keys are read server-side only and are never exposed to the browser.

## Deployment (Vercel)

The repository is deploy-ready: framework auto-detects as Next.js, no custom configuration needed.

1. Go to https://vercel.com/new/Source-sucker/urban-air-assistant
2. Import the repository, keep the detected build settings (`npm run build` / `next build`)
3. Add environment variables (`GEMINI_API_KEY` now; data-source keys as they come online)
4. Deploy - every push to `main` redeploys automatically

CLI alternative:

```bash
npm i -g vercel
vercel login
vercel link --project urban-air-assistant
vercel --prod
```

## Repository notes

- `<!-- DEPLOYED_URL -->` and `<!-- VIDEO_URL -->` placeholders in this README are filled at submission time.
- Air-quality data attribution (CPCB / WAQI / Google) is displayed in-app next to every reading, as required by the data providers.
- Hackathon: PromptWars Virtual bi-weekly format - build with Google Antigravity, submit repo + live preview + LinkedIn build-in-public post.

## License

MIT - see [LICENSE](LICENSE).
