<script>
  // ZA2 Upgrade Staircase for one brand. Each new model is one step: the blue tread (sideways)
  // is how much its features grew over the model before, the orange riser (up or down) is the
  // change in launch price. The chart holds only axis labels; the chosen model is described
  // in words under it by the parent.
  import * as d3 from 'd3';
  import { BRANDS, PRICE, FEATURE, fmtUSD, upgrades } from '../lib/data.js';

  let { D, brand, index = $bindable(0) } = $props();

  const all = $derived(Object.fromEntries(BRANDS.map((b) => [b, upgrades(D, b)])));
  const ups = $derived(all[brand] ?? []);

  let w = $state(0);
  const h = $derived(w < 360 ? 240 : w < 480 ? 270 : 320);
  const mg = { t: 12, r: 18, b: 26, l: 52 };
  // the same axes for every brand, so staircases can be compared
  const maxCum = $derived(d3.max(BRANDS, (b) => d3.max(all[b], (u) => u.cum)));
  const x = $derived(d3.scaleLog([0.95, maxCum * 1.08], [mg.l, Math.max(mg.l + 60, w - mg.r)]));
  const yDom = $derived(d3.scaleLinear().domain([d3.min(D.phones, (p) => p.price) * 0.85, d3.max(D.phones, (p) => p.price) * 1.04]).nice(10).domain());
  const y = $derived(d3.scaleLinear(yDom, [h - mg.b, mg.t]));
  const xTicks = $derived([1, 1.5, 2, 3, 4, 6, 8].filter((t) => t <= maxCum * 1.08));
  const segs = $derived.by(() => {
    const out = [];
    for (let i = 1; i < ups.length; i++) {
      out.push({ kind: 'tread', x1: x(ups[i - 1].cum), x2: x(ups[i].cum), y1: y(ups[i - 1].p.price), y2: y(ups[i - 1].p.price) });
      out.push({ kind: 'riser', x1: x(ups[i].cum), x2: x(ups[i].cum), y1: y(ups[i - 1].p.price), y2: y(ups[i].p.price) });
    }
    return out;
  });
  const cur = $derived(ups[Math.min(index, ups.length - 1)]);
</script>

<div class="plot" bind:clientWidth={w}>
  {#if w && ups.length}
    <svg width={w} height={h} role="img" aria-label="Upgrade staircase for {brand}: {ups.length} models from {ups[0].p.model} ({fmtUSD(ups[0].p.price)}) to {ups.at(-1).p.model} ({fmtUSD(ups.at(-1).p.price)}).">
      {#each y.ticks(5) as t}
        <g class="tick"><line class="gridline" x1={mg.l} x2={w - mg.r} y1={y(t)} y2={y(t)} /><text x={mg.l - 8} y={y(t) + 4} text-anchor="end">{fmtUSD(t)}</text></g>
      {/each}
      {#each xTicks as t}
        <g class="tick"><line class="gridline" x1={x(t)} x2={x(t)} y1={mg.t} y2={h - mg.b} /><text x={x(t)} y={h - 7} text-anchor="middle">{t}×</text></g>
      {/each}
      <line class="axisline" x1={mg.l} x2={w - mg.r} y1={h - mg.b} y2={h - mg.b} />

      {#each segs as s}
        <line x1={s.x1} x2={s.x2} y1={s.y1} y2={s.y2} stroke={s.kind === 'tread' ? FEATURE : PRICE} stroke-width="5" stroke-linecap="round" />
      {/each}
      {#each ups as u, i}
        {#if i !== index}<circle cx={x(u.cum)} cy={y(u.p.price)} r="5.5" fill="var(--panel)" stroke="var(--ink)" stroke-width="2.2" />{/if}
      {/each}
      {#if cur}
        <circle cx={x(cur.cum)} cy={y(cur.p.price)} r="13" fill="none" stroke="var(--ink)" stroke-width="2" />
        <circle cx={x(cur.cum)} cy={y(cur.p.price)} r="7.5" fill="var(--ink)" stroke="#fff" stroke-width="2" />
      {/if}
      {#each ups as u, i}
        <circle class="hit" cx={x(u.cum)} cy={y(u.p.price)} r="15" fill="transparent" role="presentation" onpointerdown={() => (index = i)} />
      {/each}
    </svg>
  {/if}
</div>

<style>
  .plot { width: 100%; }
  .plot svg { display: block; }
  .plot text { font-family: var(--font); }
  .hit { cursor: pointer; }
</style>
