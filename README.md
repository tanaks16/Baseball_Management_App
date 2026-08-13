# Hawaii Kai Diamondbacks — Coach's Clipboard

A single-page web app for managing the team: roster with throwing/batting hand,
skill ratings and position suggestions, rankings, multiple saved lineups,
game attendance and pitch counts, and a practice planner that builds schedules
from your location, focus areas, and the team's weak spots.

Data is saved in the browser's **localStorage**, so it persists on each device
where you open the app. It is not synced between devices.

## Run it locally

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run dev
```

Then open the URL it prints (usually http://localhost:5173).

To make a production build:

```bash
npm run build      # outputs to dist/
npm run preview    # serve the built app locally
```

## Deploy to Vercel

### Option A — GitHub + Vercel dashboard (easiest)

1. Push this folder to a new GitHub repository.
2. Go to https://vercel.com, click **Add New → Project**, and import the repo.
3. Vercel auto-detects Vite. Confirm these settings (they're the defaults):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**. You'll get a live URL in about a minute.

Every push to the repo redeploys automatically.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel          # first run links/creates the project
vercel --prod   # deploy to production
```

## Notes

- No backend, no accounts, no API keys — it's a static site.
- Because data lives in localStorage, clearing browser data will erase it.
  If you later want cloud sync across devices, the storage layer in
  `src/main.jsx` is the single place to swap in a database.
