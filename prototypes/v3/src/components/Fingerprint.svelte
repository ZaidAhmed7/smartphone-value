<script>
  // ZA5 Feature Fingerprint: one ridge per feature, thicker where that feature grew more
  // between `from` and `to`. The name, the growth and the before/after values sit beside each
  // ridge as ordinary text at full contrast; nothing here is ever faded or clipped.
  //   ontoggle : rows become checkboxes that choose which features count (explore view)
  //   onopen   : rows become buttons that open a feature (story view)
  //   pricerow : adds the price as an orange ridge to compare against
  import * as d3 from 'd3';
  import { BRANDS, SPECS, SPEC_KEYS, PRICE, FEATURE, PRICE_MEASURE, fmtRatio, growth, spanOf } from '../lib/data.js';

  let { D, from, to, brands = BRANDS, specs = SPEC_KEYS, real = false, ontoggle = null, onopen = null, pricerow = false } = $props();

  const g = $derived(growth(D, from, to, { brands, real }));
  const rows = $derived([
    ...SPECS.map((s) => ({ ...s, color: FEATURE, r: g.ratio[s.key], on: specs.includes(s.key), a: g.A?.[s.key], b: g.B?.[s.key] })),
    ...(pricerow && g.A && g.B ? [{ ...PRICE_MEASURE, color: PRICE, r: g.B.price / g.A.price, on: true, a: g.A.price, b: g.B.price, ref: true }] : []),
  ]);

  let w = $state(0);
  const narrow = $derived(w < 460);
  const rowH = $derived(narrow ? 56 : 62);
  const textW = $derived(narrow ? 128 : 190);
  const sideW = $derived((ontoggle ? 28 : 0) + (onopen ? 48 : 0));
  const ridgeW = $derived(Math.max(64, w - textW - sideW - (narrow ? 26 : 38)));
  const thick = d3.scaleSqrt([0, 7], [3, 26]).clamp(true);
  const widthOf = (row) => (!row.on ? 2 : Number.isFinite(row.r) && row.r > 1 ? thick(row.r - 1) : 2.5);
  function ridge(i) {
    const cy = rowH * 0.62;
    const x0 = 14 + (i % 2) * 5;
    const x1 = ridgeW - 14 - ((i + 1) % 2) * 6;
    const len = x1 - x0;
    const lift = rowH * 0.32;
    return `M${x0},${cy + 6} C${x0 + len * 0.28},${cy - lift} ${x0 + len * 0.7},${cy - lift - 4} ${x1},${cy + 3}`;
  }
  const said = (row) => `${row.name}: ${fmtRatio(row.r)}, ${spanOf(row, row.a, row.b)}`;
</script>

{#snippet content(row, i)}
  <svg class="ridge" width={ridgeW} height={rowH} viewBox="0 0 {ridgeW} {rowH}" aria-hidden="true">
    <path d={ridge(i)} fill="none" stroke={row.on ? row.color : 'var(--axis)'} stroke-width={widthOf(row)} stroke-linecap="round" stroke-dasharray={row.on ? null : '4 7'} style="transition: stroke-width .5s, stroke .3s" />
  </svg>
  {#if ontoggle}
    <span class="box" class:checked={row.on} aria-hidden="true">
      {#if row.on}<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>{/if}
    </span>
  {/if}
  <span class="text" class:off={!row.on}>
    <span class="top"><span class="name">{row.part}</span> <span class="val">{row.on ? fmtRatio(row.r) : 'not counted'}</span></span>
    {#if row.on && Number.isFinite(row.a)}<span class="sub">{spanOf(row, row.a, row.b)}</span>{/if}
    {#if row.ref}<span class="sub">shown for comparison</span>{/if}
  </span>
  {#if onopen}<span class="pill">Tap</span>{/if}
{/snippet}

<div class="fp" bind:clientWidth={w}>
  {#if w}
    {#each rows as row, i (row.key)}
      {#if ontoggle && !row.ref}
        <button type="button" class="row act" aria-pressed={row.on} aria-label="{said(row)}. {row.on ? 'Counted. Press to stop counting it.' : 'Not counted. Press to count it.'}" onclick={() => ontoggle(row.key)}>
          {@render content(row, i)}
        </button>
      {:else if onopen}
        <button type="button" class="row act" class:ref={row.ref} aria-label="{said(row)}. Open the brand comparison." onclick={() => onopen(row.key)}>
          {@render content(row, i)}
        </button>
      {:else}
        <div class="row" class:ref={row.ref} role="img" aria-label={said(row)}>
          {@render content(row, i)}
        </div>
      {/if}
    {/each}
  {/if}
</div>

<style>
  .fp { width: 100%; display: grid; gap: 2px; }
  .row { font: inherit; color: var(--ink); background: none; border: 2px solid transparent; border-radius: 12px; margin: 0; padding: 0 6px 0 0; width: 100%; display: flex; align-items: center; gap: 8px; text-align: left; }
  .row.ref { border-top: 1px solid var(--rule); border-radius: 0 0 12px 12px; margin-top: 4px; padding-top: 4px; }
  .act { cursor: pointer; }
  .act:hover { background: var(--page); border-color: var(--axis); }
  .ridge { display: block; flex: none; }
  .box { flex: none; width: 20px; height: 20px; border-radius: 5px; border: 2px solid var(--ink-2); background: var(--panel); display: grid; place-items: center; }
  .box.checked { background: var(--feature); border-color: var(--feature); }
  .text { flex: 1 1 auto; min-width: 0; display: grid; gap: 1px; }
  .top { font-size: 15px; line-height: 1.25; }
  .name { font-weight: 650; }
  .val { font-weight: 800; font-size: 17px; font-variant-numeric: tabular-nums; }
  .sub { font-size: 13px; line-height: 1.3; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .text.off .name, .text.off .val { color: var(--muted); font-weight: 600; font-size: 15px; }
</style>
