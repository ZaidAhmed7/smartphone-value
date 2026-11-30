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

Open the address it prints (usually http://localhost:5173). `npm run build` writes the finished site to `docs/`, and `npm run preview` serves that folder at http://localhost:4173 to check it.

## Publish it on GitHub Pages

The finished site is in `docs/`, and GitHub Pages publishes that folder as it is. Nothing is built on GitHub.

1. Create a public repository on GitHub (for example `smartphone-value`) and put the contents of this folder on its `main` branch: on the new repository's page choose "uploading an existing file" and drag everything in, or push with git. Leave `node_modules` out.
2. In the repository open **Settings > Pages**. Under **Build and deployment** keep **Source** on **Deploy from a branch**, choose the branch **main** and the folder **/docs**, and press **Save**.
3. After about a minute the same page shows the address: `https://<your-username>.github.io/<repository>/`.

After a change to the code, run `npm run build` and upload the new `docs/` folder. The site is whatever `docs/` holds.

If Pages is set to the root folder instead of `/docs`, the site still opens: the `index.html` in the root sends visitors on to `docs/`.

## The story, section by section

The site is a series of screens shown one at a time: a start screen, four parts, the answer, an explore view and the notes on the data. One bar sits at the top of every screen. It says where you are ("Part 2 of 4"), has a Back and a Next button that name where they lead, and has a button for every section. The same Back and Next repeat at the foot of each screen, and the screen is kept in the address (`#part-2`, `#answer`), so the browser's Back button and a shared link both work.

The four parts are told with one interactive phone. In every part the reader taps a labeled part of the phone (each one carries a black "Tap" marker), and that part's comparison opens in a panel beside the phone, or below it on a narrow screen. No text floats over a chart: every explanation sits beside or below its visualization.

| Section | Question | What the reader taps | Panel that opens |
|---|---|---|---|
| Start (hook) | Are phones getting better, or just more expensive? | "Start Part 1: compare prices" | Four phones, four $799 price tags (2024), one sentence on what the site is for |
| Part 1: price | Do flagship phones cost more than they used to? | One of four price tags (Apple, Samsung, Google, OnePlus); year arrows and Play on the phone's screen; a tap or drag on the chart | Launch price by brand, with a legend above the chart. Under it, one sentence on the chosen year's cheapest and priciest flagship, then the takeaway. A button opens a table of all four prices (Apple first) in launch-year dollars and in 2025 dollars |
| Part 2: value | Did you get more phone for the money? | The price tag or one of five parts (megapixels, battery, storage, memory, screen), each labeled with a one-line definition | Whole phone: ZA4 balance scales and the five feature definitions. One part: its definition, then its growth against the price |
| Part 3: features | Which parts of the phone improved the most? | The same six parts, or a row of the fingerprint | Whole phone: ZA5 feature fingerprint with a how-to-read sentence and takeaway. One part: that feature by brand, year by year |
| Part 4: upgrades | Is a new phone every year worth it? | The same six parts; brand chips; model arrows | Whole phone: ZA2 upgrade staircase and typical one-year and two-year gains. One part: an upgrade calendar of the years it changed |
| The answer (main message) | Which phone should you buy? | One of six "what matters most" buttons; two phones to compare | ZA3 shopping shelf as a matchmaker, with a side-by-side comparison |
| Takeaways (solution), on the answer screen | | | Four buying rules, each with its number |
| Explore the data | | Tap or drag across the scales to choose years; toggle brands, features and the kind of dollars | Linked dashboard: brushable balance, fingerprint, shelf, data table |
| About the data | | | Sources, definitions, limitations, credits |

Linked views: the phone, the chart and the table in each part share one state. Choosing a brand, a year or a model in any of them updates the other two.

How the site explains itself:

- The black "Tap" pill marks what can be tapped. The thing that is open reads "Shown" instead.
- "Start here" marks the first thing to do on a screen. A short line with a pointer icon sits right above any chart that takes a tap or a drag.
- After a tap, the sentence or number that changed gets a short highlight, and the page scrolls just enough to put it on screen if it was not.

## Files

- `docs/` the finished site, written by `npm run build`: one page, its script and its styles, three font files and the data files. This is the folder GitHub Pages publishes.
- `index.html` the source page that `npm run dev` serves and `npm run build` turns into `docs/index.html`.
- `data/raw/` hand-verified source tables (`phones.csv`, `cpi.csv`); `data/SOURCES.md` lists where every number comes from.
- `scripts/build_data.py` data pipeline: validates and cleans the raw tables, writes `public/data/` (what the site loads) and `public/data/phones_derived.csv` (inflation-adjusted price and feature score per phone), and prints the headline numbers. Run with `npm run data` (needs Python 3).
- `scripts/trace_figures.py` recomputes the figures the site prints (cheapest against priciest by year, a launch price in both kinds of dollars, and growth figures such as 8× and +69%) from the two CSV files, without any of the site's code. Run with `npm run trace`.
- `src/lib/data.js` loading (d3.csv), the plain-language definition of each feature, and every metric: the launch price in 2025 dollars, feature growth, feature score, upgrade gains.
- `src/lib/screens.js` the list of screens, in order, with the labels the bar and the foot buttons use.
- `src/lib/motion.js` turns animation off for readers who ask for reduced motion, and holds the helper that scrolls the result of a tap onto the screen.
- `src/lib/site.js` works out this repository's address from the page's address on GitHub Pages, for the "Code and data on GitHub" link on the About screen.
- `src/App.svelte` shows one screen at a time and keeps it in the address.
- `src/components/` one Svelte component per section and per view. The views draw with D3 scales, shapes, brushes and transitions.
  - navigation: `TopBar.svelte` (the bar on every screen), `ScreenFoot.svelte` (Back and Next at the foot)
  - screens: `Hero.svelte` (start), `PhoneStory.svelte` (one of the four parts: the phone and its panel), `Matchmaker.svelte` and `Takeaways.svelte` (the answer), `Explore.svelte`, `Methods.svelte` (about the data)
  - the phone: `Phone.svelte` (tappable price tags and parts), `PartIcon.svelte`
  - panels (`panels/`): `PanelByBrand.svelte` (Part 1 and Part 3 parts), `PanelScales.svelte` and `PanelGrowth.svelte` (Part 2), `PanelFingerprint.svelte` (Part 3), `PanelStaircase.svelte` and `PanelCalendar.svelte` (Part 4)
  - reusable views: `BalanceScales.svelte` (ZA4, with optional brush), `Fingerprint.svelte` (ZA5), `Staircase.svelte` (ZA2)
  - helpers: `Answer.svelte` (the takeaway box), `Hint.svelte` (an instruction beside a chart), `Flash.svelte` (the highlight on what changed), `Seg.svelte`
  - where a number comes from: `DollarNote.svelte` (one launch price worked out in both kinds of dollars), `Trace.svelte` (the phones and the division behind a growth figure), `AvgSpan.svelte` (the two averages printed under a figure)

## Data

One base-model flagship per brand per year, U.S. launch price of the cheapest configuration, and five specs: storage, memory (RAM), battery capacity, screen size and main camera megapixels. A launch price is shown in launch-year dollars or in 2025 dollars: the launch price × the consumer price index for 2025 ÷ the index for the launch year (BLS CPI-U annual averages). See `data/SOURCES.md` for sources and the corrections made during verification.

Built with Svelte 5, D3 7 and Vite. Claude (Anthropic) helped write the code and check sources.

## What changed in Prototype V3

- The four scrolling chapters became one Back/Next story built around a phone with tappable parts. A bar at the top always shows "Part X of 4".
- Part 1 lists Apple's launch price next to Samsung's, Google's and OnePlus's for any year, in the same measure (U.S. launch price, in launch dollars and in 2025 dollars). Where two brands charge the same, their lines are drawn side by side so neither hides the other. A missing price would read "Price unavailable".
- Every feature is defined where it first appears (Part 2): a one-line definition with its unit on the phone itself, and a full definition (what it is, what a higher number means) in the panel.
- No text sits on top of a chart any more. The step cards and hover pop-ups are gone; each chart has a title and a how-to-read line above it and a readout and takeaway below it.
- The feature fingerprint is drawn at full strength with its names and values as ordinary text. Nothing on the page is faded, blurred or clipped.
- New views: growth of one feature against the price (Part 2), one feature by brand (Part 3), an upgrade calendar (Part 4).

## What changed in Prototype V3.1

This round was about someone opening the site for the first time, with nobody there to explain it.

- The start screen has the title, one sentence on what the site helps you do, and one filled button: "Start Part 1: compare prices".
- The page is no longer one long scroll. Each section is its own screen under the same bar, so the Back and Next buttons, the "Part X of 4" label and the section buttons are in the same place everywhere. Before, the bar only existed inside the four parts.
- Buttons say what they do or where they go: "Next: Part 2", "Back to the scales", "Show all ten years", "Set each feature yourself", "Reset everything".
- Everything that takes a tap has an outline, a fill or a "Tap" marker before you touch it: the scales, the phones on the shelf, the calendar squares, each option of a switch. The year on a chart is a black handle on the axis.
- Each chart that takes a tap or a drag has a one-line instruction right above it.
- After a tap, the result is on screen and highlighted. In Part 1 the four prices for the chosen year sit on four buttons right above the chart. On the answer screen the winning phone shows directly under the buttons you press.
- The takeaway of each chart now comes before its detail table.

Smaller fixes found while checking this round:

- With the $899 phone added, the four phones on the answer shelf stand two by two on a narrow screen. In a single row their labels ran into each other.
- A tap on the upgrade staircase picks the nearest dot. Two OnePlus models sit a few pixels apart, and a tap on the first used to pick the second.
- The scales on the explore screen can be chosen from the keyboard, and the whole card takes a tap, not only the drawing.
- With "reduce motion" switched on, changing a filter on the explore screen raised an error. That is fixed, and the scales now stop animating once they have settled.

## What changed in Prototype V3.2

This round was about three labels that did not say what they measured.

- "Widest gap" is gone. Part 1 now names the two things compared: the cheapest and the priciest flagship of a year, with the models and the prices ("OnePlus 2 $329, iPhone 6s and Galaxy S6 $649: $320 apart"). Where a year is called the biggest difference, the page says what was searched (the four flagships of each of the 11 years, 44 phones) and how the difference was measured (priciest launch price minus cheapest).
- "At launch" and "Adjusted for inflation" read like two prices. They are one launch price in two kinds of dollars, so the switch now reads "Launch price in: launch-year dollars / 2025 dollars". A worked example sits under it (iPhone 6s: $649 × 321.9 ÷ 237.0 = $881) with the source (BLS CPI-U annual averages) and the base year (2025).
- A growth figure such as 8×, 4× or +69% always has the two values it comes from beside it, with years and units ("2015 average 24 GB → 2025 average 192 GB"), and says what the baseline is. The eight phones behind the two averages are named above the phone drawing and next to the fingerprint, and a table under each chart lists them and shows the division (192 GB ÷ 24 GB = 8).
- One rule for writing growth: × when a feature at least doubled, a percent when it did not. "×8" became "8×". The Part 2 feature views said "+700%" where the fingerprint said "×8"; both now say 8×. A price change is always a percent.
- A difference printed in 2025 dollars is the two printed prices subtracted ($881 − $447 = $434). Before, it came from unrounded amounts and read $435.
- On a phone-width screen the per-brand feature table shows the change under the later value ("4,000 mAh, +57% vs 2015"), because four columns do not fit.
- On the explore screen the line that names the chosen years moved from above the scales to under them, where every other result on the site sits. Above them, a change in how it wrapped could move the scales by a line while they were being tapped.
- `npm run trace` prints where each of these figures comes from, straight from the two CSV files.

## What changed in Prototype V3.3

This round came from reading the site a second time against the course rubric. It fixes wording that claimed more than the data shows, and two encodings that did not match their numbers.

- Part 4's verdict was "Usually not". It now reads "Often not" and gives the counts: 17 of 40 yearly upgrades added less than 5% to the five features, 1 of 10 at Apple and 16 of 30 at the other three brands.
- The answer screen says which phones "best value" was picked from ("Best value of the three $799 phones"), and the reason starts with the feature that was picked. The Pixel 10 wins "Megapixels" with 48 MP against the Galaxy S25's 50 MP, and the page now says so and sets the two side by side. The button reads "Megapixels", not "Camera", because a megapixel count cannot say which camera is better.
- The answer screen answers the title question in one sentence. One line under the main message names the 2025 phones it comes to.
- Part 2 asks whether a feature "grew more" than the price, not "faster". Battery capacity grew more over the ten years (+69% against +55%), but year by year the price was ahead until 2020.
- One unit per comparison. Where growth figures sit side by side and one of them at least doubled, all are written as multiples, and a multiple under 2 has two decimals with its percent after it: 1.55× (+55%) beside 3×. Before, a pair could read "+55%" beside "3×".
- The fingerprint's line thickness is proportional to the multiple, so the 8× line is twice as thick as the 4× line. Before, a square-root scale made it about 1.4 times as thick.
- The staircase names its first, last and chosen model in the chart, and its axis says that equal steps are equal percentage gains.
- Part 1 has one place to choose a brand (the price tags) and one set of year arrows (on the phone's screen). The row above the chart is a legend that also names the grey band. One sentence straight under the chart gives the chosen year's cheapest and priciest flagship, the takeaway follows the chart, and the price table opens from a button. For 2025, the base year, the table has one price column instead of two identical ones.
- The megapixels chart in Part 2 no longer has an axis that runs down to −100%.
- The note on 2025 dollars says that the 2025 index is the average of the 11 months published.
- One name for the camera measure everywhere: "Camera megapixels".
- Found while testing: the year arrows on the phone shifted by a line when the text under them changed length, and the three "years to look at" buttons shifted when the sentence above them wrapped differently. Both now stay where they are.

## What changed for the final submission

The story is the one in Prototype V3.3. This round put the site on the web.

- `npm run build` writes the finished site to `docs/`, and GitHub Pages publishes that folder. The workflow that rebuilt the site on GitHub after every push is gone, so the files that are published are the files that were tested.
- The About screen links to this repository ("Code and data on GitHub"). On GitHub Pages the link is worked out from the page's own address, so it stays right if the repository is renamed.
- `.nojekyll`, here and in `docs/`, tells GitHub Pages to publish the files as they are.
