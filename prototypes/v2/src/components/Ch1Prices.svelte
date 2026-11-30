<script>
  // Chapter 1: launch price of each brand's base flagship, 2015–2025 (line chart, scroll-driven).
  import * as d3 from 'd3';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import StepCards from './StepCards.svelte';
  import TryIt from './TryIt.svelte';
  import Tooltip from './Tooltip.svelte';
  import Seg from './Seg.svelte';
  import { BRANDS, BRAND_COLOR, fmtUSD, byBrand, phonesIn } from '../lib/data.js';
  import { dur } from '../lib/motion.js';

  let { D } = $props();
  let step = $state(0);
  let mode = $state('nominal');
  $effect(() => {
    mode = step >= 4 ? 'real' : 'nominal';
  });
  const real = $derived(mode === 'real');

  const series = $derived(BRANDS.map((b) => ({ brand: b, pts: byBrand(D, b) })));
  const target = $derived(series.map((s) => s.pts.map((p) => (real ? p.real : p.price))));
  const vals = new Tween([], { duration: dur(800), easing: cubicOut });
  const top = new Tween(1050, { duration: dur(800), easing: cubicOut });
  let started = false;
  $effect(() => {
    const t = target;
    if (!started) { vals.set(t, { duration: 0 }); started = true; } else vals.target = t;
    top.target = real ? 1300 : 1050;
  });

  // Numbers quoted in the steps, straight from the data.
  const y0 = $derived(phonesIn(D, D.first));
  const lo0 = $derived(d3.least(y0, (p) => p.price));
  const hi0 = $derived(d3.greatest(y0, (p) => p.price));
  const apple0 = $derived(byBrand(D, 'Apple')[0]);
  const appleN = $derived(byBrand(D, 'Apple').at(-1));
  const op = $derived(byBrand(D, 'OnePlus'));
  const gg = $derived(byBrand(D, 'Google'));
  const s20 = $derived(byBrand(D, 'Samsung').find((p) => p.model === 'Galaxy S20'));
  const realCut = $derived(appleN.real / apple0.real - 1);

  const steps = $derived([
    `<strong>In ${D.first}, a flagship could cost ${fmtUSD(lo0.price)} or ${fmtUSD(hi0.price)}.</strong><p>The ${lo0.model} sold for about half the price of an ${hi0.model} or a Galaxy S6. That is a ${fmtUSD(hi0.price - lo0.price)} gap between the cheapest and the priciest flagship.</p>`,
    `<strong>Then the cheap phones caught up.</strong><p>OnePlus went from ${fmtUSD(op[0].price)} to ${fmtUSD(op.at(-1).price)} in ten years. Google went from ${fmtUSD(gg[0].price)} for the ${gg[0].model} to ${fmtUSD(gg.at(-1).price)} for the ${gg.at(-1).model}.</p>`,
    `<strong>The expensive phones barely moved.</strong><p>Apple and Samsung charged ${fmtUSD(apple0.price)} in ${D.first} and ${fmtUSD(appleN.price)} in ${D.last}. Samsung tried ${fmtUSD(s20.price)} for the Galaxy S20 in 2020, then cut $200 off the S21 a year later.</p>`,
    `<strong>By 2024, all four brands launched at $799.</strong><p>The grey band shows the gap between the cheapest and the priciest flagship each year. It shrank from ${fmtUSD(hi0.price - lo0.price)} to nothing.</p>`,
    `<strong>After inflation, the iPhone and the Galaxy got cheaper.</strong><p>${fmtUSD(apple0.price)} in ${D.first} is about ${fmtUSD(apple0.real)} in ${D.cpiBase} dollars, so the ${appleN.model} and Galaxy S25 cost ${Math.round(-realCut * 100)}% less than their ${D.first} ancestors.</p><p>If price no longer tells these phones apart, what does?</p>`,
  ]);

  const focus = $derived(step === 1 ? ['OnePlus', 'Google'] : step === 2 ? ['Apple', 'Samsung'] : BRANDS);
  const showLines = $derived(step >= 1);

  let w = $state(0);
  let h = $state(0);
  const m = $derived({ t: 18, r: w < 560 ? 104 : 132, b: 30, l: 50 });
  const x = $derived(d3.scaleLinear([D.first, D.last], [m.l, Math.max(m.l + 40, w - m.r)]));
  const y = $derived(d3.scaleLinear([250, top.current], [Math.max(m.t + 40, h - m.b), m.t]));
  const line = $derived(d3.line().x((d, i) => x(D.years[i])).y((d) => y(d)));
  const area = $derived(d3.area().x((d) => x(d[0])).y0((d) => y(d[1])).y1((d) => y(d[2])));
  const band = $derived(vals.current.length ? D.years.map((yr, i) => [yr, d3.min(vals.current, (a) => a[i]), d3.max(vals.current, (a) => a[i])]) : []);
  const xTicks = $derived(D.years.filter((yr, i) => w > 620 || i % 2 === 0));
  const at = (brand, year) => vals.current[BRANDS.indexOf(brand)]?.[D.years.indexOf(year)];

  // End labels, nudged apart so equal prices do not overlap.
  const ends = $derived.by(() => {
    if (!vals.current.length || !h) return [];
    const L = series
      .map((s, bi) => ({ brand: s.brand, v: vals.current[bi].at(-1), y0: y(vals.current[bi].at(-1)) }))
      .sort((a, b) => a.y0 - b.y0);
    L.forEach((l, i) => (l.y = i === 0 ? l.y0 : Math.max(l.y0, L[i - 1].y + 19)));
    const over = L.at(-1).y - (h - m.b);
    if (over > 0) L.forEach((l) => (l.y -= over));
    return L;
  });

  let tip = $state({ show: false, x: 0, y: 0, p: null });
</script>

<section class="chapter wrap" id="prices">
  <div class="chapter-head">
    <p class="kicker">Part 1 of 4: price</p>
    <h2>The cheap flagship disappeared</h2>
    <p class="dek">Launch price of each brand’s base flagship phone, {D.first} to {D.last}. Scroll to follow the story.</p>
  </div>

  <div class="scrolly">
    <div class="graphic">
      <div class="graphic-inner">
        <div class="chart-head">
          <div class="legend" aria-label="Brands">
            {#each BRANDS as b}<span><i class="sw" style="background:{BRAND_COLOR[b]}"></i>{b}</span>{/each}
          </div>
          <Seg label="Price shown" bind:value={mode} options={[{ value: 'nominal', label: 'Launch price' }, { value: 'real', label: `In ${D.cpiBase} dollars` }]} />
        </div>
        <div class="chart-box" bind:clientWidth={w} bind:clientHeight={h}>
          {#if w && h && vals.current.length}
            <svg role="img" aria-label="Line chart of flagship launch prices by brand from {D.first} to {D.last}">
              {#each y.ticks(5) as t}
                <g class="tick">
                  <line class="gridline" x1={m.l} x2={w - m.r + 8} y1={y(t)} y2={y(t)} />
                  <text x={m.l - 8} y={y(t) + 4} text-anchor="end">{fmtUSD(t)}</text>
                </g>
              {/each}
              {#each xTicks as yr}
                <g class="tick"><text x={x(yr)} y={h - m.b + 20} text-anchor="middle">{yr}</text></g>
              {/each}
              <line class="axisline" x1={m.l} x2={w - m.r + 8} y1={h - m.b} y2={h - m.b} />

              <path d={area(band)} fill="#dfe3e9" opacity={step >= 3 ? 0.8 : 0} style="transition: opacity .5s" />

              {#each series as s, bi}
                {@const on = focus.includes(s.brand)}
                <path
                  d={line(vals.current[bi])}
                  fill="none"
                  stroke={BRAND_COLOR[s.brand]}
                  stroke-width={on && step !== 0 ? 3 : 2}
                  stroke-linejoin="round"
                  stroke-linecap="round"
                  pathLength="1"
                  stroke-dasharray="1"
                  stroke-dashoffset={showLines ? 0 : 1}
                  opacity={on ? 1 : 0.18}
                  style="transition: stroke-dashoffset {dur(1400)}ms ease-in-out, opacity .4s"
                />
                {#each s.pts as p, i}
                  {@const visible = showLines || i === 0}
                  <circle cx={x(p.year)} cy={y(vals.current[bi][i])} r="4.5" fill={BRAND_COLOR[s.brand]} stroke="#fff" stroke-width="2" opacity={visible ? (on ? 1 : 0.18) : 0} style="transition: opacity .4s" />
                  {#if visible}
                    <circle
                      cx={x(p.year)}
                      cy={y(vals.current[bi][i])}
                      r="11"
                      fill="transparent"
                      role="presentation"
                      onpointerenter={() => (tip = { show: true, x: x(p.year), y: y(vals.current[bi][i]), p })}
                      onpointerleave={() => (tip = { ...tip, show: false })}
                    />
                  {/if}
                {/each}
              {/each}

              <!-- direct labels at the line ends -->
              {#if showLines}
                {#each ends as l}
                  <g opacity={focus.includes(l.brand) ? 1 : 0.3} style="transition: opacity .4s">
                    {#if Math.abs(l.y - l.y0) > 2}<line x1={x(D.last) + 6} x2={x(D.last) + 14} y1={l.y0} y2={l.y} stroke={BRAND_COLOR[l.brand]} stroke-width="1.5" />{/if}
                    <circle cx={x(D.last) + 20} cy={l.y} r="4" fill={BRAND_COLOR[l.brand]} />
                    <text x={x(D.last) + 29} y={l.y + 4.5} style="fill: var(--ink); font-weight: 600">{l.brand} <tspan style="font-weight:400; fill: var(--ink-2)">{fmtUSD(l.v)}</tspan></text>
                  </g>
                {/each}
              {/if}

              <!-- annotations -->
              {#if step === 0}
                {@const ya = y(at(lo0.brand, D.first))}
                {@const yb = y(at(hi0.brand, D.first))}
                {@const bx = x(D.first) + 16}
                <g class="anno">
                  <path d="M{bx - 5},{ya} H{bx} V{yb} H{bx - 5}" fill="none" stroke="var(--ink)" stroke-width="1.5" />
                  <text x={bx + 8} y={(ya + yb) / 2 - 2} style="fill: var(--ink); font-weight: 700">{fmtUSD(hi0.price - lo0.price)} gap</text>
                  <text x={bx + 8} y={(ya + yb) / 2 + 15}>cheapest to priciest</text>
                </g>
              {/if}
              {#if step === 2}
                <g class="anno">
                  <text x={x(2020)} y={y(at('Samsung', 2020)) - 14} text-anchor="middle" style="fill: var(--ink); font-weight: 700">Galaxy S20: {fmtUSD(s20.price)}</text>
                  <text x={x(2021) + 8} y={y(at('Samsung', 2021)) + 24} style="fill: var(--ink)">S21: cut to $799</text>
                </g>
              {/if}
              {#if step === 3}
                {@const py = y(at('Apple', 2024))}
                {@const ly = y(960)}
                <g class="anno">
                  <line x1={x(2024)} x2={x(2024)} y1={py - 9} y2={ly + 6} stroke="var(--ink)" stroke-width="1.5" />
                  <text x={x(2024)} y={ly} text-anchor="middle" style="fill: var(--ink); font-weight: 700">2024: all four at $799</text>
                </g>
              {/if}
              {#if step === 4 && real && w >= 520}
                {@const py = y(at('Apple', D.first))}
                {@const ly = y(1180)}
                <g class="anno">
                  <line x1={x(D.first)} x2={x(D.first)} y1={py - 9} y2={ly + 6} stroke="var(--ink)" stroke-width="1.5" />
                  <text x={x(D.first) - 4} y={ly - 16} style="fill: var(--ink); font-weight: 700">{apple0.model} and Galaxy S6: {fmtUSD(apple0.real)}</text>
                  <text x={x(D.first) - 4} y={ly} style="fill: var(--ink-2)">in {D.cpiBase} dollars</text>
                </g>
              {/if}
            </svg>
            <Tooltip show={tip.show} x={tip.x} y={tip.y} width={w}>
              {#if tip.p}
                <div class="tip-h">{tip.p.model}</div>
                <div class="tip-s">{tip.p.brand}, launched {tip.p.year}</div>
                <div>Launch price <b>{fmtUSD(tip.p.price)}</b></div>
                <div>In {D.cpiBase} dollars <b>{fmtUSD(tip.p.real)}</b></div>
              {/if}
            </Tooltip>
          {/if}
        </div>
        <TryIt>Hover a dot to see the phone and its price. Switch between <b>Launch price</b> and <b>In {D.cpiBase} dollars</b> at the top right.</TryIt>
      </div>
    </div>
    <StepCards {steps} bind:step />
  </div>
</section>
