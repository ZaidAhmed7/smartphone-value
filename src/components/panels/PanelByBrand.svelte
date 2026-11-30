<script>
  // One measure, brand by brand and year by year: the launch price (Part 1) or one feature
  // (Part 3). The chart itself carries only axis labels. The chosen year is a black marker on
  // the axis that looks like, and works as, a slider.
  //
  // Part 3: the four values for the chosen year are printed on the brand buttons right above the
  // chart (the only place a brand is chosen there), and again in a table under it, Apple first.
  //
  // Part 1 (`story`): the brand is chosen on the phone's price tags and the year on the phone's
  // screen, so this panel does not repeat those controls. The row above the chart is a plain
  // legend. The sentence about the chosen year (its cheapest and priciest phone) sits straight
  // under the drawing, so both fit on a small screen together; the dollars switch and its worked
  // example come after it, then the takeaway, and the price table opens from a button.
  import * as d3 from 'd3';
  import { untrack, tick } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import Seg from '../Seg.svelte';
  import Answer from '../Answer.svelte';
  import Hint from '../Hint.svelte';
  import Flash from '../Flash.svelte';
  import DollarNote from '../DollarNote.svelte';
  import { BRANDS, BRAND_COLOR, SPECS, measureByKey, valueOf, byBrand, fmtUSD, fmtPct, fmtQuot, groupFig, saidVs, hasVs, spanOf, usdSpan, TO, cellText, dollarsOf, priceRange, listAnd, numWord, growth } from '../../lib/data.js';
  import { dur, showResult } from '../../lib/motion.js';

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
  const mg = { t: 10, r: 14, b: 28, l: 50 };
  const x = $derived(d3.scaleLinear([D.first, D.last], [mg.l + 10, Math.max(mg.l + 70, w - mg.r - 10)]));
  const y = $derived(d3.scaleLinear(domT.current, [h - mg.b, mg.t]));
  const yTicks = $derived(m.ticks ?? d3.scaleLinear().domain(dom).ticks(4));
  const tickText = (t) => (isPrice ? fmtUSD(t) : m.num(t));
  const shortYears = $derived(w < 560);
  // The chosen year is drawn as a marker on the axis. Its two neighbours are dropped when
  // they would touch it, and on a very narrow chart only every other year is labeled.
  const pitch = $derived((x(D.last) - x(D.first)) / Math.max(1, D.years.length - 1));
  const markW = $derived(shortYears ? 34 : 46);
  const yearShown = (yr, i) => yr !== year && (pitch >= markW / 2 + 18 || Math.abs(yr - year) !== 1) && (pitch >= 23 || i % 2 === 0);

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
  // The grey band is named in the legend above the chart, next to the band itself.
  const caption = $derived(`The thick line is ${brand}. Brands with the same value are drawn side by side, not on top of each other.`);
  const yi = $derived(D.years.indexOf(year));
  // What the drawing is, for a reader who cannot see it, and where its numbers are in words.
  const chartLabel = $derived(
    `Line chart of ${m.name.toLowerCase()} for ${listAnd(BRANDS)}, ${D.first} to ${D.last}. ` +
      (story
        ? `The sentence under the chart gives the cheapest and the priciest flagship of ${year}, and a button further down opens a table of all four prices.`
        : isPrice
          ? `The buttons above the chart give the four prices for ${year}, and a button further down opens them as a table.`
          : `The buttons above and the table below give the numbers for ${year}.`)
  );

  // ---- choosing a year: tap or drag on the chart, or the arrows under it (Part 3) ----
  let pressed = false;
  let valsEl = $state(); // Part 3: the four values above the chart, the result of picking a year
  let readoutEl = $state(); // Part 1: the sentence under the chart about the chosen year
  let stageEl = $state(); // Part 1: the chart with that sentence
  let showTable = $state(false); // the price table stays folded until asked for
  let numbersEl = $state(); // the button that opens the price table, with the table under it
  let plotEl = $state(); // the drawing itself
  // switching the kind of dollars redraws the chart, so the chart comes on screen if it is not there
  async function setReal(v) {
    real = v;
    await tick();
    showResult(plotEl);
  }
  // opening the table brings it on screen, with its button still in view above it
  async function toggleTable() {
    showTable = !showTable;
    if (!showTable) return;
    await tick();
    showResult(numbersEl);
  }
  function pickYear(e) {
    const [px] = d3.pointer(e, svgEl);
    year = Math.max(D.first, Math.min(D.last, Math.round(x.invert(px))));
  }
  // after a year is picked on the chart, its result comes on screen
  const shown = () => showResult(story ? readoutEl : valsEl);
  // one of the "years to look at": go there, and bring the chart and its sentence on screen
  async function jump(yr) {
    year = yr;
    await tick();
    showResult(story ? stageEl : valsEl);
  }

  // ---- the table and the sentences under it ----
  // p is the brand's phone of the chosen year, p0 its phone of the first year (the baseline)
  const rows = $derived(
    series.map((s) => {
      const p = s.pts.find((q) => q.year === year) ?? null;
      const p0 = s.pts.find((q) => q.year === D.first) ?? null;
      return { brand: s.brand, p, p0, v: p ? valueOf(p, measure, useReal) : NaN, since: p && p0 ? valueOf(p, measure) / valueOf(p0, measure) : NaN };
    })
  );
  const have = $derived(rows.filter((r) => r.p));
  // the feature table sets the chosen year beside the first year, unless they are the same year
  const versus = $derived(year !== D.first);
  const avgNow = $derived(d3.mean(have, (r) => r.p[measure]));
  const avgFirst = $derived(d3.mean(rows.filter((r) => r.p0), (r) => r.p0[measure]));
  // The last column of the feature table is read down, the four brands and their average, so it
  // keeps to one unit (see groupFig): "2.2×" above "1.57× (+57%)", or all percents when none doubled.
  const vsFig = $derived(groupFig([...rows.map((r) => r.since), avgNow / avgFirst]));
  const change = (r) => (!Number.isFinite(r) ? { lead: '–', extra: '' } : r === 1 ? { lead: 'no change', extra: '' } : vsFig.parts(r));
  // In the base year both kinds of dollars are the same amount, so the price table has one column.
  const sameDollars = $derived(year === D.cpiBase);
  const lo = $derived(d3.min(have, (r) => r.v));
  const hi = $derived(d3.max(have, (r) => r.v));
  const names = (v) => listAnd(have.filter((r) => r.v === v).map((r) => r.p.model));
  const models = (list) => listAnd(list.map((p) => p.model));

  // ---- part 1: the cheapest against the priciest flagship of each year ----
  // The difference is always the priciest launch price of a year minus the cheapest, among the
  // four flagships launched that year, in the dollars the switch is set to. All eleven years
  // are searched, so "biggest" below means the biggest of those eleven.
  const ranges = $derived(isPrice ? D.years.map((yr) => priceRange(D, yr, useReal)).filter(Boolean) : []);
  const widest = $derived(ranges.length ? d3.greatest(ranges, (d) => d.diff) : null);
  // the next biggest difference and its year or years, so "biggest" can be weighed against something
  const runnerUp = $derived.by(() => {
    if (!widest) return null;
    const rest = ranges.filter((d) => d.diff < widest.diff);
    if (!rest.length) return null;
    const next = d3.max(rest, (d) => d.diff);
    return { diff: next, years: rest.filter((d) => d.diff === next).map((d) => d.year) };
  });
  const dollars = $derived(dollarsOf(D, useReal)); // "launch-year dollars" or "2025 dollars"
  const searched = $derived(`the ${D.years.length} years from ${D.first} to ${D.last}`);
  const now = $derived(ranges.find((d) => d.year === year) ?? null); // the chosen year's cheapest and priciest

  // One year's cheapest flagship against its priciest, in words. `d` is that year's entry from
  // priceRange(), `inReal` says which kind of dollars it is in, and `top` is the year with the
  // biggest difference in those dollars.
  const rangeLine = (d, inReal = useReal, top = widest) =>
    d.diff === 0
      ? `All ${numWord(d.v.length)} flagships of ${d.year} (${models(d.v)}) launched at ${fmt(d.lo)}${inReal ? ` in ${D.cpiBase} dollars` : ''}: no difference between cheapest and priciest.`
      : `${inReal ? `In ${D.cpiBase} dollars, the` : 'The'} cheapest ${d.year} flagship cost ${fmt(d.lo)} (${models(d.cheap)}) and the priciest ${fmt(d.hi)} (${models(d.dear)}): ${fmt(d.diff)} apart${
          top && top.year === d.year ? `, the biggest difference in ${searched}` : ''
        }.`;
  // Part 1: every sentence the box under the chart can hold, each year in both kinds of dollars.
  // They are laid out unseen in the box, so it is as tall as the longest of them and nothing
  // under it moves when the year or the kind of dollars changes.
  const everyLine = $derived.by(() => {
    if (!story || !isPrice) return [];
    return [false, true].flatMap((inReal) => {
      const list = D.years.map((yr) => priceRange(D, yr, inReal)).filter(Boolean);
      const top = list.length ? d3.greatest(list, (d) => d.diff) : null;
      return list.map((d) => ({ key: `${d.year}-${inReal}`, text: rangeLine(d, inReal, top) }));
    });
  });
  const yearLine = $derived(
    !have.length
      ? `No phones are listed for ${year}.`
      : isPrice && now
        ? rangeLine(now)
        : lo === hi
          ? `In ${year}, all ${numWord(have.length)} flagships had the same ${m.noun}: ${fmt(lo)}.`
          : `In ${year}, the ${names(hi)} had ${m.most} (${fmt(hi)}) and the ${names(lo)} ${m.least} (${fmt(lo)}).`
  );
  const mine = $derived(series.find((s) => s.brand === brand)?.pts ?? []);
  // one brand, its first phone against its last: models, years and values, then the change
  const brandLine = $derived.by(() => {
    const a = mine[0];
    const b = mine.at(-1);
    if (!a || !b) return `${brand}: ${isPrice ? 'price unavailable' : 'not available'}.`;
    if (isPrice)
      return `${brand}: ${a.model} ${fmtUSD(a.price)} (${a.year}) ${TO}${b.model} ${fmtUSD(b.price)} (${b.year}), ${fmtPct(b.price / a.price - 1)} in launch-year dollars. In ${D.cpiBase} dollars: ${usdSpan(a.real, b.real)}, ${fmtPct(b.real / a.real - 1)}.`;
    // "Apple: the iPhone 17 (2025) has 16× as much storage as the iPhone 6s (2015): 16 GB → 256 GB."
    return `${brand}: the ${b.model} (${b.year}) ${hasVs(m, b[measure] / a[measure])} the ${a.model} (${a.year}): ${spanOf(m, a[measure], b[measure])}.`;
  });
  // The phone used as the worked example beside the "Launch price in" switch: the chosen brand's
  // first phone. It does not follow the chosen year, so the text under the chart keeps its height
  // and the buttons below it stay where they are while the year changes.
  const example = $derived(mine[0] ?? null);

  // ---- what the data says ----
  const decade = $derived(growth(D, D.first, D.last));
  const decadeReal = $derived(growth(D, D.first, D.last, { real: true })); // the same, with launch prices in base-year dollars
  const ranked = $derived([...SPECS].sort((a, b) => decade.ratio[b.key] - decade.ratio[a.key]));
  const ORD = ['biggest', 'second biggest', 'third biggest', 'fourth biggest', 'smallest'];
  const rank = $derived(ranked.findIndex((s) => s.key === measure));
  const slower = $derived(SPECS.filter((sp) => decade.ratio[sp.key] - 1 < decade.pg).map((sp) => sp.noun));
  const slowerReal = $derived(SPECS.filter((sp) => decade.ratio[sp.key] - 1 < decadeReal.pg).map((sp) => sp.noun));
  const pc = (v) => `${Math.round(v * 100)}%`;
  // Part 1: each brand's first and last launch price, Apple first.
  const ends = $derived(series.filter((s) => s.pts.length).map((s) => ({ brand: s.brand, a: s.pts[0], b: s.pts.at(-1) })));
  const allSame = $derived(
    [...D.years].reverse().find((yr) => {
      const v = D.phones.filter((p) => p.year === yr);
      return v.length === BRANDS.length && d3.min(v, (p) => p.price) === d3.max(v, (p) => p.price);
    })
  );
  // Part 1: three years worth a look, found by searching every year. Each one names what is
  // compared (the phones and their prices), not just a verdict such as "widest".
  const moments = $derived.by(() => {
    if (!story || !ranges.length) return [];
    const peak = d3.greatest(ranges, (d) => d.hi);
    const flat = [...ranges].reverse().find((d) => d.diff === 0 && d.v.length === BRANDS.length);
    const out = [
      {
        yr: widest.year,
        title: 'Biggest difference between the cheapest and the priciest flagship',
        detail: `${models(widest.cheap)} ${fmt(widest.lo)}, ${models(widest.dear)} ${fmt(widest.hi)}: ${fmt(widest.diff)} apart`,
      },
      { yr: peak.year, title: `Highest launch price of the ${D.phones.length} phones`, detail: `${models(peak.dear)}, ${fmt(peak.hi)}` },
    ];
    if (flat) out.push({ yr: flat.year, title: 'No difference: one price for all four', detail: `${models(flat.v)}: ${fmt(flat.lo)} each` });
    return out.sort((a, b) => a.yr - b.yr);
  });
  const catchUp = $derived(
    `The cheap flagships of ${D.first} caught up with the expensive ones${
      allSame ? `, and by ${allSame} all ${numWord(BRANDS.length)} brands launched at ${fmtUSD(D.phones.find((p) => p.year === allSame).price)}` : ''
    }.`
  );
</script>

<h3 class="panel-title">{m.name} by brand, {D.first} to {D.last}</h3>

{#if story}
  <!-- Part 1: what each line and the grey band is. Plain text, not buttons: the brand is chosen on the phone. -->
  <div class="legend keys" aria-label="What the chart shows">
    {#each BRANDS as b}
      <span class="key" class:followed={b === brand}><i class="sw line" class:thick={b === brand} style="background:{BRAND_COLOR[b]}"></i>{b}</span>
    {/each}
    <span class="key"><i class="sw band"></i>Grey band: cheapest to priciest flagship of each year</span>
  </div>
{:else}
  <div class="yearvals" bind:this={valsEl}>
    <p class="yv-label">
      {#if isPrice}<b>{year}</b> launch prices, in {dollarsOf(D, useReal, year)}{:else}{m.name} in <b>{year}</b>{/if}
    </p>
    <div class="bvals" class:two={w > 0 && w < 380} role="group" aria-label="Brand to follow. Each button shows that brand’s value in {year}.">
      {#each rows as r (r.brand)}
        <button type="button" class="bval" aria-pressed={brand === r.brand} onclick={() => (brand = r.brand)}>
          <span class="bn"><i class="sw" style="background:{BRAND_COLOR[r.brand]}"></i>{r.brand}</span>
          <b class="bv" class:na={!r.p}>{r.p ? fmt(r.v) : isPrice ? 'Price unavailable' : 'Not available'}</b>
        </button>
      {/each}
    </div>
  </div>
  {#if isPrice}
    <div class="legend keys"><span class="key"><i class="sw band"></i>Grey band: cheapest to priciest flagship of each year</span></div>
  {/if}
{/if}

<!-- The result of picking a year (and, in Part 3, a brand). In Part 1 it sits straight under the
     drawing, inside the figure; in Part 3 under the whole figure, whose own controls come first. -->
{#snippet yearReadout()}
  <div class="readout" aria-live="polite" bind:this={readoutEl}>
    {#if story}
      <!-- The takeaway below lists every brand's first and last price, so the brand is not described here too. -->
      <div class="hold">
        {#each everyLine as g (g.key)}<p class="ghost" aria-hidden="true">{g.text}</p>{/each}
        <Flash on={`${year}|${useReal}`}>{yearLine}</Flash>
      </div>
    {:else}
      <Flash on={`${year}|${useReal}`}>{yearLine}</Flash>
      <Flash on={brand}>{brandLine}</Flash>
    {/if}
  </div>
{/snippet}

<div class="stage" bind:this={stageEl}>
<figure class="chart">
  <Hint>Tap or drag across the chart to pick a year.</Hint>
  {#if isPrice}
    <!-- The title has two wordings, one for each kind of dollars. Both are laid out in the same
         spot, one of them unseen, so the title is always as tall as the longer one and the chart
         under it does not move when the switch is used. -->
    <div class="axis-hold">
      <p class="axis-title">Launch price in {dollars} (U.S.)</p>
      <p class="axis-title ghost" aria-hidden="true">Launch price in {dollarsOf(D, !useReal)} (U.S.)</p>
    </div>
  {:else}
    <p class="axis-title">{m.axis}</p>
  {/if}
  <div class="plot" bind:clientWidth={w} bind:this={plotEl}>
    {#if w && pos.length}
      <svg bind:this={svgEl} width={w} height={h} role="img" aria-label={chartLabel}>
        {#each yTicks as t}
          <g class="tick">
            <line class="gridline" x1={mg.l} x2={w - mg.r} y1={y(t)} y2={y(t)} />
            <text x={mg.l - 8} y={y(t) + 4} text-anchor="end">{tickText(t)}</text>
          </g>
        {/each}
        {#each D.years as yr, i}
          {#if yearShown(yr, i)}
            <g class="tick"><text x={x(yr)} y={h - 9} text-anchor="middle">{shortYears ? `’${String(yr).slice(2)}` : yr}</text></g>
          {/if}
        {/each}
        <line class="axisline" x1={mg.l} x2={w - mg.r} y1={h - mg.b} y2={h - mg.b} />

        {#if band.length}<path d={area(band)} fill="#dfe3e9" />{/if}
        <line x1={x(year)} x2={x(year)} y1={mg.t} y2={h - mg.b + 4} stroke="var(--ink)" stroke-width="2" />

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

        <!-- the chosen year: a marker on the axis, shaped like a slider's handle -->
        <g class="mark" transform="translate({x(year)},{h - mg.b + 4})">
          <rect x={-markW / 2} y="0" width={markW} height="22" rx="11" fill="var(--ink)" />
          <text x="0" y="15.5" text-anchor="middle">{shortYears ? `’${String(year).slice(2)}` : year}</text>
        </g>

        <rect
          class="hit"
          x={mg.l}
          y={mg.t}
          width={Math.max(0, w - mg.l - mg.r)}
          height={h - mg.t}
          fill="transparent"
          role="presentation"
          onpointerdown={(e) => { pressed = true; e.currentTarget.setPointerCapture?.(e.pointerId); pickYear(e); }}
          onpointermove={(e) => pressed && pickYear(e)}
          onpointerup={() => { pressed = false; shown(); }}
          onpointercancel={() => (pressed = false)}
        />
      </svg>
    {/if}
  </div>
  {#if story}{@render yearReadout()}{/if}

  <div class="yearctl">
    <!-- Part 1 has its year arrows on the phone's screen, beside this chart, so they are not repeated here. -->
    {#if !story}
      <div class="yearstep" role="group" aria-label="Year">
        <button type="button" class="stepbtn" aria-label="Previous year" disabled={year <= D.first} onclick={() => (year = Math.max(D.first, year - 1))}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <p class="yearstep-now" aria-live="polite"><span>Year</span><b>{year}</b></p>
        <button type="button" class="stepbtn" aria-label="Next year" disabled={year >= D.last} onclick={() => (year = Math.min(D.last, year + 1))}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    {/if}
    {#if isPrice}
      <div class="pricemode">
        <span class="note">Launch price in:</span>
        <Seg
          label="Launch price in"
          bind:value={() => (real ? 'real' : 'nominal'), (v) => setReal(v === 'real')}
          options={[{ value: 'nominal', label: 'launch-year dollars' }, { value: 'real', label: `${D.cpiBase} dollars` }]}
        />
      </div>
    {/if}
  </div>
  {#if isPrice}<DollarNote {D} phone={example} />{/if}
  <figcaption class="note">{caption}</figcaption>
</figure>

{#if !story}{@render yearReadout()}{/if}
</div>

<Answer>
  {#if story}
    <p><b>It depends on the brand.</b> Each brand’s {D.first} flagship against its {D.last} flagship:</p>
    <ul class="ends">
      {#each ends as e (e.brand)}
        <li class:sel={e.brand === brand}>
          <b>{e.brand}:</b> {e.a.model} {fmtUSD(e.a.price)} {TO}{e.b.model} {fmtUSD(e.b.price)}, <b>{fmtPct(e.b.price / e.a.price - 1)}</b>.
          <span class="in-real">In {D.cpiBase} dollars: {usdSpan(e.a.real, e.b.real)}, <b>{fmtPct(e.b.real / e.a.real - 1)}</b>.</span>
        </li>
      {/each}
    </ul>
    <p>{catchUp} If the price no longer tells these phones apart, what does?</p>
  {:else if isPrice}
    <p>
      <b>The {D.last} average launch price {saidVs(1 + decade.pg, `the ${D.first} average`)}</b> ({usdSpan(decade.A.price, decade.B.price)}, in launch-year dollars).
      {#if slower.length}Of the five features, only {listAnd(slower)} grew less than that.{:else}Every one of the five features grew more than that.{/if}
      In {D.cpiBase} dollars the price rose {pc(decadeReal.pg)} ({usdSpan(decadeReal.A.price, decadeReal.B.price)}){slowerReal.length
        ? `, and ${listAnd(slowerReal)} grew less than that`
        : `, less than all ${numWord(SPECS.length)} features`}.
    </p>
  {:else}
    <p>
      <b>{m.name}: the {D.last} average {saidVs(decade.ratio[measure], `the ${D.first} average`)}</b> ({spanOf(m, decade.A[measure], decade.B[measure])}), the {ORD[rank]} gain of the five
      features. The {D.last} average launch price {saidVs(1 + decade.pg, `the ${D.first} average`)} ({usdSpan(decade.A.price, decade.B.price)}).
    </p>
    <p class="how">Each average is the {numWord(BRANDS.length)} flagships of that year added up and divided by {numWord(BRANDS.length)}. The table below lists them.</p>
  {/if}
</Answer>

{#if moments.length}
  <section class="moments" aria-labelledby="moments-h">
    <h4 id="moments-h">Three years to look at</h4>
    <Hint>Tap one to move the chart and the phone to that year.</Hint>
    <div class="moment-list">
      {#each moments as mo (mo.title)}
        <button type="button" class="moment" aria-pressed={year === mo.yr} onclick={() => jump(mo.yr)}>
          <b class="mo-year">{mo.yr}</b>
          <span class="mo-text"><span class="mo-title">{mo.title}</span><span class="mo-detail">{mo.detail}</span></span>
        </button>
      {/each}
    </div>
    <p class="note">
      How these were found: for each of the {D.years.length} years, the priciest launch price among the {numWord(BRANDS.length)} flagships minus the cheapest, in {dollars}. {widest.year} has the
      biggest difference ({fmt(widest.diff)}){#if runnerUp}, then {listAnd(runnerUp.years)} ({fmt(runnerUp.diff)}{runnerUp.years.length > 1 ? ' each' : ''}){/if}.
    </p>
  </section>
{/if}

<section class="numbers" aria-label="The numbers behind the chart" bind:this={numbersEl}>
  {#if isPrice}
    <!-- one launch price per phone, in both kinds of dollars: opened from a button, so the chart's
         prices are not printed a second time unless a reader asks for the table -->
    <button type="button" class="btn table-toggle" aria-expanded={showTable} onclick={toggleTable}>
      {showTable ? `Hide the ${year} prices table` : `Show the ${year} prices as a table`}
    </button>
    {#if showTable}
      <table class="ytable">
        <caption>Launch prices of the {numWord(BRANDS.length)} flagships in {year}</caption>
        <thead>
          <tr>
            <th scope="col">Brand and phone</th>
            {#if sameDollars}
              <th scope="col" class="num">Launch price</th>
            {:else}
              <th scope="col" class="num">In {year} dollars</th>
              <th scope="col" class="num">In {D.cpiBase} dollars</th>
            {/if}
          </tr>
        </thead>
        <tbody>
          {#each rows as r (r.brand)}
            <tr class:sel={r.brand === brand}>
              <th scope="row">
                <span class="b"><i class="sw" style="background:{BRAND_COLOR[r.brand]}"></i>{r.brand}</span>
                <span class="mdl in">{r.p ? r.p.model : 'No phone listed'}</span>
              </th>
              {#if !r.p}
                <td class="num na" colspan={sameDollars ? 1 : 2}>Price unavailable</td>
              {:else}
                <td class="num">{fmtUSD(r.p.price)}</td>
                {#if !sameDollars}<td class="num">{fmtUSD(r.p.real)}</td>{/if}
              {/if}
            </tr>
          {/each}
        </tbody>
        {#if have.length}
          <tfoot>
            <tr>
              <th scope="row">Average of the {numWord(have.length)}</th>
              <td class="num">{fmtUSD(d3.mean(have, (r) => r.p.price))}</td>
              {#if !sameDollars}<td class="num">{fmtUSD(d3.mean(have, (r) => r.p.real))}</td>{/if}
            </tr>
          </tfoot>
        {/if}
      </table>
      {#if sameDollars}<p class="note base-year">{D.cpiBase} is the base year, so both kinds of dollars are the same.</p>{/if}
    {/if}
  {:else}
    <!-- each brand's first phone beside its phone of the chosen year, so every "8×" can be checked -->
    <div class="tablewrap">
      <table class="ytable vs">
        <caption>{m.name} of the {numWord(BRANDS.length)} flagships{versus ? `: ${D.first} and ${year}` : ` in ${year}`}</caption>
        <thead>
          <tr>
            <th scope="col">Brand</th>
            {#if versus}<th scope="col">{D.first} flagship</th>{/if}
            <th scope="col">{year} flagship</th>
            {#if versus}<th scope="col" class="num vs-col">{year} vs {D.first}</th>{/if}
          </tr>
        </thead>
        <tbody>
          {#each rows as r (r.brand)}
            {@const cp = change(r.since)}
            <tr class:sel={r.brand === brand}>
              <th scope="row"><span class="b"><i class="sw" style="background:{BRAND_COLOR[r.brand]}"></i>{r.brand}</span></th>
              {#if versus}
                <td>{#if r.p0}<span class="mdl">{r.p0.model}</span><span class="v">{cellText(fmt(r.p0[measure]))}</span>{:else}<span class="mdl">No phone listed</span>{/if}</td>
              {/if}
              <td>
                {#if r.p}<span class="mdl">{r.p.model}</span><span class="v">{cellText(fmt(r.p[measure]))}</span>{:else}<span class="mdl">No phone listed</span>{/if}
                {#if versus && r.p && r.p0}<span class="vs-in">{cp.lead}{cp.extra ? ` (${cp.extra})` : ''} vs {D.first}</span>{/if}
              </td>
              {#if versus}<td class="num vs-col">{cp.lead}{#if cp.extra}{' '}<span class="pc">({cp.extra})</span>{/if}</td>{/if}
            </tr>
          {/each}
        </tbody>
        {#if have.length}
          {@const ca = change(avgNow / avgFirst)}
          <tfoot>
            <tr>
              <th scope="row">Average of the {numWord(have.length)}</th>
              {#if versus}<td><span class="v">{cellText(fmt(avgFirst))}</span></td>{/if}
              <td>
                <span class="v">{cellText(fmt(avgNow))}</span>
                {#if versus}<span class="vs-in">{ca.lead}{ca.extra ? ` (${ca.extra})` : ''} vs {D.first}</span>{/if}
              </td>
              {#if versus}<td class="num vs-col">{ca.lead}{#if ca.extra}{' '}<span class="pc">({ca.extra})</span>{/if}</td>{/if}
            </tr>
          </tfoot>
        {/if}
      </table>
    </div>
    {#if versus && have.length}
      <p class="calc">
        <b>{fmt(avgNow)} ÷ {fmt(avgFirst)} = {fmtQuot(avgNow / avgFirst)}.</b>
        The {year} average {saidVs(avgNow / avgFirst, `the ${D.first} average`)}{avgNow / avgFirst < 2 && avgNow !== avgFirst ? ', which is the baseline' : ''}. Each average is the
        {numWord(have.length)} phones’ values added up and divided by {numWord(have.length)}.
      </p>
    {/if}
  {/if}
  <p class="note"><b>{m.name}</b>{m.unitTail}: {m.what} {m.higher}</p>
</section>

<style>
  /* Part 1: a plain legend above the chart. The brand in the thick line is named in full-strength text. */
  .keys { gap: 6px 18px; }
  .key.followed { color: var(--ink); font-weight: 750; }
  .sw.thick { height: 7px; border-radius: 4px; }
  .sw.band { width: 18px; height: 11px; border-radius: 2px; background: #dfe3e9; }
  /* the chart and the sentence about the chosen year, kept together so both come on screen at once */
  .stage { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
  /* Part 1: the sentence sits between the drawing and the dollars switch, with a little air round it */
  .chart > .readout { margin: 6px 0 10px; }
  /* the sentence about the chosen year, on top of the unseen sentences for the other years */
  .hold, .axis-hold { display: grid; grid-template-columns: minmax(0, 1fr); }
  .hold > :global(p), .axis-hold > p { grid-area: 1 / 1; }
  .ghost { visibility: hidden; }
  .table-toggle { justify-self: start; }
  /* the percent that follows a multiple under 2 in the table's last column */
  .pc { font-size: 13px; font-weight: 600; white-space: nowrap; }
  /* Part 1's takeaway: the brand being followed is picked out in the list */
  .ends li.sel { background: var(--page); outline: 6px solid var(--page); border-radius: 2px; }
  .yearvals { display: grid; gap: 8px; }
  .yv-label { font-size: 15px; font-weight: 650; color: var(--ink-2); }
  .yv-label b { font-size: 19px; font-weight: 820; color: var(--ink); font-variant-numeric: tabular-nums; }
  /* one button per brand, holding that brand's value for the chosen year */
  .bvals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
  .bvals.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .bval { font: inherit; color: var(--ink); background: var(--panel); border: 2px solid var(--axis); border-radius: 12px; padding: 7px 10px 8px; min-height: 54px; min-width: 0; display: grid; gap: 1px; align-content: center; justify-items: start; text-align: left; cursor: pointer; }
  .bval:hover { border-color: var(--ink); background: var(--page); }
  .bval[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: #fff; }
  .bval[aria-pressed='true'] :global(.sw) { box-shadow: 0 0 0 2px #fff; }
  .bn { display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; font-weight: 650; line-height: 1.2; }
  .bv { font-size: 18px; font-weight: 820; font-stretch: 90%; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .bv.na { font-size: 12.5px; font-weight: 600; }
  .pricemode { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .chart { margin: 0; display: grid; gap: 6px; }
  .plot { width: 100%; }
  .plot svg { display: block; touch-action: pan-y; }
  .plot text { font-family: var(--font); }
  .mark text { fill: #fff; font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .hit { cursor: ew-resize; }
  .yearctl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; }
  .yearstep { display: inline-flex; align-items: center; gap: 10px; }
  .yearstep-now { display: grid; justify-items: center; min-width: 58px; line-height: 1.1; }
  .yearstep-now span { font-size: 12.5px; font-weight: 700; color: var(--muted); }
  .yearstep-now b { font-size: 21px; font-weight: 820; font-variant-numeric: tabular-nums; }
  /* three years to look at: each button names the phones and prices it is about */
  .moments { display: grid; gap: 8px; border-top: 1px solid var(--rule); padding-top: 14px; }
  .moments h4 { margin: 0; font-size: 16px; font-weight: 750; font-stretch: 104%; }
  .moment-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 8px; }
  .moment { font: inherit; color: var(--ink); background: var(--panel); border: 2px solid var(--axis); border-radius: 12px; padding: 9px 12px 10px; min-width: 0; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 10px; align-items: start; text-align: left; cursor: pointer; }
  .moment:hover { border-color: var(--ink); background: var(--page); }
  .moment[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: #fff; }
  .mo-year { font-size: 21px; font-weight: 820; font-stretch: 86%; line-height: 1.15; font-variant-numeric: tabular-nums; }
  .mo-text { display: grid; gap: 3px; min-width: 0; }
  .mo-title { font-size: 14.5px; font-weight: 700; line-height: 1.25; }
  .mo-detail { font-size: 13.5px; line-height: 1.35; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .moment[aria-pressed='true'] .mo-detail { color: #d5d9df; }
  .ends { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-variant-numeric: tabular-nums; }
  .in-real { display: block; color: var(--ink-2); }
  .how { font-size: 15px; color: var(--ink-2); }
  .numbers { display: grid; gap: 10px; border-top: 1px solid var(--rule); padding-top: 14px; container-type: inline-size; }
  .numbers .note b { color: var(--ink-2); }
  .ytable { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
  .ytable caption { text-align: left; font-weight: 750; font-size: 16px; padding: 0 0 4px; }
  .ytable th, .ytable td { padding: 8px 8px; border-bottom: 1px solid var(--grid); text-align: left; vertical-align: middle; }
  .ytable thead th { font-size: 13px; font-weight: 650; color: var(--muted); line-height: 1.25; }
  .ytable tbody th { font-weight: 400; }
  .ytable .num { text-align: right; }
  .ytable td.num { white-space: nowrap; }
  .ytable td.na { white-space: normal; color: var(--ink-2); }
  .b { display: flex; align-items: center; gap: 7px; font-weight: 700; line-height: 1.25; }
  .mdl { display: block; font-size: 13px; line-height: 1.3; color: var(--ink-2); }
  .mdl.in { padding-left: 17px; }
  /* the feature table: model above its value, the chosen year beside the first year */
  .tablewrap { overflow-x: auto; }
  .ytable.vs th, .ytable.vs td { vertical-align: top; }
  .v { display: block; font-weight: 750; white-space: nowrap; }
  tfoot .v { color: var(--ink); }
  .calc { font-size: 15px; line-height: 1.5; color: var(--ink-2); }
  .calc b { color: var(--ink); font-variant-numeric: tabular-nums; }
  @media (max-width: 420px) {
    .ytable.vs { font-size: 14px; }
    .ytable.vs th, .ytable.vs td { padding: 7px 4px; }
  }
  tr.sel th, tr.sel td { background: var(--page); }
  tr.sel th { box-shadow: inset 4px 0 0 var(--ink); }
  tr.sel td { font-weight: 750; }
  tfoot th, tfoot td { border-bottom: 0; font-weight: 650; color: var(--ink-2); }
  /* Four columns need up to about 400 pixels (a battery reads "6,000 mAh", and its change
     "1.57× (+57%)"), and about 440 with a wider fallback font. In a box narrower than 450, which is
     every phone and the narrowest two-column layouts, the change moves under the later value, so
     the table never has to scroll sideways and model names keep to one line. Each width shows the
     change once: in its own column, or in the cell. Last, so it wins over the rules above. */
  .vs-in { display: none; }
  @container (max-width: 449px) {
    .vs-col { display: none; }
    .vs-in { display: block; font-size: 13px; font-weight: 650; line-height: 1.3; color: var(--ink-2); }
    tr.sel .vs-in { color: var(--ink); }
    .ytable.vs th, .ytable.vs td { padding: 7px 3px; }
  }
  /* the narrowest boxes: a value may wrap between number and unit rather than widen the table */
  @container (max-width: 290px) {
    .v { white-space: normal; }
  }
</style>
