<script>
  // One measure, brand by brand and year by year: the launch price (Part 1) or one feature
  // (Part 3). The chart itself carries only axis labels. Every number for the chosen year sits
  // in a table under it, Apple first, so each brand's value can be read even where lines tie.
  import * as d3 from 'd3';
  import { untrack } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import Seg from '../Seg.svelte';
  import Answer from '../Answer.svelte';
  import { BRANDS, BRAND_COLOR, SPECS, measureByKey, valueOf, byBrand, fmtUSD, fmtPct, fmtRatio, foldWords, listAnd, numWord, growth } from '../../lib/data.js';
  import { dur } from '../../lib/motion.js';

  // `story`: this is the Part 1 price story (its takeaway answers the Part 1 question).
  let { D, measure = 'price', brand = $bindable('Apple'), year = $bindable(), real = $bindable(false), story = false } = $props();

  const m = $derived(measureByKey[measure]);
  const isPrice = $derived(measure === 'price');
  const useReal = $derived(isPrice && real);
  const fmt = (v) => m.fmt(v);

  // ---- values: brand × year (NaN where a brand has no phone that year) ----
  const series = $derived(BRANDS.map((b) => ({ brand: b, pts: byBrand(D, b) })));
  const target = $derived(
    series.map((s) =>
      D.years.map((yr) => {
        const p = s.pts.find((q) => q.year === yr);
        return p ? valueOf(p, measure, useReal) : NaN;
      })
    )
  );
  const dom = $derived.by(() => {
    if (m.ticks) return [0, d3.max(m.ticks) * 1.08];
    const [lo, hi] = d3.extent(target.flat().filter(Number.isFinite));
    const pad = (hi - lo) * 0.12;
    // far-apart values start at zero; close ones (prices, screen sizes) get a padded range so the lines can be told apart
    return lo / hi < 0.3 ? [0, hi * 1.08] : d3.scaleLinear().domain([lo - pad, hi + pad]).nice(4).domain();
  });
  const vals = new Tween(untrack(() => target), { duration: dur(700), easing: cubicOut });
  const domT = new Tween(untrack(() => dom), { duration: dur(700), easing: cubicOut });
  $effect(() => {
    vals.target = target;
    domT.target = dom;
  });

  // ---- chart geometry ----
  let w = $state(0);
  let svgEl = $state();
  const h = $derived(w < 360 ? 220 : w < 480 ? 250 : w < 720 ? 280 : 310);
  const mg = { t: 10, r: 14, b: 26, l: 50 };
  const x = $derived(d3.scaleLinear([D.first, D.last], [mg.l + 10, Math.max(mg.l + 70, w - mg.r - 10)]));
  const y = $derived(d3.scaleLinear(domT.current, [h - mg.b, mg.t]));
  const yTicks = $derived(m.ticks ?? d3.scaleLinear().domain(dom).ticks(4));
  const tickText = (t) => (isPrice ? fmtUSD(t) : m.num(t));
  const shortYears = $derived(w < 560);
  // On a very narrow chart there is no room for eleven year labels: show every other one,
  // always show the chosen year, and drop its two neighbours so nothing touches.
  const pitch = $derived((x(D.last) - x(D.first)) / Math.max(1, D.years.length - 1));
  const yearShown = (yr, i) => pitch >= 23 || yr === year || (i % 2 === 0 && Math.abs(yr - year) !== 1);

  // Pixel position of every point. Brands with the same value in a year are drawn side by
  // side (4.5px apart) instead of on top of each other, so no line hides another.
  const pos = $derived.by(() => {
    const cur = vals.current;
    if (!cur.length || !w) return [];
    const out = cur.map((row) => row.map((v) => y(v)));
    D.years.forEach((_, j) => {
      const live = BRANDS.map((_, i) => i).filter((i) => Number.isFinite(out[i][j]));
      const done = new Set();
      for (const i of live) {
        if (done.has(i)) continue;
        const group = live.filter((k) => !done.has(k) && Math.abs(out[k][j] - out[i][j]) < 2.5);
        for (const k of group) done.add(k);
        if (group.length > 1) {
          const mid = d3.mean(group, (k) => out[k][j]);
          group.forEach((k, r) => (out[k][j] = mid + (r - (group.length - 1) / 2) * 4.5));
        }
      }
    });
    return out;
  });
  const line = $derived(d3.line().defined((d) => Number.isFinite(d)).x((d, j) => x(D.years[j])).y((d) => d));
  const band = $derived(
    isPrice && vals.current.length && w
      ? D.years.map((yr, j) => {
          const col = vals.current.map((r) => r[j]).filter(Number.isFinite);
          return [x(yr), y(d3.min(col)), y(d3.max(col))];
        })
      : []
  );
  const area = d3.area().x((d) => d[0]).y0((d) => d[1]).y1((d) => d[2]);
  const order = $derived([...BRANDS.filter((b) => b !== brand), brand]); // chosen brand drawn last, on top
  const caption = $derived(
    `The thick line is ${brand}. Brands with the same value are drawn side by side, not on top of each other.${
      isPrice ? ' The grey band is the gap between the cheapest and the priciest flagship.' : ''
    } Tap or drag on the chart to choose a year.`
  );
  const yi = $derived(D.years.indexOf(year));

  // ---- choosing a year: tap or drag on the chart, or the arrows above the table ----
  let pressed = false;
  function pickYear(e) {
    const [px] = d3.pointer(e, svgEl);
    year = Math.max(D.first, Math.min(D.last, Math.round(x.invert(px))));
  }

  // ---- the table and the sentences under it ----
  const rows = $derived(
    series.map((s) => {
      const p = s.pts.find((q) => q.year === year) ?? null;
      const p0 = s.pts[0] ?? null;
      return { brand: s.brand, p, v: p ? valueOf(p, measure, useReal) : NaN, since: p && p0 ? valueOf(p, measure) / valueOf(p0, measure) : NaN };
    })
  );
  const have = $derived(rows.filter((r) => r.p));
  const lo = $derived(d3.min(have, (r) => r.v));
  const hi = $derived(d3.max(have, (r) => r.v));
  const names = (v) => listAnd(have.filter((r) => r.v === v).map((r) => r.p.model));
  const sinceText = (r) => (!Number.isFinite(r.since) ? '–' : year === D.first ? 'start' : r.since === 1 ? 'no change' : fmtRatio(r.since));
  const yearLine = $derived(
    !have.length
      ? `No phones are listed for ${year}.`
      : isPrice
        ? lo === hi
          ? `All ${numWord(have.length)} flagships of ${year} launched at ${fmt(lo)}${useReal ? ` in ${D.cpiBase} dollars` : ''}: no gap at all.`
          : `${useReal ? `In ${D.cpiBase} dollars, the` : 'The'} cheapest ${year} flagship cost ${fmt(lo)} (${names(lo)}) and the priciest ${fmt(hi)} (${names(hi)}): a ${fmt(hi - lo)} gap.`
        : lo === hi
          ? `In ${year}, all ${numWord(have.length)} flagships had the same ${m.noun}: ${fmt(lo)}.`
          : `In ${year}, the ${names(hi)} had ${m.most} (${fmt(hi)}) and the ${names(lo)} ${m.least} (${fmt(lo)}).`
  );
  const mine = $derived(series.find((s) => s.brand === brand)?.pts ?? []);
  const brandLine = $derived.by(() => {
    const a = mine[0];
    const b = mine.at(-1);
    if (!a || !b) return `${brand}: ${isPrice ? 'price unavailable' : 'not available'}.`;
    if (isPrice) return `${brand}: ${fmtUSD(a.price)} in ${a.year} and ${fmtUSD(b.price)} in ${b.year}. That is ${fmtPct(b.price / a.price - 1)}, or ${fmtPct(b.real / a.real - 1)} after inflation.`;
    return `${brand}: ${fmt(a[measure])} in ${a.year} and ${fmt(b[measure])} in ${b.year}${a[measure] === b[measure] ? ', no change' : ` (${fmtRatio(b[measure] / a[measure])})`}.`;
  });

  // ---- what the data says ----
  const decade = $derived(growth(D, D.first, D.last));
  const ranked = $derived([...SPECS].sort((a, b) => decade.ratio[b.key] - decade.ratio[a.key]));
  const ORD = ['biggest', 'second biggest', 'third biggest', 'fourth biggest', 'smallest'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const rank = $derived(ranked.findIndex((s) => s.key === measure));
  const slower = $derived(SPECS.filter((sp) => decade.ratio[sp.key] - 1 < decade.pg).map((sp) => sp.noun));
  // Part 1: each brand's first and last launch price, Apple first.
  const ends = $derived(series.filter((s) => s.pts.length).map((s) => ({ brand: s.brand, a: s.pts[0], b: s.pts.at(-1) })));
  const allSame = $derived(
    [...D.years].reverse().find((yr) => {
      const v = D.phones.filter((p) => p.year === yr);
      return v.length === BRANDS.length && d3.min(v, (p) => p.price) === d3.max(v, (p) => p.price);
    })
  );
  // Part 1: three years worth a look, found in the data (widest gap, priciest launch, no gap)
  const moments = $derived.by(() => {
    if (!story) return [];
    const rowsByYear = D.years.map((yr) => {
      const v = D.phones.filter((p) => p.year === yr);
      return { yr, lo: d3.min(v, (p) => p.price), hi: d3.max(v, (p) => p.price), top: d3.greatest(v, (p) => p.price) };
    });
    const wide = d3.greatest(rowsByYear, (d) => d.hi - d.lo);
    const peak = d3.greatest(rowsByYear, (d) => d.hi);
    const out = [
      { yr: wide.yr, text: `widest gap, ${fmtUSD(wide.hi - wide.lo)}` },
      { yr: peak.yr, text: `${peak.top.model} at ${fmtUSD(peak.hi)}` },
    ];
    if (allSame) out.push({ yr: allSame, text: `all ${numWord(BRANDS.length)} at ${fmtUSD(D.phones.find((p) => p.year === allSame).price)}` });
    return out.sort((a, b) => a.yr - b.yr);
  });
  const catchUp = $derived(
    `The cheap flagships of ${D.first} caught up with the expensive ones${
      allSame ? `, and by ${allSame} all ${numWord(BRANDS.length)} brands launched at ${fmtUSD(D.phones.find((p) => p.year === allSame).price)}` : ''
    }.`
  );
</script>

<h3 class="panel-title">{m.name} by brand, {D.first} to {D.last}</h3>
<p class="guide"><b>{m.name}</b>, in {m.unitLong}: {m.what} {m.higher}</p>

<div class="controls">
  <div class="chips" role="group" aria-label="Brand to follow">
    {#each BRANDS as b}
      <button type="button" class="chip" aria-pressed={brand === b} onclick={() => (brand = b)}><i class="sw" style="background:{BRAND_COLOR[b]}"></i>{b}</button>
    {/each}
  </div>
  {#if isPrice}
    <Seg label="Price shown" bind:value={() => (real ? 'real' : 'nominal'), (v) => (real = v === 'real')} options={[{ value: 'nominal', label: 'Launch price' }, { value: 'real', label: `In ${D.cpiBase} dollars` }]} />
  {/if}
</div>

<figure class="chart">
  <p class="axis-title">{isPrice ? (useReal ? `Launch price in ${D.cpiBase} dollars (adjusted for inflation)` : 'Launch price, U.S. dollars') : `${m.name}, ${m.unitLong}`}</p>
  <div class="plot" bind:clientWidth={w}>
    {#if w && pos.length}
      <svg bind:this={svgEl} width={w} height={h} role="img" aria-label="Line chart of {m.name.toLowerCase()} for {listAnd(BRANDS)}, {D.first} to {D.last}. The table below gives the numbers for {year}.">
        {#each yTicks as t}
          <g class="tick">
            <line class="gridline" x1={mg.l} x2={w - mg.r} y1={y(t)} y2={y(t)} />
            <text x={mg.l - 8} y={y(t) + 4} text-anchor="end">{tickText(t)}</text>
          </g>
        {/each}
        {#each D.years as yr, i}
          {#if yearShown(yr, i)}
            <g class="tick"><text x={x(yr)} y={h - 7} text-anchor="middle" class:now={yr === year}>{shortYears ? `’${String(yr).slice(2)}` : yr}</text></g>
          {/if}
        {/each}
        <line class="axisline" x1={mg.l} x2={w - mg.r} y1={h - mg.b} y2={h - mg.b} />

        {#if band.length}<path d={area(band)} fill="#dfe3e9" />{/if}
        <line x1={x(year)} x2={x(year)} y1={mg.t} y2={h - mg.b} stroke="var(--ink-2)" stroke-width="1.5" />

        {#each order as b}
          {@const bi = BRANDS.indexOf(b)}
          {@const on = b === brand}
          <path d={line(pos[bi])} fill="none" stroke={BRAND_COLOR[b]} stroke-width={on ? 4 : 2.25} stroke-linejoin="round" stroke-linecap="round" />
          {#if on}
            {#each pos[bi] as py, j}
              {#if Number.isFinite(py) && j !== yi}<circle cx={x(D.years[j])} cy={py} r="4" fill={BRAND_COLOR[b]} stroke="#fff" stroke-width="1.5" />{/if}
            {/each}
          {/if}
        {/each}
        {#each order as b}
          {@const bi = BRANDS.indexOf(b)}
          {#if yi >= 0 && Number.isFinite(pos[bi][yi])}
            <circle cx={x(year)} cy={pos[bi][yi]} r={b === brand ? 6.5 : 4} fill={BRAND_COLOR[b]} stroke="#fff" stroke-width="1.5" />
          {/if}
        {/each}

        <rect
          class="hit"
          x={mg.l}
          y={mg.t}
          width={Math.max(0, w - mg.l - mg.r)}
          height={h - mg.t - mg.b}
          fill="transparent"
          role="presentation"
          onpointerdown={(e) => { pressed = true; e.currentTarget.setPointerCapture?.(e.pointerId); pickYear(e); }}
          onpointermove={(e) => pressed && pickYear(e)}
          onpointerup={() => (pressed = false)}
          onpointercancel={() => (pressed = false)}
        />
      </svg>
    {/if}
  </div>
  <figcaption class="note">{caption}</figcaption>
</figure>

{#if moments.length}
  <div class="moments" role="group" aria-label="Years worth a look">
    <span class="note">{numWord(moments.length).replace(/^./, (c) => c.toUpperCase())} years worth a look:</span>
    {#each moments as mo (mo.yr)}
      <button type="button" class="chip" aria-pressed={year === mo.yr} onclick={() => (year = mo.yr)}><b>{mo.yr}</b>{mo.text}</button>
    {/each}
  </div>
{/if}

<div class="yearbar">
  <button type="button" class="stepbtn" aria-label="Previous year" disabled={year <= D.first} onclick={() => (year = Math.max(D.first, year - 1))}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
  </button>
  <p class="yearbar-title" aria-live="polite">{isPrice ? 'Launch prices' : m.name} in <b>{year}</b></p>
  <button type="button" class="stepbtn" aria-label="Next year" disabled={year >= D.last} onclick={() => (year = Math.min(D.last, year + 1))}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
  </button>
</div>

<table class="ytable">
  <thead>
    <tr>
      <th scope="col">Brand and phone</th>
      <th scope="col" class="num">{isPrice ? 'Launch price' : `${m.part} (${m.unit})`}</th>
      <th scope="col" class="num">{isPrice ? `In ${D.cpiBase} dollars` : `Since ${D.first}`}</th>
    </tr>
  </thead>
  <tbody>
    {#each rows as r (r.brand)}
      <tr class:sel={r.brand === brand}>
        <th scope="row">
          <span class="b"><i class="sw" style="background:{BRAND_COLOR[r.brand]}"></i>{r.brand}</span>
          <span class="mdl">{r.p ? r.p.model : 'No phone listed'}</span>
        </th>
        {#if !r.p}
          <td class="num na" colspan="2">{isPrice ? 'Price unavailable' : 'Not available'}</td>
        {:else if isPrice}
          <td class="num">{fmtUSD(r.p.price)}</td>
          <td class="num">{fmtUSD(r.p.real)}</td>
        {:else}
          <td class="num">{fmt(r.p[measure])}</td>
          <td class="num">{sinceText(r)}</td>
        {/if}
      </tr>
    {/each}
  </tbody>
  {#if have.length}
    <tfoot>
      <tr>
        <th scope="row">Average of the {numWord(have.length)}</th>
        {#if isPrice}
          <td class="num">{fmtUSD(d3.mean(have, (r) => r.p.price))}</td>
          <td class="num">{fmtUSD(d3.mean(have, (r) => r.p.real))}</td>
        {:else}
          <td class="num">{fmt(d3.mean(have, (r) => r.p[measure]))}</td>
          <td class="num"></td>
        {/if}
      </tr>
    </tfoot>
  {/if}
</table>

<div class="readout" aria-live="polite">
  <p>{yearLine}</p>
  <p>{brandLine}</p>
</div>

<Answer>
  {#if story}
    <p><b>It depends on the brand.</b> From {D.first} to {D.last}:</p>
    <ul class="ends">
      {#each ends as e (e.brand)}
        <li><b>{e.brand}</b> {fmtUSD(e.a.price)} → {fmtUSD(e.b.price)}, {fmtPct(e.b.price / e.a.price - 1)} ({fmtPct(e.b.real / e.a.real - 1)} after inflation)</li>
      {/each}
    </ul>
    <p>{catchUp} If the price no longer tells these phones apart, what does?</p>
  {:else if isPrice}
    <p>
      <b>The average launch price grew {foldWords(1 + decade.pg)} from {D.first} to {D.last}.</b>
      {#if slower.length}Of the five features, only {listAnd(slower)} grew less than that.{:else}Every one of the five features grew more than that.{/if}
    </p>
  {:else}
    <p><b>{cap(m.noun)} of the average flagship grew {foldWords(decade.ratio[measure])} from {D.first} to {D.last}</b>, the {ORD[rank]} gain of the five features. The average launch price grew {foldWords(1 + decade.pg)} over the same years.</p>
  {/if}
</Answer>

<style>
  .controls { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; justify-content: space-between; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chart { margin: 0; display: grid; gap: 6px; }
  .moments { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; }
  .moments .chip { font-weight: 500; text-align: left; line-height: 1.25; }
  .moments .chip b { font-weight: 800; }
  .plot { width: 100%; }
  .plot svg { display: block; touch-action: pan-y; }
  .plot text { font-family: var(--font); }
  .tick text.now { fill: var(--ink); font-weight: 800; }
  .hit { cursor: ew-resize; }
  .yearbar { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; border-top: 1px solid var(--rule); padding-top: 14px; }
  .yearbar-title { text-align: center; font-size: 16px; font-weight: 650; }
  .yearbar-title b { font-weight: 820; font-size: 19px; }
  .ends { margin: 0; padding-left: 18px; display: grid; gap: 2px; font-variant-numeric: tabular-nums; }
  .ytable { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
  .ytable th, .ytable td { padding: 8px 8px; border-bottom: 1px solid var(--grid); text-align: left; vertical-align: middle; }
  .ytable thead th { font-size: 13px; font-weight: 650; color: var(--muted); line-height: 1.25; }
  .ytable tbody th { font-weight: 400; }
  .ytable .num { text-align: right; }
  .ytable td.num { white-space: nowrap; }
  .ytable td.na { white-space: normal; color: var(--ink-2); }
  .b { display: flex; align-items: center; gap: 7px; font-weight: 700; line-height: 1.25; }
  .mdl { display: block; font-size: 13px; line-height: 1.3; color: var(--ink-2); padding-left: 17px; }
  tr.sel th, tr.sel td { background: var(--page); }
  tr.sel th { box-shadow: inset 4px 0 0 var(--ink); }
  tr.sel td { font-weight: 750; }
  tfoot th, tfoot td { border-bottom: 0; font-weight: 650; color: var(--ink-2); }
</style>
