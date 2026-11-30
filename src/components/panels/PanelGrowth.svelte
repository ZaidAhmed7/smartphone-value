<script>
  // Part 2, one part of the phone: what it is, then how much it grew compared with the price.
  // Both lines share one axis (change since the first year), so they can be compared directly.
  import * as d3 from 'd3';
  import Answer from '../Answer.svelte';
  import PartIcon from '../PartIcon.svelte';
  import Trace from '../Trace.svelte';
  import AvgSpan from '../AvgSpan.svelte';
  import { BRANDS, PRICE, FEATURE, measureByKey, PRICE_MEASURE, avgSeries, fmtPct, fmtRatio, fmtUSD, avgSpan, numWord, groupFig } from '../../lib/data.js';

  let { D, measure } = $props();
  const m = $derived(measureByKey[measure]);
  const isPrice = $derived(measure === 'price');

  const price = $derived(avgSeries(D, 'price'));
  const priceReal = $derived(avgSeries(D, 'price', { real: true }));
  const feat = $derived(isPrice ? price : avgSeries(D, measure));
  const idx = (s) => s.map((d) => ({ year: d.year, v: d.v / s[0].v - 1 }));
  // each line keeps the measure and the two averages its growth figure comes from
  const mk = (id, label, short, color, dash, s, mm) => ({ id, label, short, color, dash, pts: idx(s), g: s.at(-1).v / s[0].v - 1, mm, a: s[0].v, b: s.at(-1).v });
  const span = (mm, s) => avgSpan(mm, s[0].v, s.at(-1).v, D.first, D.last);
  const lines = $derived(
    isPrice
      ? [
          mk('price', 'Launch price in launch-year dollars', 'Launch-year $', PRICE, null, price, PRICE_MEASURE),
          mk('real', `Launch price in ${D.cpiBase} dollars`, `${D.cpiBase} $`, PRICE, '1 7', priceReal, PRICE_MEASURE),
        ]
      : [
          mk('feat', m.name, m.part, FEATURE, null, feat, m),
          mk('price', 'Launch price', 'Price', PRICE, null, price, PRICE_MEASURE),
        ]
  );
  const fg = $derived(lines[0].g);
  const pg = $derived(price.at(-1).v / price[0].v - 1);
  const pgReal = $derived(priceReal.at(-1).v / priceReal[0].v - 1);
  const inflation = $derived(D.cpi.get(D.cpiBase) / D.cpi.get(D.first) - 1);
  const pc = (v) => `${Math.round(v * 100)}%`;
  // The chart's axis is a percent change. A feature that at least doubled is written "8×" on this
  // page, so the axis title says which percent that is: "+700% is the same as 8×".
  const bridge = $derived(lines.filter((l) => l.g >= 1).map((l) => `${fmtPct(l.g)} is the same as ${fmtRatio(1 + l.g)}`));
  // The two figures under the chart are read side by side, so they share one unit: "8×" beside
  // "1.55× (+55%)", or "+69%" beside "+55%" when neither doubled.
  const fig = $derived(groupFig(lines.map((l) => 1 + l.g)));
  // A feature can end the ten years ahead of the price and still have been behind it for part of
  // them (the chart shows the lines crossing). If the price was ahead in every year up to some
  // year, the takeaway says which year, so "grew more" is not read as "was always ahead".
  const aheadUntil = $derived.by(() => {
    if (isPrice) return null;
    const f = lines[0].pts;
    const p = lines[1].pts;
    const ahead = f.map((d, i) => i > 0 && p[i].v > d.v);
    const last = ahead.lastIndexOf(true);
    if (last < 1 || last === f.length - 1) return null;
    return ahead.slice(1, last + 1).every(Boolean) ? f[last].year : null;
  });

  // ---- chart ----
  let w = $state(0);
  const h = $derived(w < 360 ? 200 : w < 480 ? 220 : 260);
  const endLabels = $derived(w >= 480);
  // room on the right for the line-end labels: measured from the rendered text, so it is right
  // for whatever font the browser ends up using
  let endEls = $state([]);
  let labelW = $state(0);
  function measureLabels() {
    const ws = endEls.filter(Boolean).map((el) => el.getComputedTextLength());
    if (ws.length) labelW = Math.ceil(Math.max(...ws));
  }
  $effect(() => {
    void lines;
    void w;
    void endEls.length;
    measureLabels();
    document.fonts?.ready.then(measureLabels);
  });
  const mg = $derived({ t: 12, r: endLabels ? 12 + (labelW || 7.6 * Math.max(...lines.map((l) => l.short.length))) + 6 : 14, b: 26, l: 54 });
  const x = $derived(d3.scaleLinear([D.first, D.last], [mg.l + 6, Math.max(mg.l + 60, w - mg.r)]));
  const yDom = $derived.by(() => {
    const all = lines.flatMap((l) => l.pts.map((d) => d.v));
    const lo = d3.min(all);
    const top = d3.scaleLinear().domain([0, Math.max(d3.max(all), 0.05)]).nice(4).domain()[1];
    const step = d3.tickStep(0, top, 4);
    // A line that dips a little under zero (megapixels fell 2% before they rose) gets a little
    // room under the zero line. A whole step below zero is added only when a line really goes
    // there, so a 2% dip does not put "−100%" on the axis.
    const bottom = lo >= 0 ? 0 : lo > -step / 4 ? lo - (top - lo) * 0.04 : -Math.ceil(-lo / step) * step;
    return [bottom, top];
  });
  const y = $derived(d3.scaleLinear(yDom, [h - mg.b, mg.t]));
  const yTicks = $derived(y.ticks(4));
  const tickText = (t) => (t === 0 ? '0%' : d3.format('+.0%')(t));
  const path = $derived(d3.line().x((d) => x(d.year)).y((d) => y(d.v)));
  const shortYears = $derived(w < 560);
  const pitch = $derived((x(D.last) - x(D.first)) / Math.max(1, D.years.length - 1));
  // end labels, nudged apart so they never touch
  const ends = $derived.by(() => {
    const e = lines.map((l) => ({ l, y0: y(l.pts.at(-1).v) })).sort((a, b) => a.y0 - b.y0);
    e.forEach((d, i) => (d.y = i === 0 ? d.y0 : Math.max(d.y0, e[i - 1].y + 18)));
    const over = e.at(-1).y - (h - mg.b - 2);
    if (over > 0) e.forEach((d) => (d.y -= over));
    return e;
  });
</script>

<h3 class="panel-title">{isPrice ? 'The price tag: how much did it grow?' : `${m.name}: did it grow more than the price?`}</h3>

<div class="defcard">
  <span class="def-icon" class:price={isPrice}><PartIcon name={measure} /></span>
  <div class="def-text">
    <p class="def-name">{m.name} <span>{m.measured}</span></p>
    <p><b>What it is:</b> {m.what}</p>
    <p><b>Higher or lower:</b> {m.higher}</p>
  </div>
</div>

<figure class="chart">
  <div class="legend">
    {#each lines as l}
      <span>
        <svg width="26" height="10" aria-hidden="true"><line x1="2" x2="24" y1="5" y2="5" stroke={l.color} stroke-width="3.5" stroke-linecap="round" stroke-dasharray={l.dash} /></svg>
        {l.label}
      </span>
    {/each}
  </div>
  <p class="axis-title">Change in the average flagship since {D.first}{bridge.length ? `. ${bridge.join(', ')}.` : ''}</p>
  <div class="plot" bind:clientWidth={w}>
    {#if w}
      <svg width={w} height={h} role="img" aria-label="Line chart, {D.first} to {D.last}: {lines.map((l) => `${l.label} ${fig.label(1 + l.g)}`).join(', ')}.">
        {#each yTicks as t}
          <g class="tick">
            <line class="gridline" class:zero={t === 0} x1={mg.l} x2={w - mg.r} y1={y(t)} y2={y(t)} />
            <text x={mg.l - 8} y={y(t) + 4} text-anchor="end">{tickText(t)}</text>
          </g>
        {/each}
        {#each D.years as yr, i}
          {#if pitch >= 23 || i % 2 === 0}
            <g class="tick"><text x={x(yr)} y={h - 7} text-anchor="middle">{shortYears ? `’${String(yr).slice(2)}` : yr}</text></g>
          {/if}
        {/each}
        {#each [...lines].reverse() as l}
          <path d={path(l.pts)} fill="none" stroke={l.color} stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray={l.dash} />
          <circle cx={x(D.last)} cy={y(l.pts.at(-1).v)} r="5" fill={l.color} stroke="#fff" stroke-width="2" />
        {/each}
        {#if endLabels}
          {#each ends as e, i}
            <text class="end" bind:this={endEls[i]} x={x(D.last) + 12} y={e.y + 4.5}>{e.l.short}</text>
          {/each}
        {/if}
      </svg>
    {/if}
  </div>
</figure>

<div class="stats">
  {#each lines as l}
    {@const p = fig.parts(1 + l.g)}
    <div class="stat">
      <span class="stat-label">
        <svg width="26" height="10" aria-hidden="true"><line x1="2" x2="24" y1="5" y2="5" stroke={l.color} stroke-width="3.5" stroke-linecap="round" stroke-dasharray={l.dash} /></svg>
        {l.label}
      </span>
      <span class="stat-val">{p.lead}{#if p.extra}{' '}<small>({p.extra})</small>{/if}</span>
      <span class="stat-sub"><AvgSpan m={l.mm} a={l.a} b={l.b} from={D.first} to={D.last} /></span>
    </div>
  {/each}
</div>
<p class="note">Both figures compare two averages: the {numWord(BRANDS.length)} flagships launched in {D.first} and the {numWord(BRANDS.length)} launched in {D.last}. The {D.first} average is the baseline.</p>

<Answer>
  {#if isPrice}
    <p>
      <b>The average launch price rose {pc(pg)}</b>, from {fmtUSD(price[0].v)} in {D.first} to {fmtUSD(price.at(-1).v)} in {D.last}. Prices in general rose {pc(inflation)} over the same years
      (U.S. consumer price index), so in {D.cpiBase} dollars the {D.first} average is {fmtUSD(priceReal[0].v)} and the rise is {pc(pgReal)}.
    </p>
  {:else}
    <p>
      <b>Over the {numWord(D.last - D.first)} years {m.noun} grew {fg > pg ? 'more' : 'less'} than the launch price: {fig.label(1 + fg)} against {fig.label(1 + pg)}.</b>
      {#if fg > pg && aheadUntil}Year by year the price was ahead until {aheadUntil}.{/if}
      {m.name}: {span(m, feat)}. Launch price: {span(PRICE_MEASURE, price)}.
      {#if fg <= pg && fg > pgReal}In {D.cpiBase} dollars the price rose {pc(pgReal)}, and {m.noun} still grew more than that.{/if}
    </p>
  {/if}
</Answer>

<Trace {D} {measure} />

<style>
  .defcard { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; align-items: start; background: var(--feature-soft); border-radius: 12px; padding: 14px 16px; }
  .def-icon { width: 40px; height: 40px; border-radius: 11px; background: #fff; color: #1c5cab; display: grid; place-items: center; }
  .def-icon.price { color: #b8451c; }
  .def-text { display: grid; gap: 4px; font-size: 15px; line-height: 1.45; }
  .def-name { font-size: 17px; font-weight: 750; line-height: 1.25; }
  .def-name span { font-weight: 500; font-size: 15px; color: var(--ink-2); }
  .chart { margin: 0; display: grid; gap: 6px; }
  .plot { width: 100%; }
  .plot svg { display: block; }
  .plot text { font-family: var(--font); }
  .zero { stroke: var(--axis); }
  .end { font-size: 13px; font-weight: 650; fill: var(--ink); }
  .legend svg, .stat-label svg { flex: none; }
  .stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .stat { display: grid; gap: 1px; align-content: start; }
  .stat-label { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; line-height: 1.3; color: var(--ink-2); }
  .stat-val { font-size: clamp(30px, 4.4vw, 44px); font-weight: 800; font-stretch: 82%; line-height: 1.05; font-variant-numeric: tabular-nums; }
  /* the percent that follows a multiple under 2: the same figure in the other unit, so it is smaller */
  .stat-val small { font-size: 0.5em; font-weight: 750; white-space: nowrap; }
  .stat-sub { font-size: 14px; line-height: 1.35; color: var(--ink-2); font-variant-numeric: tabular-nums; }
</style>
