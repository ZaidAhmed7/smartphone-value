<script>
  // Chapter 4: ZA2 Upgrade Staircase. Each new model is one step: the flat (blue) tread is how
  // much better it was than the model before, the (orange) riser is how much more it cost.
  import * as d3 from 'd3';
  import { fade } from 'svelte/transition';
  import StepCards from './StepCards.svelte';
  import TryIt from './TryIt.svelte';
  import Tooltip from './Tooltip.svelte';
  import Seg from './Seg.svelte';
  import { BRANDS, BRAND_COLOR, PRICE, FEATURE, fmtUSD, fmtPct, upgrades, upgradeSummary } from '../lib/data.js';
  import { dur } from '../lib/motion.js';

  let { D } = $props();
  let step = $state(0);
  let brand = $state('Apple');
  $effect(() => {
    if (step < 4) brand = BRANDS[step];
  });

  const ups = $derived(Object.fromEntries(BRANDS.map((b) => [b, upgrades(D, b)])));
  const summary = $derived(upgradeSummary(D));
  const android = $derived(summary.filter((s) => s.brand !== 'Apple'));
  const smallN = $derived(d3.sum(android, (s) => s.small));
  const allN = $derived(d3.sum(android, (s) => s.n));
  const appleS = $derived(summary.find((s) => s.brand === 'Apple'));
  const pc = (v) => `${Math.round(v * 100)}%`;
  const find = (b, model) => ups[b].find((u) => u.p.model === model);
  const flatApple = $derived(ups.Apple.filter((u) => u.p.year > 2020));

  const steps = $derived([
    `<strong>Read a step like this.</strong><p>The flat <b>blue tread</b> is how much better a new model was than the one before. The <b>orange riser</b> is how much more it cost. Wide and flat is a good upgrade.</p><p>Since the iPhone 12, every iPhone launched at $799, so Apple’s stairs run flat: each new model added ${pc(d3.min(flatApple, (u) => u.gain))} to ${pc(d3.max(flatApple, (u) => u.gain))} more spec for nothing extra.</p>`,
    `<strong>Samsung: two big price jumps, then small steps.</strong><p>The Galaxy S10 cost ${fmtUSD(find('Samsung', 'Galaxy S10').dPrice)} more for ${pc(find('Samsung', 'Galaxy S10').gain)} more spec, and the S20 another ${fmtUSD(find('Samsung', 'Galaxy S20').dPrice)} for ${pc(find('Samsung', 'Galaxy S20').gain)}. The S21 cut $200, and some memory with it. Since 2023 each new Galaxy added only 1% to 8%.</p>`,
    `<strong>Google got cheaper and better at once.</strong><p>The Pixel 5 and Pixel 6 each cut $100 and added more than 30% more spec. Then three of the next four Pixels added 1% or less.</p>`,
    `<strong>OnePlus paid for its big leaps.</strong><p>The OnePlus 7 Pro cost $140 more for ${pc(find('OnePlus', 'OnePlus 7 Pro').gain)} more spec. The 10 Pro cost $170 more for just ${pc(find('OnePlus', 'OnePlus 10 Pro').gain)}, and a year later the OnePlus 11 dropped $200.</p>`,
    `<strong>So skip a year.</strong><p>At Samsung, Google and OnePlus, ${smallN} of ${allN} new models added less than 5% to the spec sheet of the one before.</p><p>Two years apart, the typical gain was ${pc(d3.min(android, (s) => s.two))} to ${pc(d3.max(android, (s) => s.two))} for those brands and ${pc(appleS.two)} for Apple.</p>`,
  ]);

  // ---- staircase geometry ----
  let w = $state(0);
  let h = $state(0);
  const m = $derived({ t: 22, r: 18, b: 44, l: 54 });
  const maxCum = $derived(d3.max(BRANDS, (b) => d3.max(ups[b], (u) => u.cum)));
  const x = $derived(d3.scaleLog([0.95, maxCum * 1.08], [m.l, Math.max(m.l + 60, w - m.r)]));
  const y = $derived(d3.scaleLinear([250, 1050], [Math.max(m.t + 60, h - m.b), m.t]));
  function segs(b) {
    const u = ups[b];
    const out = [];
    for (let i = 1; i < u.length; i++) {
      out.push({ kind: 'tread', x1: x(u[i - 1].cum), x2: x(u[i].cum), y1: y(u[i - 1].p.price), y2: y(u[i - 1].p.price) });
      out.push({ kind: 'riser', x1: x(u[i].cum), x2: x(u[i].cum), y1: y(u[i - 1].p.price), y2: y(u[i].p.price) });
    }
    return out;
  }
    const NOTABLE = {
    Apple: ['iPhone 6s', 'iPhone XR', 'iPhone 12', 'iPhone 17'],
    Samsung: ['Galaxy S6', 'Galaxy S10', 'Galaxy S20', 'Galaxy S21', 'Galaxy S25'],
    Google: ['Nexus 6P', 'Pixel 3', 'Pixel 6', 'Pixel 10'],
    OnePlus: ['OnePlus 2', 'OnePlus 7 Pro', 'OnePlus 10 Pro', 'OnePlus 11', 'OnePlus 13'],
  };
  const change = (u) => (u.prev ? `${u.dPrice > 0 ? '+' : u.dPrice < 0 ? '−' : '±'}${fmtUSD(Math.abs(u.dPrice))}, ${fmtPct(u.gain)} spec` : `${fmtUSD(u.p.price)}, the start`);
  const xTicks = [1, 1.5, 2, 3, 4];
  let tip = $state({ show: false, x: 0, y: 0, u: null });

  // ---- summary bars ----
  let sw = $state(0);
  const sx = $derived(d3.scaleLinear([0, d3.max(summary, (s) => s.two) * 1.1], [0, Math.max(40, sw - 230)]));
</script>

<section class="chapter wrap" id="upgrades">
  <div class="chapter-head">
    <p class="kicker">Part 4 of 4: upgrades</p>
    <h2>Is a new phone every year worth it?</h2>
    <p class="dek">The upgrade staircase: every new model is one step. Its width is how much better it was than the last model, its height how much more it cost.</p>
  </div>

  <div class="scrolly">
    <div class="graphic">
      <div class="graphic-inner">
        {#if step < 4}
          <div class="chart-head">
            <Seg label="Brand" bind:value={brand} options={BRANDS.map((b) => ({ value: b, label: b }))} swatch={(b) => BRAND_COLOR[b]} />
            <div class="legend">
              <span><i class="sw line" style="background:{FEATURE}"></i>Tread: how much better</span>
              <span><i class="sw line" style="background:{PRICE}"></i>Riser: price change</span>
            </div>
          </div>
          <div class="chart-box" bind:clientWidth={w} bind:clientHeight={h} in:fade={{ duration: dur(300) }}>
            {#if w && h}
              <svg role="img" aria-label="Upgrade staircase for {brand}">
                {#each y.ticks(5) as t}
                  <g class="tick"><line class="gridline" x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} /><text x={m.l - 8} y={y(t) + 4} text-anchor="end">{fmtUSD(t)}</text></g>
                {/each}
                {#each xTicks.filter((t) => t <= maxCum * 1.08) as t}
                  <g class="tick"><text x={x(t)} y={h - m.b + 18} text-anchor="middle">{t}×</text></g>
                {/each}
                <line class="axisline" x1={m.l} x2={w - m.r} y1={h - m.b} y2={h - m.b} />
                <text x={w - m.r} y={h - 6} text-anchor="end" style="font-size:12px; fill: var(--muted)">Spec sheet compared with the brand’s {D.first} phone →</text>

                {#if w >= 520}<text x={m.l} y={m.t - 10} style="font-size:12px; fill: var(--muted)">Launch price</text>{/if}
                {#each segs(brand) as s}
                  <line x1={s.x1} x2={s.x2} y1={s.y1} y2={s.y2} stroke={s.kind === 'tread' ? FEATURE : PRICE} stroke-width="5" stroke-linecap="round" />
                {/each}
                {#each ups[brand] as u, i}
                  {@const px = x(u.cum)}
                  {@const py = y(u.p.price)}
                  <circle cx={px} cy={py} r="5.5" fill="var(--panel)" stroke="var(--ink)" stroke-width="2.2" />
                  {#if w >= 520 ? NOTABLE[brand].includes(u.p.model) : i === 0 || i === ups[brand].length - 1}
                    {@const pos = i === 0 ? 'start' : u.dPrice < 0 ? 'drop' : 'rise'}
                    {@const tx = pos === 'rise' ? px - 12 : px + 12}
                    {@const ty = pos === 'rise' ? py - 28 : py + 22}
                    <g style="pointer-events: none">
                      <text x={tx} y={ty} text-anchor={pos === 'rise' ? 'end' : 'start'} style="fill: var(--ink); font-weight: 700">{u.p.model}</text>
                      {#if w >= 520}<text x={tx} y={ty + 16} text-anchor={pos === 'rise' ? 'end' : 'start'} style="font-size: 12.5px">{change(u)}</text>{/if}
                    </g>
                  {/if}
                  <circle cx={px} cy={py} r="14" fill="transparent" role="presentation" onpointerenter={() => (tip = { show: true, x: px, y: py, u })} onpointerleave={() => (tip = { ...tip, show: false })} />
                {/each}
              </svg>
              <Tooltip show={tip.show} x={tip.x} y={tip.y} width={w}>
                {#if tip.u}
                  <div class="tip-h">{tip.u.p.model}</div>
                  <div class="tip-s">{tip.u.p.brand}, {tip.u.p.year}, launched at {fmtUSD(tip.u.p.price)}</div>
                  {#if tip.u.prev}
                    <div>vs. {tip.u.prev.model}: price <b>{tip.u.dPrice >= 0 ? '+' : '−'}{fmtUSD(Math.abs(tip.u.dPrice))}</b>, specs <b>{fmtPct(tip.u.gain)}</b></div>
                  {/if}
                {/if}
              </Tooltip>
            {/if}
          </div>
          <TryIt>Pick a brand above. Hover a phone to see what it cost and gained over the model before it.</TryIt>
        {:else}
          <div class="chart-head">
            <p class="chart-title">Typical spec gain from an upgrade, {D.first} to {D.last}</p>
            <div class="legend">
              <span><i class="sw" style="background:#9ec5f4"></i>After one year</span>
              <span><i class="sw" style="background:{FEATURE}"></i>After two years</span>
            </div>
          </div>
          <div class="summary" bind:clientWidth={sw} in:fade={{ duration: dur(300) }}>
            {#each summary as s}
              <div class="srow">
                <p class="sbrand"><i class="sw" style="background:{BRAND_COLOR[s.brand]}"></i>{s.brand}</p>
                <div class="sbars">
                  <div class="sbar"><span style="width:{sx(s.one)}px; background:#9ec5f4"></span><b>{pc(s.one)}</b></div>
                  <div class="sbar"><span style="width:{sx(s.two)}px; background:{FEATURE}"></span><b>{pc(s.two)}</b></div>
                </div>
                <p class="ssmall">{s.small} of {s.n} yearly upgrades added under 5%</p>
              </div>
            {/each}
            <p class="note">Typical = the median upgrade across the decade. Spec gain = the average growth of storage, memory, camera megapixels, battery and screen size.</p>
          </div>
        {/if}
      </div>
    </div>
    <StepCards {steps} bind:step />
  </div>
</section>

<style>
  .summary { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 22px; }
  .srow { display: grid; grid-template-columns: 110px minmax(0, 1fr); gap: 4px 14px; align-items: center; }
  .sbrand { font-weight: 700; display: flex; align-items: center; gap: 8px; }
  .sbars { display: grid; gap: 5px; }
  .sbar { display: flex; align-items: center; gap: 8px; font-size: 15px; }
  .sbar span { display: block; height: 18px; border-radius: 0 4px 4px 0; transition: width 0.6s; }
  .ssmall { grid-column: 2; font-size: 13px; color: var(--muted); }
  @media (max-width: 600px) {
    .summary { gap: 10px; justify-content: flex-start; }
    .srow { grid-template-columns: 1fr; }
    .ssmall { grid-column: 1; }
    .sbar span { height: 12px; }
    .sbar { font-size: 13px; }
    .summary .note { display: none; }
  }
</style>
