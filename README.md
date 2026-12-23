# World Forces Situation Room

Public situation-room site for the Top 10 converging world forces, AI bottlenecks, curated world events, and the influence links among them.

Live site: [https://genemagg10.github.io/situation-room/](https://genemagg10.github.io/situation-room/)

The analysis snapshot is dated Dec 22, 2026. Scores keep their original labels: market-implied, analyst consensus, or our estimate. The event feed is curated from dated items in that analysis, not a live news wire.

## Local development

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:5173/situation-room/](http://127.0.0.1:5173/situation-room/). The app is a static Vite build with hash routing and base path `/situation-room/`.

```bash
npm run validate
npm run build
npm run preview
```

## Weekly updates

Edit the JSON files in `data/` as described in [DATA.md](DATA.md). Push to `main`. GitHub Actions builds the site and deploys it to GitHub Pages.

## Hosting

GitHub Pages project site, source: GitHub Actions. No server routes, secrets, or sign-in.

One-time setup: in the repository settings, open Pages and set Source to GitHub Actions. After that, every push to `main` rebuilds and deploys the site.
