<script>
  // ZA5 Feature Fingerprint: one ridge per spec, thicker where that spec grew more
  // between `from` and `to`. Each row is a toggle: click it to stop counting that spec.
  import * as d3 from 'd3';
  import { BRANDS, SPECS, SPEC_KEYS, FEATURE, fmtRatio, growth } from '../lib/data.js';

  let { D, from, to, brands = BRANDS, specs = SPEC_KEYS, highlight = null, ontoggle = null } = $props();

  const g = $derived(growth(D, from, to, { brands }));
  const rows = $derived(SPECS.map((s) => ({ ...s, r: g.ratio[s.key], on: specs.includes(s.key), a: g.A?.[s.key], b: g.B?.[s.key] })));

  let w = $state(0);
  const rowH = $derived(w < 480 ? 52 : 62);
  const H = $derived(rowH * SPECS.length + 8);
  const labelW = $derived(Math.min(250, Math.max(170, w * 0.44)));
  const ridgeW = $derived(Math.max(80, w - labelW - 18));
  const thick = d3.scaleSqrt([0, 7], [3, 26]).clamp(true);
  const widthOf = (row) => (!row.on ? 2 : Number.isFinite(row.r) && row.r > 1 ? thick(row.r - 1) : 2.5);
  function ridge(i) {
    const cy = rowH * i + rowH * 0.62;
    const x0 = 10 + (i % 2) * 6;
    const x1 = ridgeW - 6 - ((i + 1) % 2) * 8;
    const L = x1 - x0;
    const lift = rowH * 0.32;
    return `M${x0},${cy + 6} C${x0 + L * 0.28},${cy - lift} ${x0 + L * 0.7},${cy - lift - 4} ${x1},${cy + 3}`;
  }
  const dim = (row) => highlight !== null && !highlight.includes(row.key);
  function key(e, k) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ontoggle?.(k); }
  }
</script>

{#snippet content(row, i)}
  <rect class="fp-hit" x="0" y={rowH * i + 2} width={w} height={rowH - 4} rx="10" />
  <path d={ridge(i)} fill="none" stroke={row.on ? FEATURE : 'var(--axis)'} stroke-width={widthOf(row)} stroke-linecap="round" stroke-dasharray={row.on ? null : '4 7'} style="transition: stroke-width .5s, stroke .3s" />
  <g transform="translate({ridgeW + 16},{rowH * i + rowH / 2})">
    {#if ontoggle}
      <rect x="0" y="-9" width="18" height="18" rx="4" fill={row.on ? FEATURE : 'var(--panel)'} stroke={row.on ? FEATURE : 'var(--ink-2)'} stroke-width="1.6" />
      {#if row.on}<path d="M4,0.5 l3.5,3.5 l6.5,-7" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />{/if}
    {/if}
    <text x={ontoggle ? 28 : 0} y="-4" style="font-size: 15px; font-weight: 650; fill: {row.on ? 'var(--ink)' : 'var(--muted)'}">{row.short ?? row.label} <tspan style="font-weight: 800; font-size: 17px">{row.on ? fmtRatio(row.r) : 'not counted'}</tspan></text>
    {#if row.on && Number.isFinite(row.a)}
      <text x={ontoggle ? 28 : 0} y="15" style="font-size: 13px; fill: var(--muted)">{row.fmt(row.a)} → {row.fmt(row.b)}</text>
    {/if}
  </g>
{/snippet}

<div class="fp" bind:clientWidth={w}>
  {#if w}
    <svg viewBox="0 0 {w} {H}" width={w} height={H} role="group" aria-label="Feature fingerprint, {from} to {to}">
      {#each rows as row, i}
        {#if ontoggle}
          <g
            class="fp-row clickable"
            opacity={dim(row) ? 0.22 : 1}
            style="transition: opacity .4s"
            role="button"
            tabindex="0"
            aria-pressed={row.on}
            aria-label="{row.label}: {fmtRatio(row.r)}{row.on ? ', counted. Press to stop counting it.' : ', not counted. Press to count it.'}"
            onclick={() => ontoggle(row.key)}
            onkeydown={(e) => key(e, row.key)}
          >
            {@render content(row, i)}
          </g>
        {:else}
          <g class="fp-row" opacity={dim(row) ? 0.22 : 1} style="transition: opacity .4s" role="img" aria-label="{row.label}: {fmtRatio(row.r)}">
            {@render content(row, i)}
          </g>
        {/if}
      {/each}
    </svg>
  {/if}
</div>

<style>
  .fp-hit { fill: transparent; }
  .fp-row.clickable { cursor: pointer; }
  .fp-row.clickable:hover .fp-hit { fill: var(--page); }
  .fp-row:focus-visible { outline: none; }
  .fp-row:focus-visible .fp-hit { fill: var(--feature-soft); stroke: var(--feature); stroke-width: 2; }
</style>
