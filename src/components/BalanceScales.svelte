<script>
  // ZA4 Prices vs. Features Balance. One scale per time window: the orange dish holds price
  // growth, the blue dish holds feature growth, and the side that grew more sinks.
  // The years and both numbers sit under each scale in their own row of text, so nothing is
  // ever drawn on top of a scale. `onpick` makes every scale a button (story view);
  // `brushable` adds a drag-to-select brush across the scales (explore view).
  import * as d3 from 'd3';
  import { untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { BRANDS, SPEC_KEYS, PRICE, FEATURE, groupFig, growth } from '../lib/data.js';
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
    onchoose = null, // explore view: called once the reader has finished choosing years
  } = $props();

  const stats = $derived(windows.map((wd) => ({ ...wd, ...growth(D, wd.start, wd.end, { brands, specs, real }) })));
  const angleOf = (s) => (Number.isFinite(s.fg) && Number.isFinite(s.pg) ? Math.max(-22, Math.min(22, (s.fg - s.pg) * 80)) : 0);
  const angles = new Tween([], { duration: dur(900), easing: cubicOut });
  let started = false;
  // Re-tilt the scales when the numbers change. The tween's own progress is read untracked:
  // otherwise every frame of the animation would start it again (and with reduced motion,
  // where the change is instant, the effect would call itself without end).
  $effect(() => {
    const t = stats.map(angleOf);
    untrack(() => {
      if (!started || t.length !== angles.current.length) { angles.set(t, { duration: started ? dur(900) : 0 }); started = true; }
      else angles.target = t;
    });
  });

  // ---- geometry of one scale, drawn around x = 0 in its own column ----
  let w = $state(0);
  let colsH = $state(0); // height of a whole column: the drawing and the numbers under it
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
  // The two numbers under a scale are one comparison, so they share one unit (see groupFig).
  // Under a scale there is room for one short number each: "+21%" and "+30%", or "1.12×" and "2×".
  const pairOf = (s) => groupFig([1 + s.pg, 1 + s.fg]);
  const said = (s) => `${s.start} to ${s.end}: price ${pairOf(s).label(1 + s.pg)}, features ${pairOf(s).label(1 + s.fg)}`;
  // tappable scales have an outline and a gap, which leaves less room for the labels
  const tight = $derived(colW < (onpick || brushable ? 70 : 60));
  const tiny = $derived(colW < 56);

  // ---- brush (explore view) ----
  let brushG = $state();
  let dragging = false;
  let brush;
  function windowFor(sel) {
    const idx = stats.map((s, i) => i).filter((i) => colW * (i + 1) > sel[0] + 4 && colW * i < sel[1] - 4);
    const ids = idx.length ? idx : [Math.min(n - 1, Math.max(0, Math.floor((sel[0] + sel[1]) / 2 / colW)))];
    return [windows[ids[0]].start, windows[ids[ids.length - 1]].end];
  }
  // Pick one scale. Picking the one scale that is already picked goes back to all the years.
  function pickWindow(i) {
    const one = !(from === windows[i].start && to === windows[i].end);
    [from, to] = one ? [windows[i].start, windows[i].end] : [windows[0].start, windows[n - 1].end];
    onchoose?.();
  }
  $effect(() => {
    if (!brushable || !brushG || !w) return;
    brush = d3
      .brushX()
      .extent([[0, 0], [w, colsH || H]])
      .on('start', (e) => { if (e.sourceEvent) dragging = true; })
      .on('brush', (e) => {
        if (!e.sourceEvent || !e.selection) return;
        [from, to] = windowFor(e.selection);
      })
      .on('end', (e) => {
        if (!e.sourceEvent) return;
        dragging = false;
        if (e.selection) {
          [from, to] = windowFor(e.selection);
          onchoose?.();
          return;
        }
        // No drag, just a tap: pick the scale under the pointer.
        const ev = e.sourceEvent.changedTouches?.[0] ?? e.sourceEvent;
        const px = ev.clientX - brushG.ownerSVGElement.getBoundingClientRect().left;
        if (Number.isFinite(px)) pickWindow(Math.min(n - 1, Math.max(0, Math.floor(px / colW))));
      });
    const g = d3.select(brushG).call(brush);
    g.select('.selection').attr('fill', 'var(--feature)').attr('fill-opacity', 0.07).attr('stroke', 'var(--feature)').attr('stroke-width', 2).attr('rx', 12);
    g.select('.overlay').attr('cursor', 'pointer');
    return () => g.on('.brush', null);
  });
  // keep the brush rectangle on the chosen window
  $effect(() => {
    void colsH; // the rectangle is as tall as the cards, so redraw it when their height changes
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
  <span class="when">{tight ? `’${String(s.start).slice(2)}` : s.start}–{String(s.end).slice(2)}</span>
  <span class="val"><i class="sw" style="background:{PRICE}"></i>{pairOf(s).short(1 + s.pg)}</span>
  <span class="val"><i class="sw" style="background:{FEATURE}"></i>{pairOf(s).short(1 + s.fg)}</span>
{/snippet}

<div class="balance" bind:clientWidth={w}>
  {#if w && angles.current.length === n}
    <div class="cols" class:picks={!!onpick} class:brushed={brushable} class:tight class:tiny bind:clientHeight={colsH} style="grid-template-columns: repeat({n}, minmax(0, 1fr))" role={onpick || brushable ? 'group' : 'img'} aria-label="Balance scales comparing price growth with feature growth. {onpick || brushable ? '' : stats.map(said).join('. ')}">
      {#each stats as s, i}
        {#if onpick}
          <button type="button" class="col pick" aria-pressed={selected === i} aria-label={said(s)} onclick={() => onpick(i)}>
            {@render scale(i)}
            {@render numbers(s)}
          </button>
        {:else if brushable}
          <!-- Pointers meet the brush layer above; these buttons give the keyboard the same choice. -->
          <button type="button" class="col" class:in={inWindow(s)} aria-pressed={inWindow(s)} aria-label="{said(s)}. Choose these two years." onclick={() => pickWindow(i)}>
            {@render scale(i)}
            {@render numbers(s)}
          </button>
        {:else}
          <div class="col">
            {@render scale(i)}
            {@render numbers(s)}
          </div>
        {/if}
      {/each}
    </div>
    {#if brushable}
      <svg class="brush" width={w} height={colsH || H} role="presentation"><g bind:this={brushG}></g></svg>
    {/if}
  {/if}
</div>

<style>
  .balance { position: relative; width: 100%; }
  .cols { display: grid; }
  .col { font: inherit; color: var(--ink); background: none; border: 2px solid transparent; border-radius: 12px; padding: 0 0 8px; margin: 0; min-width: 0; display: grid; justify-items: center; gap: 2px; text-align: center; }
  .cols.picks { gap: 4px; }
  .pick { cursor: pointer; border-color: var(--axis); background: var(--panel); }
  .pick:hover { border-color: var(--ink); background: var(--page); }
  .pick[aria-pressed='true'] { border-color: var(--ink); background: var(--page); box-shadow: inset 0 0 0 1px var(--ink); }
  .scale { display: block; max-width: 100%; }
  .when { font-size: 13px; font-weight: 700; line-height: 1.3; padding: 1px 4px; border-radius: 6px; white-space: nowrap; }
  /* explore view: the same outlined cards, kept on the brush's grid by a margin instead of a gap */
  .brushed .col { border-color: var(--axis); background: var(--panel); margin: 0 2px; cursor: pointer; }
  .brushed .col.in { border-color: var(--feature); }
  .col.in .when { background: var(--feature-soft); }
  .val { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; font-size: 14px; font-weight: 650; line-height: 1.3; font-variant-numeric: tabular-nums; }
  .tight .when { font-size: 12.5px; padding: 1px 2px; }
  .tight .val { font-size: 12.5px; gap: 3px; }
  .tight .val :global(.sw) { width: 8px; height: 8px; }
  .tiny .when { font-size: 11.5px; padding: 1px 0; letter-spacing: -0.01em; }
  .tiny .val { font-size: 11.5px; gap: 2px; }
  .tiny .val :global(.sw) { width: 7px; height: 7px; }
  .brush { position: absolute; left: 0; top: 0; display: block; touch-action: pan-y; }
</style>
