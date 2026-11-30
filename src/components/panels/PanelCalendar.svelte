<script>
  // Part 4, one part of the phone: an upgrade calendar. One square per new model, compared
  // with the model its brand sold the year before: did this part go up, go down or stay put?
  import * as d3 from 'd3';
  import Answer from '../Answer.svelte';
  import Hint from '../Hint.svelte';
  import Flash from '../Flash.svelte';
  import { tick } from 'svelte';
  import { BRANDS, BRAND_COLOR, measureByKey, changes, numWord } from '../../lib/data.js';
  import { showResult } from '../../lib/motion.js';

  let { D, measure, brand = $bindable('Apple'), mi = $bindable(0) } = $props();

  const m = $derived(measureByKey[measure]);
  const isPrice = $derived(measure === 'price');
  const years = $derived(D.years.slice(1));
  const rows = $derived(
    BRANDS.map((b) => {
      const cells = changes(D, b, measure);
      return { brand: b, cells, up: cells.filter((c) => c.dir > 0).length, down: cells.filter((c) => c.dir < 0).length, same: cells.filter((c) => c.dir === 0).length };
    })
  );
  const up = $derived(d3.sum(rows, (r) => r.up));
  const down = $derived(d3.sum(rows, (r) => r.down));
  const same = $derived(d3.sum(rows, (r) => r.same));
  const total = $derived(up + down + same);
  // the chosen square: model `mi` of `brand` (model 0 has no earlier model to compare with)
  const cur = $derived(mi > 0 ? (rows.find((r) => r.brand === brand)?.cells[mi - 1] ?? null) : null);
  const word = (dir) => (dir > 0 ? 'went up' : dir < 0 ? 'went down' : 'did not change');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  let readoutEl = $state();
  async function choose(b, i) {
    brand = b;
    mi = i + 1;
    await tick();
    showResult(readoutEl);
  }
</script>

<h3 class="panel-title">{isPrice ? 'When did the price change?' : `When did ${m.noun} change?`}</h3>
<p class="guide">
  <b>How to read it:</b> each square is one new model, compared with the model the same brand sold the year before. <b>{m.name}</b>{m.unitTail}: {m.what}
</p>

<div class="legend">
  <span><span class="cell up" class:price={isPrice} aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12"><path d="M6 2l4.5 8h-9z" fill="currentColor" /></svg></span>Went up</span>
  <span><span class="cell down" aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12"><path d="M6 10l4.5-8h-9z" fill="currentColor" /></svg></span>Went down</span>
  <span><span class="cell same" aria-hidden="true"><svg viewBox="0 0 12 12" width="12" height="12"><path d="M3 6h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg></span>No change</span>
</div>

<Hint>Tap a square to compare that model with the one before it.</Hint>
<div class="cal">
  <div class="years" aria-hidden="true">
    {#each years as yr}<span>’{String(yr).slice(2)}</span>{/each}
  </div>
  {#each rows as r (r.brand)}
    <div class="cal-row">
      <p class="cal-brand">
        <span class="b"><i class="sw" style="background:{BRAND_COLOR[r.brand]}"></i>{r.brand}</span>
        <span class="count">up in {r.up} of {r.cells.length}{r.down ? `, down in ${r.down}` : ''}</span>
      </p>
      <div class="cells">
        {#each r.cells as c, i (c.p.id)}
          <button
            type="button"
            class="cell {c.dir > 0 ? 'up' : c.dir < 0 ? 'down' : 'same'}"
            class:price={isPrice}
            aria-pressed={cur === c}
            aria-label="{c.p.model}, {c.p.year}: {m.noun} {word(c.dir)}"
            onclick={() => choose(r.brand, i)}
          >
            {#if c.dir > 0}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 2l4.5 8h-9z" fill="currentColor" /></svg>
            {:else if c.dir < 0}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 10l4.5-8h-9z" fill="currentColor" /></svg>
            {:else}
              <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 6h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
            {/if}
          </button>
        {/each}
      </div>
    </div>
  {/each}
</div>

<div class="readout" aria-live="polite" bind:this={readoutEl}>
  {#if cur}
    <Flash on={cur.p.id}>
      <b>{cur.p.model} ({cur.p.year}):</b>
      {#if cur.dir === 0}
        {m.noun} stayed at {m.fmt(cur.b)}, the same as the {cur.prev.model}.
      {:else}
        {m.noun} went from {m.fmt(cur.a)} on the {cur.prev.model} to {m.fmt(cur.b)}.
      {/if}
    </Flash>
  {:else}
    <p>No square is picked yet.</p>
  {/if}
</div>

<Answer>
  <p>
    <b>Across the {numWord(BRANDS.length)} brands, {m.noun} went up in {up} of {total} yearly upgrades</b>, stayed the same in {same}{down ? ` and went down in ${down}` : ''}.
    {#if same > total / 2}Most years, a new model had the same {isPrice ? 'launch price' : m.noun} as the one before it.{/if}
  </p>
</Answer>

<style>
  .legend .cell { width: 22px; height: 22px; border-radius: 6px; }
  .cal { display: grid; gap: 10px; max-width: 620px; }
  .years, .cells { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; }
  .years span { text-align: center; font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .cal-row { display: grid; gap: 4px; }
  .cal-brand { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 12px; font-size: 15px; }
  .b { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; }
  .count { font-size: 13px; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .cell { display: grid; place-items: center; padding: 0; margin: 0; min-width: 0; height: 34px; border-radius: 8px; border: 2px solid transparent; font: inherit; }
  button.cell { cursor: pointer; }
  .cell.up { background: var(--feature); border-color: var(--feature); color: #fff; }
  .cell.up.price { background: var(--price); border-color: var(--price); color: #fff; }
  .cell.down { background: var(--panel); border-color: var(--ink); color: var(--ink); }
  .cell.same { background: var(--page); border-color: var(--rule); color: var(--muted); }
  button.cell:hover { border-color: var(--ink); }
  button.cell[aria-pressed='true'] { outline: 3px solid var(--ink); outline-offset: 2px; }
  @media (max-width: 520px) { button.cell { height: 42px; } }
</style>
