# Are phones getting better, or just more expensive?

An interactive data story about 44 flagship phones from Apple, Samsung, Google and OnePlus, 2015 to 2025.
CS171 (Visualization) final project, Harvard, fall 2026. By Zaid Ahmed.

**Main message:** when every flagship costs about the same, the best phone for your money is the one that leads in what you actually use, not the cheapest or the newest.

## Run it on your computer

Needs Node.js 18 or newer. In PowerShell, from this folder, one command at a time:

```
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173). `npm run build` writes the finished site to `dist/`.

## Publish it on GitHub Pages

1. Create a new public repository on GitHub (for example `smartphone-value`) and push this folder to its `main` branch.
2. In the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and publishes the site on every push. The address appears under Settings > Pages, usually `https://<your-username>.github.io/smartphone-value/`.

## The story, section by section

| Section | View | What the reader does |
|---|---|---|
| Hook | Four phones, four $799 price tags (2024) | Reads the question |
| Part 1: price | Line chart of launch prices by brand (scrollytelling) | Scrolls through five steps; hovers dots; switches launch price / 2025 dollars |
| Part 2: price against features | ZA4 balance scales, two years per scale | Scrolls through each period; hovers a scale for its specs |
| Part 3: which features | ZA5 feature fingerprint linked to a decade balance scale | Clicks specs to stop counting them; the scale re-weighs |
| Part 4: upgrades | ZA2 upgrade staircase per brand, then one-year vs two-year gains | Picks a brand; hovers a phone |
| The answer (main message) | ZA3 shopping shelf as a matchmaker, with a side-by-side comparison | Sets what matters; the shelf, verdict and comparison update together |
| Takeaways (solution) | Four buying rules, each with its number | |
| Explore | Linked dashboard: brushable balance, fingerprint, shelf, data table | Drags across years, toggles brands, specs and price mode |
| Data and methods | Sources, definitions, limitations, credits | |

## Files

- `data/raw/` hand-verified source tables (`phones.csv`, `cpi.csv`); `data/SOURCES.md` lists where every number comes from.
- `scripts/build_data.py` data pipeline: validates and cleans the raw tables, writes `public/data/` (what the site loads) and `public/data/phones_derived.csv` (inflation-adjusted price and feature score per phone), and prints the headline numbers. Run with `npm run data` (needs Python 3).
- `src/lib/data.js` loading (d3.csv) and every metric: inflation adjustment, feature growth, feature score, upgrade gains.
- `src/components/` one Svelte component per section and per view. The views draw with D3 scales, shapes, brushes and transitions.
  - `Hero.svelte`, `Ch1Prices.svelte`, `Ch2Balance.svelte`, `Ch3Fingerprint.svelte`, `Ch4Staircase.svelte`, `Matchmaker.svelte`, `Takeaways.svelte`, `Explore.svelte`, `Methods.svelte`
  - reusable views: `BalanceScales.svelte` (ZA4, with optional brush), `Fingerprint.svelte` (ZA5)
  - helpers: `Scrolly.svelte` (IntersectionObserver scroller), `StepCards.svelte`, `TryIt.svelte`, `Tooltip.svelte`, `Seg.svelte`

## Data

One base-model flagship per brand per year, U.S. launch price of the cheapest configuration, and five specs: storage, memory (RAM), battery capacity, screen size and main camera megapixels. Inflation adjustment with BLS CPI-U annual averages. See `data/SOURCES.md` for sources and the corrections made during verification.

Built with Svelte 5, D3 7 and Vite. Claude (Anthropic) helped write the code and check sources.
