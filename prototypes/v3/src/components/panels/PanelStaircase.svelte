<script>
  // Part 4, the whole phone: the upgrade staircase for one brand, a sentence about the chosen
  // model, and a table of what a typical upgrade added.
  import * as d3 from 'd3';
  import Staircase from '../Staircase.svelte';
  import Answer from '../Answer.svelte';
  import { BRANDS, BRAND_COLOR, SPECS, PRICE, FEATURE, fmtUSD, fmtPct, spanOf, listAnd, numWord, upgrades, upgradeSummary } from '../../lib/data.js';

  let { D, brand = $bindable('Apple'), mi = $bindable(0) } = $props();

  const ups = $derived(upgrades(D, brand));
  const idx = $derived(Math.max(0, Math.min(mi, ups.length - 1)));
  const u = $derived(ups[idx]);
  const pc = (v) => `${Math.round(v * 100)}%`;

  const priceSaid = $derived(
    !u?.prev ? '' : u.dPrice === 0 ? `the same price as the ${u.prev.model}` : `${fmtUSD(Math.abs(u.dPrice))} ${u.dPrice > 0 ? 'more' : 'less'} than the ${u.prev.model}`
  );
  const gainSaid = $derived.by(() => {
    if (!u?.prev) return '';
    const g = Math.round(u.gain * 100);
    return g === 0 ? 'Its five features stayed about the same on average.' : `Its five features ${g > 0 ? 'grew' : 'shrank'} ${Math.abs(g)}% on average.`;
  });
  const changed = $derived(u?.prev ? SPECS.filter((s) => u.p[s.key] !== u.prev[s.key]).map((s) => `${s.noun} ${spanOf(s, u.prev[s.key], u.p[s.key])}`) : []);

  const summary = $derived(upgradeSummary(D));
  const small = $derived(d3.sum(summary, (s) => s.small));
  const total = $derived(d3.sum(summary, (s) => s.n));
</script>

<h3 class="panel-title">The upgrade staircase</h3>
<p class="guide">
  <b>How to read it:</b> each dot is one year’s model. A blue step to the right is how much its five features grew over the model before, and an orange step up or down is the change in launch
  price. Long flat steps are good upgrades.
</p>

<div class="controls">
  <div class="chips" role="group" aria-label="Brand">
    {#each BRANDS as b}
      <button type="button" class="chip" aria-pressed={brand === b} onclick={() => (brand = b)}><i class="sw" style="background:{BRAND_COLOR[b]}"></i>{b}</button>
    {/each}
  </div>
  <div class="legend">
    <span><i class="sw line" style="background:{FEATURE}"></i>Features grew</span>
    <span><i class="sw line" style="background:{PRICE}"></i>Price changed</span>
  </div>
</div>

<figure class="chart">
  <p class="axis-title">Launch price, U.S. dollars</p>
  <Staircase {D} {brand} bind:index={mi} />
  <p class="axis-title right">Features compared with {brand}’s {D.first} phone (1× = the same, 2× = double) →</p>
</figure>

<div class="yearbar">
  <button type="button" class="stepbtn" aria-label="Previous model" disabled={idx <= 0} onclick={() => (mi = idx - 1)}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
  </button>
  <p class="yearbar-title" aria-live="polite"><b>{u.p.model}</b> <span>{u.p.year}</span></p>
  <button type="button" class="stepbtn" aria-label="Next model" disabled={idx >= ups.length - 1} onclick={() => (mi = idx + 1)}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
  </button>
</div>

<div class="readout" aria-live="polite">
  {#if !u.prev}
    <p>The {u.p.model} launched in {u.p.year} at {fmtUSD(u.p.price)}. It is the first {brand} phone in the data, so the stairs start here.</p>
  {:else}
    <p>The {u.p.model} launched in {u.p.year} at {fmtUSD(u.p.price)}, {priceSaid}. {gainSaid}</p>
    <p>{changed.length ? `What changed: ${changed.join('; ')}.` : 'None of the five features changed.'}</p>
  {/if}
</div>

<div class="tablewrap">
<table class="sum">
  <caption>What a typical upgrade added to the five features, {D.first} to {D.last}</caption>
  <thead>
    <tr><th scope="col">Brand</th><th scope="col" class="num">After one year</th><th scope="col" class="num">After two years</th><th scope="col" class="num">Yearly upgrades under 5%</th></tr>
  </thead>
  <tbody>
    {#each summary as s (s.brand)}
      <tr class:sel={s.brand === brand}>
        <th scope="row"><span class="b"><i class="sw" style="background:{BRAND_COLOR[s.brand]}"></i>{s.brand}</span></th>
        <td class="num">{fmtPct(s.one)}</td>
        <td class="num">{fmtPct(s.two)}</td>
        <td class="num">{s.small} of {s.n}</td>
      </tr>
    {/each}
  </tbody>
</table>
</div>
<p class="note">Typical means the median upgrade: half were bigger and half were smaller.</p>

<Answer>
  <p>
    <b>Usually not.</b> Across the {numWord(BRANDS.length)} brands, {small} of {total} yearly upgrades added less than 5% to the five features. Waiting two years typically added
    {pc(d3.min(summary, (s) => s.two))} to {pc(d3.max(summary, (s) => s.two))}, depending on the brand.
  </p>
  <p>So the question is less when to buy than which phone to buy.</p>
</Answer>

<style>
  .controls { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; justify-content: space-between; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chart { margin: 0; display: grid; gap: 4px; }
  .axis-title.right { text-align: right; }
  .yearbar { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; border-top: 1px solid var(--rule); padding-top: 14px; }
  .yearbar-title { text-align: center; font-size: 15px; color: var(--ink-2); line-height: 1.25; }
  .yearbar-title b { font-weight: 820; font-size: 19px; color: var(--ink); }
  .tablewrap { overflow-x: auto; }
  .sum { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
  .sum caption { text-align: left; font-weight: 700; font-size: 16px; padding-bottom: 6px; }
  .sum th, .sum td { padding: 8px 8px; border-bottom: 1px solid var(--grid); text-align: left; vertical-align: middle; }
  .sum thead th { font-size: 13px; font-weight: 650; color: var(--muted); line-height: 1.25; }
  .sum tbody th { font-weight: 400; }
  .sum .num { text-align: right; }
  .b { display: flex; align-items: center; gap: 7px; font-weight: 700; }
  tr.sel th, tr.sel td { background: var(--page); }
  tr.sel th { box-shadow: inset 4px 0 0 var(--ink); }
  tr.sel td { font-weight: 750; }
  @media (max-width: 400px) {
    .sum { font-size: 14px; }
    .sum th, .sum td { padding: 8px 4px; }
    .sum thead th { font-size: 12px; }
  }
</style>
