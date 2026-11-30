<script>
  // Data, definitions, sources and credits.
  import * as d3 from 'd3';
  import { BRANDS, SPECS, fmtUSD, fmtRatio, fmtQuot, groupFig, growth, phonesIn, priceRange, listAnd, numWord } from '../lib/data.js';
  import { repoFromPages } from '../lib/site.js';

  let { D } = $props();
  // The link to the code at the foot of the screen. On GitHub Pages the repository's address is
  // worked out from the page's own address (lib/site.js). To show a link on another host, put the
  // repository's address in REPO_URL.
  const REPO_URL = '';
  const repoUrl = REPO_URL || repoFromPages(window.location);

  // one worked example for each kind of number, taken from the data
  const ex = $derived(D.phones[0]); // the first phone in the table
  const idx = (y) => D.cpi.get(y).toFixed(1);
  const g = $derived(growth(D, D.first, D.last));
  const big = $derived([...SPECS].sort((a, b) => g.ratio[b.key] - g.ratio[a.key])[0]);
  const pctOne = $derived(SPECS.filter((s) => g.ratio[s.key] < 2).sort((a, b) => g.ratio[b.key] - g.ratio[a.key])[0]);
  const group = (y) => listAnd(phonesIn(D, y).map((p) => p.model));
  const ranges = $derived(D.years.map((y) => priceRange(D, y)));
  const widest = $derived(d3.greatest(ranges, (d) => d.diff));
  // the next biggest difference and its years, so "biggest" has something to be weighed against
  const nextDiff = $derived(d3.max(ranges.filter((d) => d.diff < widest.diff), (d) => d.diff));
  const nextYears = $derived(ranges.filter((d) => d.diff === nextDiff).map((d) => d.year));
  const models = (list) => listAnd(list.map((p) => p.model));
  // two figures side by side, one of them at least doubled: how the smaller one is then written
  const sideBySide = $derived(groupFig([g.ratio[big.key], g.ratio[pctOne.key]]).label(g.ratio[pctOne.key]));
  // the answer screen's two groups: the newest phones at the lowest launch price, and all of them
  const newest = $derived(phonesIn(D, D.last));
  const lowest = $derived(d3.min(newest, (p) => p.price));
  const nLowest = $derived(newest.filter((p) => p.price === lowest).length);
</script>

<section class="chapter wrap">
  <div class="chapter-head">
    <p class="kicker">About the data</p>
    <h2 data-focus tabindex="-1">Sources and methods</h2>
    <p class="dek">Where every number comes from, how the measures are made, and what they leave out.</p>
  </div>
  <div class="mgrid">
    <div class="card">
      <h3>The data</h3>
      <p>One base-model flagship per brand per year for Apple, Samsung, Google and OnePlus, {D.first} to {D.last}: {D.phones.length} phones. For each phone, the U.S. launch price of the cheapest version and five features: base storage, memory (RAM), battery capacity, screen size and main camera megapixels. Every brand’s price is the same measure: the U.S. list price in dollars on launch day, before tax and carrier deals.</p>
      <p>Base models only, because they are what most buyers compare. Google’s {D.first} phone is the Nexus 6P (the Pixel line began in 2016). OnePlus’s 2019 and 2022 entries are the 7 Pro and 10 Pro, the models it sold in the U.S. those years.</p>
      <p>
        <b>One launch price, two kinds of dollars.</b> “Launch-year dollars” is the list price on launch day. “{D.cpiBase} dollars” is the same price multiplied by the consumer price index for
        {D.cpiBase} and divided by the index for the launch year. Example: the {ex.model} launched at {fmtUSD(ex.price)} in {ex.year}; {fmtUSD(ex.price)} × {idx(D.cpiBase)} ÷ {idx(ex.year)} =
        {fmtUSD(ex.real)} in {D.cpiBase} dollars. The index is the U.S. Bureau of Labor Statistics CPI-U, all items, annual averages ({D.cpiBase} is an eleven-month average because October’s
        figure was never published). The base year is {D.cpiBase}.
      </p>
    </div>
    <div class="card">
      <h3>How the numbers are made</h3>
      <p>
        <b>The average flagship</b>: the {numWord(BRANDS.length)} brands’ phones of one year, added up and divided by {numWord(BRANDS.length)}, for the price and for each feature. The {D.first}
        average is {group(D.first)}; the {D.last} average is {group(D.last)}.
      </p>
      <p>
        <b>A growth figure</b> such as {fmtRatio(g.ratio[big.key])} or {fmtRatio(g.ratio[pctOne.key])} is a later average divided by an earlier one, which is the baseline. {big.name}: {big.fmt(g.B[big.key])}
        ÷ {big.fmt(g.A[big.key])} = {fmtQuot(g.ratio[big.key])}, shown as {fmtRatio(g.ratio[big.key])}. {pctOne.name}: {pctOne.fmt(g.B[pctOne.key])} ÷ {pctOne.fmt(g.A[pctOne.key])} =
        {fmtQuot(g.ratio[pctOne.key])}, shown as {fmtRatio(g.ratio[pctOne.key])}. On its own, a growth figure is written with × when the value at least doubled and as a percent when it did not.
        Where several figures are compared side by side and any of them at least doubled, all are written as multiples, and a multiple under 2 is followed by its percent: {sideBySide}.
      </p>
      <p>
        <b>The difference between cheapest and priciest</b> (Part 1): among the {numWord(BRANDS.length)} flagships launched in one year, the priciest launch price minus the cheapest. All
        {D.years.length} years were searched; the biggest difference is {widest.year}, {models(widest.cheap)} at {fmtUSD(widest.lo)} against {models(widest.dear)} at {fmtUSD(widest.hi)}:
        {fmtUSD(widest.diff)}{#if nextYears.length}, ahead of {listAnd(nextYears)} ({fmtUSD(nextDiff)}{nextYears.length > 1 ? ' each' : ''}){/if}.
      </p>
      <p><b>Feature growth</b> (the balance scales): the growth of each counted feature for the average flagship, combined with a geometric mean so that no single feature dominates.</p>
      <p><b>The fingerprint</b>: one line per feature. A line’s thickness is proportional to the later average divided by the earlier one, so a line for 8× is twice as thick as a line for 4×. The shape of a line carries no data.</p>
      <p><b>Upgrade gain</b> (the staircase and the upgrade calendar): the same growth measure, comparing a model with the one its brand launched the year before. The staircase’s feature axis is a log scale, so steps of equal length are equal percentage gains.</p>
      <p>
        <b>Match</b> (the answer): each phone’s specs divided by the best phone in the group shown, averaged with the weights you choose. <b>Best value</b> is match per dollar within that group: the
        {numWord(nLowest)} {D.last} phones that launched at {fmtUSD(lowest)}, or all {numWord(newest.length)}. Megapixels are counted like any other spec; they do not measure photo quality.
      </p>
      <p><b>Feature score</b> (explore): each spec scaled 0 to 100 across all {D.phones.length} phones (storage on a doubling scale), then averaged.</p>
    </div>
    <div class="card">
      <h3>What this leaves out</h3>
      <p>A spec sheet is not the whole phone. Chip speed, camera quality, software updates, build and repairability all matter and are not measured here. Launch prices are list prices; carrier deals and sales change what people pay. Pro, Plus and Ultra models are not included.</p>
    </div>
    <div class="card">
      <h3>Sources</h3>
      <ul>
        <li>iPhone launch prices: <a href="https://blog.ecoatm.com/iphone-price-history/">ecoATM, iPhone price history</a>, compiled from Apple’s launch announcements</li>
        <li>Galaxy S prices: <a href="https://www.androidauthority.com/samsung-galaxy-s-prices-1192063/">Android Authority</a>; Galaxy S25: <a href="https://www.tomsguide.com/phones/samsung-phones/samsung-galaxy-s25">Tom’s Guide</a></li>
        <li>Pixel prices: <a href="https://www.techadvisor.com/article/1969467/google-pixel-specs-comparisons.html">Tech Advisor</a>; Pixel 10: <a href="https://www.androidcentral.com/phones/google-pixel/google-pixel-10-release-date">Android Central</a></li>
        <li>OnePlus prices: <a href="https://www.androidauthority.com/oneplus-phones-prices-change-1102026/">Android Authority</a>; OnePlus 10 Pro to 13: <a href="https://www.phonearena.com/oneplus-13-release-date-price-features-news">PhoneArena</a></li>
        <li>Consumer price index, for {D.cpiBase} dollars: <a href="https://www.bls.gov/cpi/">U.S. Bureau of Labor Statistics, CPI-U</a> (annual averages as tabulated by <a href="https://ir.mit.edu/projects/cpi-u/">MIT Institutional Research</a>)</li>
        <li>Specs: manufacturer spec sheets and <a href="https://www.gsmarena.com">GSMArena</a></li>
      </ul>
    </div>
  </div>
  <footer class="credits">
    <p><b>By Zaid Ahmed</b> for Harvard’s CS171 (Visualization), fall 2026. Built with Svelte and D3. Claude (Anthropic) helped write the code and check sources; the story, design decisions and final checks are the author’s.</p>
    {#if repoUrl}<p><a href={repoUrl}>Code and data on GitHub</a></p>{/if}
  </footer>
</section>

<style>
  .mgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 18px; }
  .mgrid .card { display: grid; gap: 10px; align-content: start; font-size: 16px; color: var(--ink-2); }
  h3 { font-size: 19px; color: var(--ink); font-stretch: 104%; }
  ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; }
  .credits { margin: 40px 0 64px; padding-top: 20px; border-top: 1px solid var(--rule); font-size: 15px; color: var(--muted); display: grid; gap: 6px; }
</style>
