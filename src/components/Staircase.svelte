<script>
  // ZA2 Upgrade Staircase for one brand. Each new model is one step: the blue tread (sideways)
  // is how much its features grew over the model before, the orange riser (up or down) is the
  // change in launch price. Three dots carry a name: the first model, the last model and the
  // chosen one, so the direction of the stairs can be read without tapping. Each name sits
  // beside its dot, in a spot where it touches no step and no other dot. The chosen model is
  // also described in words under the chart by the parent.
  import * as d3 from 'd3';
  import { BRANDS, PRICE, FEATURE, fmtUSD, upgrades } from '../lib/data.js';

  let { D, brand, index = $bindable(0), onpick = null } = $props();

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
  const ci = $derived(Math.max(0, Math.min(index, ups.length - 1)));
  const cur = $derived(ups[ci]);

  // ---- names beside the first, the last and the chosen dot ----
  // A name is "Galaxy S6, 2015". On a narrow chart, or in a corner of the stairs too crowded for
  // the whole name, it is the year alone; the model for that year is in the sentence below.
  // Each name goes in the free spot nearest its dot: a spot where its box touches no step, no
  // dot and no other name, stays inside the plot, and is not clearly nearer to some other dot.
  // A name that has to sit a little way off is tied to its dot with a thin line that crosses nothing.
  const CH = 6.9; // width of one character at 12px, on the generous side so a wider font still fits
  const TIE = 16; // a name further than this from the edge of its dot gets a thin line to it
  const labels = $derived.by(() => {
    if (!w || !ups.length) return [];
    const at = ups.map((u) => ({ x: x(u.cum), y: y(u.p.price) }));
    // what a name must keep clear of: every step and every dot (the chosen dot has a ring round it)
    const steps = segs.map((s) => ({ x0: Math.min(s.x1, s.x2) - 4, x1: Math.max(s.x1, s.x2) + 4, y0: Math.min(s.y1, s.y2) - 4, y1: Math.max(s.y1, s.y2) + 4 }));
    const dots = at.map((d, i) => {
      const r = i === ci ? 15 : 8;
      return { x0: d.x - r, x1: d.x + r, y0: d.y - r, y1: d.y + r };
    });
    const overlap = (box, others) => {
      let a = 0;
      for (const o of others) {
        const ox = Math.min(box.x1, o.x1) - Math.max(box.x0, o.x0);
        const oy = Math.min(box.y1, o.y1) - Math.max(box.y0, o.y0);
        if (ox > 0 && oy > 0) a += ox * oy;
      }
      return a;
    };
    const out = [];
    // The best spot for one name. `strict` asks for a spot that is free in every sense above;
    // without it, the spot with the least overlap is returned, so a name is never dropped.
    const find = (i, t, strict) => {
      const tw = t.length * CH;
      const { x: cx, y: cy } = at[i];
      const r = i === ci ? 14 : 6.5; // the dot's own radius, where a tie line starts
      const names = out.map((o) => o.box);
      const ties = out.filter((o) => o.lead).map((o) => ({ x0: Math.min(o.lead.x1, o.lead.x2) - 2, x1: Math.max(o.lead.x1, o.lead.x2) + 2, y0: Math.min(o.lead.y1, o.lead.y2) - 2, y1: Math.max(o.lead.y1, o.lead.y2) + 2 }));
      const others = [...steps, ...dots, ...names, ...ties];
      // a tie may not run through another dot, a step or a name on its way
      const blockers = [...steps, ...dots.filter((_, k) => k !== i), ...names];
      const tieClear = (x1, y1, x2, y2) => {
        const n = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 2));
        for (let k = 1; k < n; k++) {
          const px = x1 + ((x2 - x1) * k) / n;
          const py = y1 + ((y2 - y1) * k) / n;
          if (blockers.some((q) => px > q.x0 && px < q.x1 && py > q.y0 && py < q.y1)) return false;
        }
        return true;
      };
      let pick = null;
      let best = Infinity;
      // every spot on a fine grid around the dot; (lx, ly) is the middle of the name
      for (let dy = -84; dy <= 84; dy += 1) {
        for (let dx = -tw - 48; dx <= tw + 48; dx += 4) {
          const lx = cx + dx;
          const ly = cy + dy;
          const box = { x0: lx - tw / 2 - 3, x1: lx + tw / 2 + 3, y0: ly - 8, y1: ly + 7 };
          if (box.x0 < mg.l + 2 || box.x1 > w - 2 || box.y0 < 2 || box.y1 > h - mg.b - 2) continue; // outside the plot
          // how far the name is from its dot: from the dot's middle to the nearest point of the box
          const nx = Math.max(box.x0, Math.min(cx, box.x1));
          const ny = Math.max(box.y0, Math.min(cy, box.y1));
          const far = Math.hypot(nx - cx, ny - cy);
          const area = overlap(box, others);
          let score;
          if (strict) {
            if (area > 0) continue;
            // it must read as its own dot's name: no other dot may be clearly nearer to it
            if (at.some((q, k) => k !== i && Math.hypot(Math.max(box.x0, Math.min(q.x, box.x1)) - q.x, Math.max(box.y0, Math.min(q.y, box.y1)) - q.y) + 8 < far)) continue;
            // a name that needs a tie is only as good as its tie
            if (far > r + TIE && !tieClear(cx + ((nx - cx) / far) * r, cy + ((ny - cy) / far) * r, nx, ny)) continue;
            // nearest wins; of two equally near, the one level with the dot or straight above or below it
            score = far + Math.min(Math.abs(dy), Math.abs(dx)) * 0.02;
          } else {
            score = area * 10 + far;
          }
          if (score < best) {
            best = score;
            pick = { t, x: lx, y: ly + 4, box, far, nx, ny, r, cx, cy };
          }
        }
      }
      return pick;
    };
    // The chosen model's name is placed first, so it gets the spot nearest its dot.
    for (const i of [...new Set([ci, 0, ups.length - 1])]) {
      const u = ups[i];
      const year = String(u.p.year);
      const full = w < 420 ? year : `${u.p.model}, ${year}`;
      const got = find(i, full, true) ?? (full !== year ? find(i, year, true) : null);
      const g = got ?? find(i, year, false);
      if (!g) continue;
      const lead = g.far > g.r + TIE ? { x1: g.cx + ((g.nx - g.cx) / g.far) * g.r, y1: g.cy + ((g.ny - g.cy) / g.far) * g.r, x2: g.nx, y2: g.ny } : null;
      out.push({ i, t: g.t, x: g.x, y: g.y, box: g.box, on: i === ci, clear: !!got, lead });
    }
    // drawn in a fixed order: the first model, the last, then the chosen one
    const order = [...new Set([0, ups.length - 1, ci])];
    out.sort((p, q) => order.indexOf(p.i) - order.indexOf(q.i));
    return out;
  });

  // A tap picks the nearest dot. Two models can sit a few pixels apart, and their tap areas
  // overlap, so going by "which area is on top" would make the earlier one impossible to reach.
  let svgEl = $state();
  function pick(e) {
    const [px, py] = d3.pointer(e, svgEl);
    const i = d3.leastIndex(ups, (u) => Math.hypot(x(u.cum) - px, y(u.p.price) - py));
    if (i >= 0) {
      index = i;
      onpick?.(i);
    }
  }
</script>

<div class="plot" bind:clientWidth={w}>
  {#if w && ups.length}
    <svg bind:this={svgEl} width={w} height={h} role="img" aria-label="Upgrade staircase for {brand}: {ups.length} models from {ups[0].p.model} ({fmtUSD(ups[0].p.price)}) to {ups.at(-1).p.model} ({fmtUSD(ups.at(-1).p.price)}).">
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
        {#if i !== ci}<circle cx={x(u.cum)} cy={y(u.p.price)} r="5.5" fill="var(--panel)" stroke="var(--ink)" stroke-width="2.2" />{/if}
      {/each}
      {#if cur}
        <circle cx={x(cur.cum)} cy={y(cur.p.price)} r="13" fill="none" stroke="var(--ink)" stroke-width="2" />
        <circle cx={x(cur.cum)} cy={y(cur.p.price)} r="7.5" fill="var(--ink)" stroke="#fff" stroke-width="2" />
      {/if}
      {#each labels as l (l.i)}
        {#if l.lead}<line class="tie" x1={l.lead.x1} y1={l.lead.y1} x2={l.lead.x2} y2={l.lead.y2} />{/if}
        <text class="dotname" class:on={l.on} data-clear={l.clear ? 'true' : 'false'} x={l.x} y={l.y} text-anchor="middle" aria-hidden="true">{l.t}</text>
      {/each}
      {#each ups as u, i}
        <circle class="hit" cx={x(u.cum)} cy={y(u.p.price)} r="15" fill="transparent" role="presentation" onpointerdown={pick} />
      {/each}
    </svg>
  {/if}
</div>

<style>
  .plot { width: 100%; }
  .plot svg { display: block; }
  .plot text { font-family: var(--font); }
  .hit { cursor: pointer; }
  /* a name beside a dot: full-strength text on a thin panel-coloured edge, so a gridline behind it never cuts through a letter */
  .dotname { font-size: 12px; font-weight: 650; fill: var(--ink); paint-order: stroke; stroke: var(--panel); stroke-width: 3.5px; stroke-linejoin: round; font-variant-numeric: tabular-nums; pointer-events: none; }
  .dotname.on { font-weight: 800; }
  .tie { stroke: var(--ink-2); stroke-width: 1; }
</style>
