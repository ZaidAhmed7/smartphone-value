# Are phones getting better, or just more expensive?

CS171 final project, Prototype V1. Zaid Ahmed.

A data story for smartphone buyers: when every flagship costs about the same, the best phone for your money is the one that leads in the feature you actually use.

## Run it

```
npm install
npm run dev
```
Then open the URL Vite prints (usually http://localhost:5173). `npm run build` writes a static site to `dist/`.

## What is here

- `data/raw/` – the hand-verified source tables (`phones.csv`, `cpi.csv`) and `data/SOURCES.md`.
- `scripts/build_data.py` – the data pipeline: validates and cleans the raw tables, writes `public/data/` (what the site loads) and `public/data/phones_derived.csv` (inflation-adjusted price and feature score per phone), and prints the headline numbers. Run with `python scripts/build_data.py`.
- `src/lib/metrics.js` – the shared data model: feature score, inflation adjustment, growth per period.
- `src/lib/state.svelte.js` – the shared UI state every view reads (brands, counted specs, price mode, brushed window).
- `src/components/`
  - `Balance.svelte` – ZA4 Prices vs. Features Balance (D3, functional, brushable).
  - `Fingerprint.svelte` – ZA5 Feature Fingerprint (D3, functional, ridges are clickable toggles).
  - `Shelf.svelte` – ZA3 Shopping Shelf (D3, functional).
  - `Hero.svelte`, `Controls.svelte`, `Draft.svelte` – page chrome and placeholders for the three unimplemented views.
- `src/App.svelte` – the page structure in story order: hook, rising insights, main message, solution.

## Linked views

Brushing a window on the balance sets the period the fingerprint reports and the generation the shelf shows. Clicking a ridge in the fingerprint changes which specs count toward the feature score, which re-tilts the balance and refills the shelf. The brand chips and the price mode apply everywhere.
