<script>
  // ZA4 Prices vs. Features Balance. One scale per time window: the orange dish holds price
  // growth, the blue dish holds feature growth, and the side that grew more sinks.
  // Optional brush (explore view): drag across the scales to choose a window of years.
  import * as d3 from 'd3';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import Tooltip from './Tooltip.svelte';
  import { BRANDS, SPEC_KEYS, SPECS, PRICE, FEATURE, fmtUSD, fmtPct, fmtRatio, growth } from '../lib/data.js';
  import { dur } from '../lib/motion.js';

  let {
    D,
    windows,
    brands = BRANDS,
    specs = SPEC_KEYS,
    real = false,
    highlight = null, // index of the window in focus, or null for all
    big = false,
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

  let w = $state(0);
  const n = $derived(windows.length);
  const colW = $derived(w / Math.max(1, n));
  const L = $derived(big ? Math.min(colW * 0.32, 150) : Math.min(colW * 0.34, 80));
  const stringL = $derived(big ? 46 : Math.max(24, Math.min(36, colW * 0.2)));
  const dishR = $derived(big ? 28 : Math.max(9, Math.min(18, colW * 0.11)));
  const drop = $derived(L * Math.sin((22 * Math.PI) / 180));
  const pivotY = $derived(drop + (big ? 16 : 12));
  const labelsAll = $derived(colW >= 150);
  const dishBottom = $derived(pivotY + drop + stringL + dishR);
  const baseY = $derived(dishBottom + (big ? 56 : 46));
  const H = $derived(baseY + (big ? 34 : 30));

  function endPos(i, side) {
    const a = ((angles.current[i] ?? 0) * Math.PI) / 180;
    const sgn = side === 'l' ? -1 : 1;
    return [sgn * L * Math.cos(a), pivotY + sgn * L * Math.sin(a)];
  }
  const showLabels = (i) => (highlight === null ? labelsAll : i === highlight);

  // ---- tooltip ----
  let tip = $state({ show: false, x: 0, y: 0, s: null });
  function hover(event, i) {
    const r = event.currentTarget.ownerSVGElement?.getBoundingClientRect() ?? event.currentTarget.getBoundingClientRect();
    tip = { show: true, x: event.clientX - r.left, y: event.clientY - r.top, s: stats[i] };
  }

  // ---- brush ----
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
      .extent([[0, 0], [w, baseY + 4]])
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
    g.select('.selection').attr('fill', 'var(--feature)').attr('fill-opacity', 0.07).attr('stroke', 'none');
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
  const inWindow = (wd) => !brushable || (wd.start >= from && wd.end <= to);
</script>

<div class="balance" bind:clientWidth={w} style="position: relative; width: 100%">
  {#if w && angles.current.length === n}
    <svg viewBox="0 0 {w} {H}" width={w} height={H} role="img" aria-label="Balance scales comparing price growth with feature growth">
      {#each stats as s, i}
        {@const cx = colW * (i + 0.5)}
        {@const lp = endPos(i, 'l')}
        {@const rp = endPos(i, 'r')}
        {@const dim = (highlight !== null && highlight !== i) || !inWindow(s)}
        <g transform="translate({cx},0)" opacity={dim ? 0.28 : 1} style="transition: opacity .4s">
          <rect x={-colW / 2} y="0" width={colW} height={H} fill="transparent" role="presentation" onpointermove={(e) => hover(e, i)} onpointerleave={() => (tip = { ...tip, show: false })} />
          <line x1="0" x2="0" y1={pivotY} y2={baseY} stroke="var(--axis)" stroke-width="3" />
          <line x1={-16} x2={16} y1={baseY} y2={baseY} stroke="var(--axis)" stroke-width="4" stroke-linecap="round" />
          {#each [['l', lp, PRICE], ['r', rp, FEATURE]] as [side, p, color]}
            <line x1={p[0]} x2={p[0]} y1={p[1]} y2={p[1] + stringL} stroke="var(--ink-2)" stroke-width="1.2" />
            <path d="M{p[0] - dishR},{p[1] + stringL} A{dishR},{dishR} 0 0 0 {p[0] + dishR},{p[1] + stringL} Z" fill={color} />
            {#if showLabels(i)}
              <text x={p[0]} y={p[1] + stringL + dishR + (big ? 24 : 18)} text-anchor="middle" style="font-size:{big ? 15 : 12}px; fill: var(--muted)">{side === 'l' ? 'Price' : 'Features'}</text>
              <text x={p[0]} y={p[1] + stringL + dishR + (big ? 48 : 35)} text-anchor="middle" style="font-size:{big ? 26 : 16}px; font-weight: 750; fill: var(--ink); font-stretch: 90%">{fmtPct(side === 'l' ? s.pg : s.fg)}</text>
            {/if}
          {/each}
          <line x1={lp[0]} y1={lp[1]} x2={rp[0]} y2={rp[1]} stroke="var(--ink)" stroke-width={big ? 5 : 3.5} stroke-linecap="round" />
          <circle cx="0" cy={pivotY} r={big ? 6 : 4.5} fill="var(--ink)" />
          {#if !big}
            <text x="0" y={baseY + 22} text-anchor="middle" style="font-weight: 650; fill: var(--ink); font-size: 13px">{s.start}–{String(s.end).slice(2)}</text>
          {:else}
            <text x="0" y={baseY + 26} text-anchor="middle" style="font-weight: 650; fill: var(--ink); font-size: 15px">{s.start} to {s.end}</text>
          {/if}
        </g>
      {/each}
      {#if brushable}<g bind:this={brushG} role="presentation" onpointermove={(e) => { const i = Math.min(n - 1, Math.floor(d3.pointer(e)[0] / colW)); hover(e, i); }} onpointerleave={() => (tip = { ...tip, show: false })}></g>{/if}
    </svg>
    <Tooltip show={tip.show} x={tip.x} y={tip.y} width={w}>
      {#if tip.s && tip.s.A && tip.s.B}
        <div class="tip-h">{tip.s.start} to {tip.s.end}</div>
        <div>Average launch price {fmtUSD(tip.s.A.price)} → {fmtUSD(tip.s.B.price)} <b>{fmtPct(tip.s.pg)}</b></div>
        <div>Features <b>{fmtPct(tip.s.fg)}</b></div>
        <div class="tip-s">
          {SPECS.filter((sp) => specs.includes(sp.key)).map((sp) => `${sp.short ?? sp.label} ${fmtRatio(tip.s.ratio[sp.key])}`).join(', ')}
        </div>
        <div class="tip-s">{tip.s.fg > tip.s.pg ? 'Features grew faster.' : 'Prices grew faster.'}</div>
      {/if}
    </Tooltip>
  {/if}
</div>
