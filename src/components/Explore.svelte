<script>
  // Free exploration: brushing the balance sets the years for the fingerprint and the shelf;
  // ticking specs in the fingerprint re-weighs the balance and refills the shelf;
  // brand and price filters apply to every view.
  import * as d3 from 'd3';
  import BalanceScales from './BalanceScales.svelte';
  import Fingerprint from './Fingerprint.svelte';
  import Seg from './Seg.svelte';
  import Hint from './Hint.svelte';
  import Flash from './Flash.svelte';
  import DollarNote from './DollarNote.svelte';
  import { tick } from 'svelte';
  import { BRANDS, BRAND_COLOR, PRICE, FEATURE, SPECS, SPEC_KEYS, fmtUSD, groupFig, usdSpan, growth, periods, priceOf, phonesIn, dollarsOf, listAnd, featureScore } from '../lib/data.js';
  import { showResult } from '../lib/motion.js';

  let { D } = $props();
  let brands = $state([...BRANDS]);
  let mode = $state('nominal');
  let from = $state(2015);
  let to = $state(2025);
  let specs = $state([...SPEC_KEYS]);
  let table = $state(false);
  const real = $derived(mode === 'real');
  const P = $derived(periods(D));

  function toggleBrand(b) {
    const next = brands.includes(b) ? brands.filter((x) => x !== b) : [...brands, b];
    if (next.length) brands = BRANDS.filter((x) => next.includes(x));
  }
  function toggleSpec(k) {
    const next = specs.includes(k) ? specs.filter((x) => x !== k) : [...specs, k];
    if (next.length) specs = SPEC_KEYS.filter((x) => next.includes(x));
  }
  function reset() {
    brands = [...BRANDS]; mode = 'nominal'; from = D.first; to = D.last; specs = [...SPEC_KEYS]; pinned = null;
  }
  const allYears = $derived(from === D.first && to === D.last);
  const changed = $derived(!allYears || brands.length !== BRANDS.length || specs.length !== SPEC_KEYS.length || mode !== 'nominal');
  const g = $derived(growth(D, from, to, { brands, specs, real }));
  // the two figures under the scales are one comparison, so they share one unit (see groupFig)
  const pair = $derived(groupFig([1 + g.pg, 1 + g.fg]));
  // the phones behind every average on this screen: the shown brands' flagships of the first and last chosen year
  const group = (y) => listAnd(phonesIn(D, y, brands).map((p) => p.model));
  // The worked example beside the switch: the first shown brand's first phone. It does not follow
  // the chosen years, so choosing years never changes the height of the card above the scales.
  const example = $derived(phonesIn(D, D.first, brands)[0] ?? null);
  const shelf = $derived.by(() => {
    const list = D.phones
      .filter((p) => p.year === to && brands.includes(p.brand))
      .map((p) => ({ p, price: priceOf(p, real), score: featureScore(p, specs) }))
      .sort((a, b) => a.price - b.price || BRANDS.indexOf(a.p.brand) - BRANDS.indexOf(b.p.brand));
    const best = d3.greatest(list, (d) => d.score / d.price);
    return list.map((d) => ({ ...d, best: d === best }));
  });
  const rows = $derived(D.phones.filter((p) => brands.includes(p.brand) && p.year >= from && p.year <= to).sort((a, b) => a.year - b.year || BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand)));
  // the phone whose spec sheet is written out under the shelf (tap one to choose it)
  let pinned = $state(null);
  const shownPhone = $derived(shelf.find((s) => s.p.id === pinned) ?? shelf.find((s) => s.best) ?? null);
  let readoutEl = $state();
  // after years are chosen on the scales, the line that names them is brought on screen
  let pickedEl = $state();
  async function chose() {
    await tick();
    showResult(pickedEl);
  }
  async function pin(id) {
    pinned = id;
    await tick();
    showResult(readoutEl);
  }
</script>

<section class="chapter wrap">
  <div class="chapter-head">
    <p class="kicker">Explore the data</p>
    <h2 data-focus tabindex="-1">Try your own years, brands and features</h2>
    <p class="dek">The three charts are linked: a change in one updates the other two.</p>
  </div>

  <div class="filters card">
    <div class="fgroup">
      <span class="flabel">Brands shown</span>
      {#each BRANDS as b}
        <button type="button" class="chip" aria-pressed={brands.includes(b)} onclick={() => toggleBrand(b)}><i class="sw" style="background:{BRAND_COLOR[b]}"></i>{b}</button>
      {/each}
    </div>
    <div class="fgroup">
      <span class="flabel">Launch price in</span>
      <Seg label="Launch price in" bind:value={mode} options={[{ value: 'nominal', label: 'launch-year dollars' }, { value: 'real', label: `${D.cpiBase} dollars` }]} />
    </div>
    <div class="fnote"><DollarNote {D} phone={example} /></div>
    <button type="button" class="btn" disabled={!changed} onclick={reset}>Reset everything</button>
  </div>

  <div class="card panel">
    <div class="chart-head">
      <p class="chart-title">1. Price against features, two years at a time</p>
    </div>
    <div class="legend">
      <span><i class="sw" style="background:{PRICE}"></i>Growth of the average launch price</span>
      <span><i class="sw" style="background:{FEATURE}"></i>Growth of the counted features together</span>
    </div>
    <Hint>Tap a scale, or drag across several, to choose the years. Charts 2 and 3 follow.</Hint>
    <BalanceScales {D} windows={P} {brands} {specs} {real} brushable bind:from bind:to onchoose={chose} />
    <!-- The result of choosing years sits under the scales, like every other readout on the site.
         Above them, a change in how its text wraps would push the scales out from under the finger.
         Each figure has a line of its own that never wraps, so this box keeps its height when a
         figure changes length ("3×" becomes "1.55× (+55%)"), and chart 2 below it stays put. -->
    <div class="readout picked" aria-live="polite" bind:this={pickedEl}>
      <div class="pk-head">
        <Flash on={`${from}|${to}`} tag="span"><span class="chart-sub">Years chosen: <b>{from} to {to}</b></span></Flash>
        <button type="button" class="btn small" disabled={allYears} onclick={() => { from = D.first; to = D.last; }}>Show all years</button>
      </div>
      <dl class="pk-nums">
        <div>
          <dt><i class="sw" style="background:{PRICE}"></i>Average launch price, in {dollarsOf(D, real)}</dt>
          <dd><b>{pair.label(1 + g.pg)}</b><span>{usdSpan(g.A.price, g.B.price)}</span></dd>
        </div>
        <div>
          <dt><i class="sw" style="background:{FEATURE}"></i>The counted features together</dt>
          <dd><b>{pair.label(1 + g.fg)}</b></dd>
        </div>
      </dl>
    </div>
  </div>

  <div class="duo">
    <div class="card panel">
      <div class="chart-head">
        <p class="chart-title">2. What grew, {from} to {to}</p>
      </div>
      <p class="note who">
        <b>{from} average:</b> {group(from)}. <b>{to} average:</b> {group(to)}. Each figure is the {to} average compared with the {from} average, and a line’s thickness is proportional to the
        {to} average divided by the {from} average.
      </p>
      <Hint>Tap a feature to stop counting it. Tap it again to count it.</Hint>
      <Fingerprint {D} {from} {to} {brands} {specs} ontoggle={toggleSpec} />
    </div>
    <div class="card panel">
      <div class="chart-head">
        <p class="chart-title">3. The {to} shelf</p>
        <p class="chart-sub">Fill = feature score (0–100 across all {D.phones.length} phones), counted features only</p>
      </div>
      <Hint>Tap a phone to read its numbers below.</Hint>
      <div class="xshelf" style="grid-template-columns: repeat({Math.max(1, shelf.length)}, minmax(0, 1fr))">
        {#each shelf as s (s.p.id)}
          <button type="button" class="xph" aria-pressed={shownPhone === s} aria-label="{s.p.model}, {fmtUSD(s.price)}, feature score {Math.round(s.score)}{s.best ? ', best value' : ''}" onclick={() => pin(s.p.id)}>
            <span class="xstar" class:on={s.best}>★ Best value</span>
            <span class="xbody" style="border-color:{BRAND_COLOR[s.p.brand]}"><span style="height:{s.score}%"></span></span>
            <span class="xnote">Score {Math.round(s.score)}</span>
            <b>{s.p.model}</b>
            <span class="xnote">{fmtUSD(s.price)}</span>
          </button>
        {/each}
      </div>
      <div class="readout" aria-live="polite" bind:this={readoutEl}>
        {#if shownPhone}
          <Flash on={shownPhone.p.id}><b>{shownPhone.p.model}</b> ({shownPhone.p.brand}, {shownPhone.p.year}), feature score {Math.round(shownPhone.score)}: {SPECS.map((sp) => sp.fmt(shownPhone.p[sp.key])).join(', ')}.</Flash>
        {/if}
        <p class="note">The star marks the most feature score per dollar.</p>
      </div>
    </div>
  </div>

  <div class="tablebar">
    <button type="button" class="btn" aria-expanded={table} onclick={() => (table = !table)}>{table ? 'Hide' : 'Show'} the data as a table ({rows.length} phones)</button>
  </div>
  {#if table}
    <div class="card tablewrap">
      <table>
        <thead><tr><th>Phone</th><th>Launch year</th><th>Launch price, launch-year dollars</th><th>Launch price, {D.cpiBase} dollars</th>{#each SPECS as s}<th>{s.name}</th>{/each}</tr></thead>
        <tbody>
          {#each rows as p}
            <tr><td><i class="sw" style="background:{BRAND_COLOR[p.brand]}"></i> {p.model}</td><td>{p.year}</td><td>{fmtUSD(p.price)}</td><td>{fmtUSD(p.real)}</td>{#each SPECS as s}<td>{s.fmt(p[s.key])}</td>{/each}</tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</section>

<style>
  .picked { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 10px 14px; }
  .pk-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
  .picked :global(.chart-sub) { font-size: 15px; color: var(--ink); font-variant-numeric: tabular-nums; }
  /* The two figures: a label above a value. A value changes length when a feature in chart 2 is
     switched off ("3×" becomes "1.55× (+55%)"), so each value keeps to one line and the box keeps
     its height. On a narrow screen the two dollar amounts go under the figure, on a line of their own. */
  .pk-nums { margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 18px; }
  .pk-nums div { min-width: 0; }
  .pk-nums dt { display: flex; align-items: flex-start; gap: 6px; font-size: 14px; line-height: 1.3; color: var(--ink-2); }
  .pk-nums dt :global(.sw) { margin-top: 4px; }
  .pk-nums dd { margin: 0; display: flex; align-items: baseline; gap: 10px; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .pk-nums dd b { font-size: 20px; font-weight: 800; line-height: 1.3; }
  .pk-nums dd span { font-size: 14px; color: var(--ink-2); }
  @media (max-width: 560px) {
    .pk-nums { grid-template-columns: minmax(0, 1fr); }
    .pk-nums dd { display: grid; gap: 0; }
  }
  .who b { color: var(--ink-2); }
  /* the worked example sits on a row of its own, straight under the switch it explains */
  .fnote { flex: 0 0 100%; min-width: 0; }
  .btn.small { min-height: 34px; padding: 4px 12px; }
  .filters { display: flex; flex-wrap: wrap; gap: 12px 28px; align-items: center; margin-bottom: 18px; padding: 14px 18px; }
  .fgroup { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .flabel { font-size: 14px; font-weight: 650; color: var(--muted); margin-right: 4px; }
  .panel { display: grid; gap: 12px; margin-bottom: 18px; }
  .duo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 18px; }
  .duo .panel { margin-bottom: 0; align-content: start; }
  .xshelf { display: grid; gap: 8px; border-bottom: 8px solid #d5d9df; padding-bottom: 8px; align-items: stretch; }
  .xph { font: inherit; color: var(--ink); background: var(--panel); border: 2px solid var(--axis); cursor: pointer; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 2px; padding: 4px; border-radius: 10px; font-size: 14px; text-align: center; line-height: 1.2; min-width: 0; }
  .xph:hover { border-color: var(--ink); background: var(--page); }
  .xph[aria-pressed='true'] { border-color: var(--ink); background: var(--page); }
  .xph b { overflow-wrap: break-word; }
  .xnote { font-size: 13px; color: var(--ink-2); }
  .xstar { font-size: 12px; font-weight: 700; color: var(--good); visibility: hidden; }
  .xstar.on { visibility: visible; }
  .xbody { position: relative; width: min(100%, 58px); aspect-ratio: 9 / 18; border: 3px solid; border-radius: 12px; overflow: hidden; display: block; background: var(--panel); margin-bottom: 6px; }
  .xbody span { position: absolute; left: 0; right: 0; bottom: 0; background: #86b6ef; border-top: 3px solid var(--feature); transition: height 0.5s; }
  .tablebar { margin: 18px 0; }
  .tablewrap { overflow-x: auto; padding: 8px 12px; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; font-variant-numeric: tabular-nums; }
  th, td { padding: 7px 10px; border-bottom: 1px solid var(--grid); text-align: left; white-space: nowrap; }
  th { font-weight: 650; color: var(--ink-2); }
  /* the narrowest screens: four phones share about 250 pixels. Last, so it wins over the rules above. */
  @media (max-width: 380px) {
    .xph { padding: 4px 2px; }
    .xph b { font-size: 12px; }
    .xnote { font-size: 12px; }
  }
</style>
