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

The four parts are told with one interactive phone. Back, Next and a "Part X of 4" bar move through them in order. In every part the reader taps a labeled part of the phone (each one carries a black "Tap" marker), and that part's comparison opens in a panel beside the phone, or below it on a narrow screen. No text floats over a chart: every explanation sits beside or below its visualization.

| Section | Question | What the reader taps | Panel that opens |
|---|---|---|---|
| Hook | Are phones getting better, or just more expensive? | "Start the story" | Four phones, four $799 price tags (2024) |
| Part 1: price | Do flagship phones cost more than they used to? | One of four price tags (Apple, Samsung, Google, OnePlus); year arrows and Play on the phone's screen | Launch price by brand, with a table of all four prices for the chosen year (Apple first) in launch dollars and 2025 dollars |
| Part 2: value | Did you get more phone for the money? | The price tag or one of five parts (camera, battery, storage, memory, screen), each labeled with a one-line definition | Whole phone: ZA4 balance scales and the five feature definitions. One part: its definition, then its growth against the price |
| Part 3: features | Which parts of the phone improved the most? | The same six parts, or a row of the fingerprint | Whole phone: ZA5 feature fingerprint with a how-to-read sentence and takeaway. One part: that feature by brand, year by year |
| Part 4: upgrades | Is a new phone every year worth it? | The same six parts; brand chips; model arrows | Whole phone: ZA2 upgrade staircase and typical one-year and two-year gains. One part: an upgrade calendar of the years it changed |
| The answer (main message) | So which phone should you buy? | What matters to you; two phones to compare | ZA3 shopping shelf as a matchmaker, with a side-by-side comparison |
| Takeaways (solution) | | | Four buying rules, each with its number |
| Explore | | Drag across years, toggle brands, features and price mode | Linked dashboard: brushable balance, fingerprint, shelf, data table |
| Data and methods | | | Sources, definitions, limitations, credits |

Linked views: the phone, the chart and the table in each part share one state. Choosing a brand, a year or a model in any of them updates the other two.

## Files

- `data/raw/` hand-verified source tables (`phones.csv`, `cpi.csv`); `data/SOURCES.md` lists where every number comes from.
- `scripts/build_data.py` data pipeline: validates and cleans the raw tables, writes `public/data/` (what the site loads) and `public/data/phones_derived.csv` (inflation-adjusted price and feature score per phone), and prints the headline numbers. Run with `npm run data` (needs Python 3).
- `src/lib/data.js` loading (d3.csv), the plain-language definition of each feature, and every metric: inflation adjustment, feature growth, feature score, upgrade gains.
- `src/components/` one Svelte component per section and per view. The views draw with D3 scales, shapes, brushes and transitions.
  - sections: `Hero.svelte`, `PhoneStory.svelte` (the four parts, Back/Next, the panel), `Matchmaker.svelte`, `Takeaways.svelte`, `Explore.svelte`, `Methods.svelte`
  - the phone: `Phone.svelte` (tappable price tags and parts), `PartIcon.svelte`
  - panels (`panels/`): `PanelByBrand.svelte` (Part 1 and Part 3 parts), `PanelScales.svelte` and `PanelGrowth.svelte` (Part 2), `PanelFingerprint.svelte` (Part 3), `PanelStaircase.svelte` and `PanelCalendar.svelte` (Part 4)
  - reusable views: `BalanceScales.svelte` (ZA4, with optional brush), `Fingerprint.svelte` (ZA5), `Staircase.svelte` (ZA2)
  - helpers: `Answer.svelte` (the takeaway box), `TryIt.svelte`, `Seg.svelte`

## Data

One base-model flagship per brand per year, U.S. launch price of the cheapest configuration, and five specs: storage, memory (RAM), battery capacity, screen size and main camera megapixels. Inflation adjustment with BLS CPI-U annual averages. See `data/SOURCES.md` for sources and the corrections made during verification.

Built with Svelte 5, D3 7 and Vite. Claude (Anthropic) helped write the code and check sources.

## What changed in Prototype V3

- The four scrolling chapters became one Back/Next story built around a phone with tappable parts. A bar at the top always shows "Part X of 4".
- Part 1 lists Apple's launch price next to Samsung's, Google's and OnePlus's for any year, in the same measure (U.S. launch price, in launch dollars and in 2025 dollars). Where two brands charge the same, their lines are drawn side by side so neither hides the other. A missing price would read "Price unavailable".
- Every feature is defined where it first appears (Part 2): a one-line definition with its unit on the phone itself, and a full definition (what it is, what a higher number means) in the panel.
- No text sits on top of a chart any more. The step cards and hover pop-ups are gone; each chart has a title and a how-to-read line above it and a readout and takeaway below it.
- The feature fingerprint is drawn at full strength with its names and values as ordinary text. Nothing on the page is faded, blurred or clipped.
- New views: growth of one feature against the price (Part 2), one feature by brand (Part 3), an upgrade calendar (Part 4).
