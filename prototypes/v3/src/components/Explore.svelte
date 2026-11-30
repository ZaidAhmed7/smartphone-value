<script>
  // Free exploration: brushing the balance sets the years for the fingerprint and the shelf;
  // ticking specs in the fingerprint re-weighs the balance and refills the shelf;
  // brand and price filters apply to every view.
  import * as d3 from 'd3';
  import BalanceScales from './BalanceScales.svelte';
  import Fingerprint from './Fingerprint.svelte';
  import Seg from './Seg.svelte';
  import { BRANDS, BRAND_COLOR, FEATURE, SPECS, SPEC_KEYS, fmtUSD, fmtPct, growth, periods, priceOf, featureScore } from '../lib/data.js';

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
    brands = [...BRANDS]; mode = 'nominal'; from = D.first; to = D.last; specs = [...SPEC_KEYS];
  }
  const g = $derived(growth(D, from, to, { brands, specs, real }));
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
</script>

<section class="chapter wrap" id="explore">
  <div class="chapter-head">
    <p class="kicker">Explore</p>
    <h2>See for yourself</h2>
    <p class="dek">All three views are linked. Choose the years, the brands and the specs that matter to you, and every chart updates together.</p>
  </div>

  <ol class="howto">
    <li><b>Drag across the scales</b> to choose a span of years.</li>
    <li><b>Tap a feature</b> in the fingerprint to stop counting it.</li>
    <li><b>Tap a phone</b> on the shelf to read its full spec sheet.</li>
  </ol>

  <div class="filters card">
    <div class="fgroup">
      <span class="flabel">Brands</span>
      {#each BRANDS as b}
        <button type="button" class="chip" aria-pressed={brands.includes(b)} onclick={() => toggleBrand(b)}><i class="sw" style="background:{BRAND_COLOR[b]}"></i>{b}</button>
      {/each}
    </div>
    <div class="fgroup">
      <span class="flabel">Prices</span>
      <Seg label="Prices" bind:value={mode} options={[{ value: 'nominal', label: 'Launch price' }, { value: 'real', label: `In ${D.cpiBase} dollars` }]} />
    </div>
    <button type="button" class="btn" onclick={reset}>Reset all</button>
  </div>

  <div class="card panel">
    <div class="chart-head">
      <p class="chart-title">1. Price against features, two years at a time</p>
      <p class="chart-sub">Selected {from} to {to}: prices <b>{fmtPct(g.pg)}</b>, features <b>{fmtPct(g.fg)}</b></p>
    </div>
    <BalanceScales {D} windows={P} {brands} {specs} {real} brushable bind:from bind:to />
  </div>

  <div class="duo">
    <div class="card panel">
      <div class="chart-head">
        <p class="chart-title">2. What grew, {from} to {to}</p>
        <p class="chart-sub">Ticked features count toward “features”</p>
      </div>
      <Fingerprint {D} {from} {to} {brands} {specs} ontoggle={toggleSpec} />
    </div>
    <div class="card panel">
      <div class="chart-head">
        <p class="chart-title">3. The {to} shelf</p>
        <p class="chart-sub">Fill = feature score (0–100 across all {D.phones.length} phones), counted specs only</p>
      </div>
      <div class="xshelf" style="grid-template-columns: repeat({Math.max(1, shelf.length)}, minmax(0, 1fr))">
        {#each shelf as s (s.p.id)}
          <button type="button" class="xph" aria-pressed={shownPhone === s} aria-label="{s.p.model}, {fmtUSD(s.price)}, feature score {Math.round(s.score)}{s.best ? ', best value' : ''}" onclick={() => (pinned = s.p.id)}>
            <span class="xstar" class:on={s.best}>★ Best value</span>
            <span class="xbody" style="border-color:{BRAND_COLOR[s.p.brand]}"><span style="height:{s.score}%"></span></span>
            <span class="xnote">Score {Math.round(s.score)}</span>
            <b>{s.p.model}</b>
            <span class="xnote">{fmtUSD(s.price)}</span>
          </button>
        {/each}
      </div>
      <div class="readout" aria-live="polite">
        {#if shownPhone}
          <p><b>{shownPhone.p.model}</b> ({shownPhone.p.brand}, {shownPhone.p.year}), feature score {Math.round(shownPhone.score)}: {SPECS.map((sp) => sp.fmt(shownPhone.p[sp.key])).join(', ')}.</p>
        {/if}
        <p class="note">The star marks the most feature score per dollar. Tap another phone to read its numbers.</p>
      </div>
    </div>
  </div>

  <div class="tablebar">
    <button type="button" class="btn" aria-expanded={table} onclick={() => (table = !table)}>{table ? 'Hide' : 'Show'} the data as a table ({rows.length} phones)</button>
  </div>
  {#if table}
    <div class="card tablewrap">
      <table>
        <thead><tr><th>Phone</th><th>Year</th><th>Launch price</th><th>In {D.cpiBase} $</th>{#each SPECS as s}<th>{s.short ?? s.label}</th>{/each}</tr></thead>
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
  .howto { display: flex; flex-wrap: wrap; gap: 10px 28px; padding: 0 0 0 20px; margin: 0 0 18px; font-size: 16px; color: var(--ink-2); }
  .filters { display: flex; flex-wrap: wrap; gap: 12px 28px; align-items: center; margin-bottom: 18px; padding: 14px 18px; }
  .fgroup { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .flabel { font-size: 14px; font-weight: 650; color: var(--muted); margin-right: 4px; }
  .panel { display: grid; gap: 12px; margin-bottom: 18px; }
  .duo { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 18px; }
  .duo .panel { margin-bottom: 0; align-content: start; }
  .xshelf { display: grid; gap: 10px; border-bottom: 8px solid #d5d9df; padding-bottom: 0; align-items: end; }
  .xph { font: inherit; color: var(--ink); background: none; border: 2px solid transparent; cursor: pointer; display: grid; justify-items: center; gap: 2px; padding: 4px; border-radius: 10px; font-size: 14px; text-align: center; line-height: 1.2; min-width: 0; }
  .xph:hover { background: var(--page); }
  .xph[aria-pressed='true'] { border-color: var(--ink); background: var(--page); }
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
</style>
