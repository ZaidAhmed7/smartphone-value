<script>
  // ZA4 Prices vs. Features Balance. One scale per time window: the orange dish holds price
  // growth, the blue dish holds feature growth, and the side that grew more sinks.
  // The years and both numbers sit under each scale in their own row of text, so nothing is
  // ever drawn on top of a scale. `onpick` makes every scale a button (story view);
  // `brushable` adds a drag-to-select brush across the scales (explore view).
  import * as d3 from 'd3';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { BRANDS, SPEC_KEYS, PRICE, FEATURE, fmtPct, growth } from '../lib/data.js';
  import { dur } from '../lib/motion.js';

  let {
    D,
    windows,
    brands = BRANDS,
    specs = SPEC_KEYS,
    real = false,
    selected = null, // index of the picked window (story view)
    onpick = null,
    brushable = false,
    from = $bindable(null),
    to = $bindable(null),
  } = $props();

  const stats = $derived(windows.map((wd) => ({ ...wd, ...growth(D, wd.start, wd.end, { brands, specs, real }) })));
  const angleOf = (s) => (Number.isFinite(s.fg) && Number.isFinite(s.pg) ? Math.max(-22, Math.min(22, (s.fg - s.pg) * 80)) : 0);
  const angles = new Tween([], { duration: dur(900), easing: cubicOut });
  let started = false;
  $effect(() => {
    const t = stats.map(angleOf);
    if (!started || t.length !== angles.current.length) { angles.set(t, { duration: started ? dur(900) : 0 }); started = true; }
    else angles.target = t;
  });

  // ---- geometry of one scale, drawn around x = 0 in its own column ----
  let w = $state(0);
  const n = $derived(windows.length);
  const colW = $derived(w / Math.max(1, n));
  const L = $derived(Math.min(colW * 0.37, 84));
  const stringL = $derived(Math.max(20, Math.min(38, colW * 0.22)));
  const dishR = $derived(Math.max(8, Math.min(19, colW * 0.12)));
  const drop = $derived(L * Math.sin((22 * Math.PI) / 180));
  const pivotY = $derived(drop + 10);
  const baseY = $derived(pivotY + drop + stringL + dishR + 12);
  const H = $derived(baseY + 8);

  function endPos(i, side) {
    const a = ((angles.current[i] ?? 0) * Math.PI) / 180;
    const sgn = side === 'l' ? -1 : 1;
    return [sgn * L * Math.cos(a), pivotY + sgn * L * Math.sin(a)];
  }
  const said = (s) => `${s.start} to ${s.end}: price ${fmtPct(s.pg)}, features ${fmtPct(s.fg)}`;

  // ---- brush (explore view) ----
  let brushG = $state();
  let dragging = false;
  let brush;
  function windowFor(sel) {
    const idx = stats.map((s, i) => i).filter((i) => colW * (i + 1) > sel[0] + 4 && colW * i < sel[1] - 4);
    const ids = idx.length ? idx : [Math.min(n - 1, Math.max(0, Math.floor((sel[0] + sel[1]) / 2 / colW)))];
    return [windows[ids[0]].start, windows[ids[ids.length - 1]].end];
  }
  $effect(() => {
    if (!brushable || !brushG || !w) return;
    brush = d3
      .brushX()
      .extent([[0, 0], [w, H]])
      .on('start', (e) => { if (e.sourceEvent) dragging = true; })
      .on('brush', (e) => {
        if (!e.sourceEvent || !e.selection) return;
        [from, to] = windowFor(e.selection);
      })
      .on('end', (e) => {
        if (!e.sourceEvent) return;
        dragging = false;
        [from, to] = e.selection ? windowFor(e.selection) : [windows[0].start, windows[n - 1].end];
      });
    const g = d3.select(brushG).call(brush);
    g.select('.selection').attr('fill', 'var(--feature)').attr('fill-opacity', 0.1).attr('stroke', 'var(--feature)').attr('stroke-width', 1.5);
    g.select('.overlay').attr('cursor', 'crosshair');
    return () => g.on('.brush', null);
  });
  // keep the brush rectangle on the chosen window
  $effect(() => {
    if (!brushable || !brushG || !brush || !w || dragging) return;
    const i0 = windows.findIndex((wd) => wd.start === from);
    const i1 = windows.findIndex((wd) => wd.end === to);
    if (i0 < 0 || i1 < 0) return;
    // The full range shows no rectangle, so a drag anywhere starts a new selection.
    if (i0 === 0 && i1 === n - 1) d3.select(brushG).call(brush.move, null);
    else d3.select(brushG).call(brush.move, [colW * i0 + 2, colW * (i1 + 1) - 2]);
  });
  const full = $derived(!brushable || (from === windows[0]?.start && to === windows[n - 1]?.end));
  const inWindow = (wd) => brushable && !full && wd.start >= from && wd.end <= to;
</script>

{#snippet scale(i)}
  {@const lp = endPos(i, 'l')}
  {@const rp = endPos(i, 'r')}
  <svg class="scale" viewBox="{-colW / 2} 0 {colW} {H}" width="100%" height={H} aria-hidden="true">
    <line x1="0" x2="0" y1={pivotY} y2={baseY} stroke="var(--axis)" stroke-width="3" />
    <line x1={-14} x2={14} y1={baseY} y2={baseY} stroke="var(--axis)" stroke-width="4" stroke-linecap="round" />
    {#each [[lp, PRICE], [rp, FEATURE]] as [p, color]}
      <line x1={p[0]} x2={p[0]} y1={p[1]} y2={p[1] + stringL} stroke="var(--ink-2)" stroke-width="1.2" />
      <path d="M{p[0] - dishR},{p[1] + stringL} A{dishR},{dishR} 0 0 0 {p[0] + dishR},{p[1] + stringL} Z" fill={color} />
    {/each}
    <line x1={lp[0]} y1={lp[1]} x2={rp[0]} y2={rp[1]} stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round" />
    <circle cx="0" cy={pivotY} r="4.5" fill="var(--ink)" />
  </svg>
{/snippet}

{#snippet numbers(s)}
  <span class="when">{colW < 60 ? `’${String(s.start).slice(2)}` : s.start}–{String(s.end).slice(2)}</span>
  <span class="val"><i class="sw" style="background:{PRICE}"></i>{fmtPct(s.pg)}</span>
  <span class="val"><i class="sw" style="background:{FEATURE}"></i>{fmtPct(s.fg)}</span>
{/snippet}

<div class="balance" bind:clientWidth={w}>
  {#if w && angles.current.length === n}
    <div class="cols" class:tight={colW < 60} style="grid-template-columns: repeat({n}, minmax(0, 1fr))" role={onpick ? 'group' : 'img'} aria-label="Balance scales comparing price growth with feature growth. {onpick ? '' : stats.map(said).join('. ')}">
      {#each stats as s, i}
        {#if onpick}
          <button type="button" class="col pick" aria-pressed={selected === i} aria-label={said(s)} onclick={() => onpick(i)}>
            {@render scale(i)}
            {@render numbers(s)}
          </button>
        {:else}
          <div class="col" class:in={inWindow(s)}>
            {@render scale(i)}
            {@render numbers(s)}
          </div>
        {/if}
      {/each}
    </div>
    {#if brushable}
      <svg class="brush" width={w} height={H} role="presentation"><g bind:this={brushG}></g></svg>
    {/if}
  {/if}
</div>

<style>
  .balance { position: relative; width: 100%; }
  .cols { display: grid; }
  .col { font: inherit; color: var(--ink); background: none; border: 2px solid transparent; border-radius: 12px; padding: 0 0 8px; margin: 0; min-width: 0; display: grid; justify-items: center; gap: 2px; text-align: center; }
  .pick { cursor: pointer; }
  .pick:hover { background: var(--page); }
  .pick[aria-pressed='true'] { border-color: var(--ink); background: var(--page); }
  .scale { display: block; max-width: 100%; }
  .when { font-size: 13px; font-weight: 700; line-height: 1.3; padding: 1px 4px; border-radius: 6px; white-space: nowrap; }
  .col.in .when { background: var(--feature-soft); }
  .val { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; font-size: 14px; font-weight: 650; line-height: 1.3; font-variant-numeric: tabular-nums; }
  .tight .when { font-size: 12.5px; padding: 1px 2px; }
  .tight .val { font-size: 12.5px; gap: 3px; }
  .tight .val :global(.sw) { width: 8px; height: 8px; }
  .brush { position: absolute; left: 0; top: 0; display: block; touch-action: pan-y; }
</style>
