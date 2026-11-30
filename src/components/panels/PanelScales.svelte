<script>
  // Part 2, the whole phone: price growth weighed against feature growth, two years at a time.
  // This is where "features" first appear, so each one is defined here in plain language.
  import BalanceScales from '../BalanceScales.svelte';
  import Answer from '../Answer.svelte';
  import PartIcon from '../PartIcon.svelte';
  import Hint from '../Hint.svelte';
  import Flash from '../Flash.svelte';
  import AvgSpan from '../AvgSpan.svelte';
  import { tick } from 'svelte';
  import { BRANDS, SPECS, PHONE_PARTS, PRICE_MEASURE, specByKey, PRICE, FEATURE, fmtUSD, fmtPct, fmtRatio, fmtQuot, numWord, spanOf, TO, growth, periods, groupFig } from '../../lib/data.js';
  import { showResult } from '../../lib/motion.js';

  let { D, period = $bindable(null) } = $props();

  const P = $derived(periods(D));
  const G = $derived(P.map((p) => growth(D, p.start, p.end)));
  const all = $derived(growth(D, D.first, D.last));
  const allReal = $derived(growth(D, D.first, D.last, { real: true }));
  const shown = $derived(period === null ? { start: D.first, end: D.last, ...all } : { ...P[period], ...G[period] });
  const wins = $derived(G.filter((g) => g.fg > g.pg).length);
  // a tap on a scale puts its two years in the box under the scales, and that box on screen
  let readoutEl = $state();
  async function pickPeriod(i) {
    period = period === i ? null : i;
    await tick();
    showResult(readoutEl);
  }
  // the two features that grew most in the span on show
  const top = $derived([...SPECS].sort((a, b) => shown.ratio[b.key] - shown.ratio[a.key]).slice(0, 2));
  // Figures that sit side by side share one unit (see groupFig): the pair of big numbers, and
  // the two features named under them. "1.55× (+55%)" beside "3×"; "+21%" beside "+30%".
  const pair = $derived(groupFig([1 + shown.pg, 1 + shown.fg]));
  const topFig = $derived(groupFig(top.map((s) => shown.ratio[s.key])));
  // "+200%" spelled out: the five growth factors multiplied together, then the fifth root
  const factors = $derived([...SPECS].sort((a, b) => all.ratio[b.key] - all.ratio[a.key]).map((s) => all.ratio[s.key]));
  const product = $derived(factors.reduce((a, b) => a * b, 1));
  const pc = (v) => `${Math.round(v * 100)}%`;
  // feature growth follows the page's one rule: "3×" once it has at least doubled, a percent before that
  const doubled = $derived(1 + all.fg >= 2);
</script>

<h3 class="panel-title">Price growth against feature growth, two years at a time</h3>
<p class="guide">
  <b>How to read it:</b> each scale weighs two years for the average flagship: the {numWord(BRANDS.length)} brands’ phones of a year, added up and divided by {numWord(BRANDS.length)}. The orange dish
  holds how much the average launch price grew, the blue dish how much the five features grew. The side that grew more sinks, and a bigger difference tilts it further.
</p>
<div class="legend">
  <span><i class="sw" style="background:{PRICE}"></i>Price growth</span>
  <span><i class="sw" style="background:{FEATURE}"></i>Feature growth</span>
</div>

<Hint>Tap a scale to see those two years in the box below.</Hint>
<BalanceScales {D} windows={P} selected={period} onpick={pickPeriod} />

<div class="readout" aria-live="polite" bind:this={readoutEl}>
  <div class="ro-head">
    <p class="ro-when">{period === null ? `All ten years, ${D.first} to ${D.last}` : `Showing ${shown.start} to ${shown.end}`}</p>
    {#if period !== null}<button type="button" class="btn ro-all" onclick={() => (period = null)}>Show all ten years</button>{/if}
  </div>
  <Flash on={period} tag="div" class="ro-body">
    {@const pp = pair.parts(1 + shown.pg)}
    {@const pf = pair.parts(1 + shown.fg)}
    <div class="ro-nums">
      <div>
        <span class="ro-label"><i class="sw" style="background:{PRICE}"></i>Average launch price</span>
        <span class="ro-val">{pp.lead}{#if pp.extra}{' '}<small>({pp.extra})</small>{/if}</span>
        <span class="ro-sub"><AvgSpan m={PRICE_MEASURE} a={shown.A.price} b={shown.B.price} from={shown.start} to={shown.end} /></span>
      </div>
      <div>
        <span class="ro-label"><i class="sw" style="background:{FEATURE}"></i>The five features together</span>
        <span class="ro-val">{pf.lead}{#if pf.extra}{' '}<small>({pf.extra})</small>{/if}</span>
        <span class="ro-sub">the five growth figures combined into one (a geometric mean)</span>
      </div>
    </div>
    <p class="ro-most">
      Grew most, {shown.start} average {TO}{shown.end} average: {top.map((s) => `${s.thing} ${topFig.withSpan(shown.ratio[s.key], spanOf(s, shown.A[s.key], shown.B[s.key]))}`).join(', ')}.
    </p>
    <p class="ro-verdict">{shown.fg > shown.pg ? 'Features grew more than the price.' : 'The price grew more than features.'}</p>
  </Flash>
</div>

<Answer>
  <p>
    <b>Yes, on paper.</b> Features grew more than the price in {wins === P.length ? `all ${numWord(P.length)}` : `${numWord(wins)} of ${numWord(P.length)}`} two-year periods. From {D.first} to
    {D.last} the average launch price rose {pc(all.pg)}, from {fmtUSD(all.A.price)} to {fmtUSD(all.B.price)} ({pc(allReal.pg)} in {D.cpiBase} dollars, from
    {fmtUSD(allReal.A.price)} to {fmtUSD(allReal.B.price)}), while the five features together {doubled ? `reached ${fmtRatio(1 + all.fg)} their ${D.first} level` : `grew ${pc(all.fg)}`}.
  </p>
  <p>But “features” lumps five different things together. Tap a part of the phone to see how each one grew against the price.</p>
</Answer>

<section class="defs" aria-labelledby="defs-h">
  <h4 id="defs-h">The five features, in plain words</h4>
  <ul>
    {#each PHONE_PARTS as k}
      {@const s = specByKey[k]}
      <li>
        <span class="def-icon"><PartIcon name={k} size={20} /></span>
        <p><b>{s.name}</b>, in {s.unitLong}. {s.what} {s.higher}</p>
      </li>
    {/each}
  </ul>
  <p class="note">
    <b>How “the five features together” is worked out:</b> each feature’s {D.last} average is divided by its {D.first} average ({factors.map((f) => fmtQuot(f)).join(', ')}). The five results are
    multiplied ({fmtQuot(product)}) and the fifth root is taken: {fmtQuot(1 + all.fg)}, {doubled ? `shown as ${fmtRatio(1 + all.fg)}` : `which is ${fmtPct(all.fg)}`}. This geometric mean keeps one fast-growing feature from deciding the result. The
    price is the launch price in launch-year dollars.
  </p>
</section>

<style>
  .ro-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; min-height: 36px; }
  .ro-when { font-size: 15px; font-weight: 700; color: var(--ink-2); }
  .ro-all { min-height: 36px; padding: 5px 12px; }
  .readout :global(.ro-body) { display: grid; gap: 8px; }
  .ro-nums { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .ro-nums > div { display: grid; gap: 1px; align-content: start; }
  .ro-label { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; color: var(--ink-2); line-height: 1.3; }
  .ro-val { font-size: clamp(30px, 4.4vw, 44px); font-weight: 800; font-stretch: 82%; line-height: 1.05; font-variant-numeric: tabular-nums; }
  /* the percent that follows a multiple under 2: the same figure in the other unit, so it is smaller */
  .ro-val small { font-size: 0.5em; font-weight: 750; white-space: nowrap; }
  .ro-sub { font-size: 14px; color: var(--ink-2); line-height: 1.35; font-variant-numeric: tabular-nums; }
  .ro-most { font-size: 14.5px; line-height: 1.4; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .ro-verdict { font-weight: 700; }
  .defs .note b { color: var(--ink-2); }
  .defs { border-top: 1px solid var(--rule); padding-top: 16px; display: grid; gap: 10px; }
  h4 { margin: 0; font-size: 17px; font-weight: 750; font-stretch: 104%; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px; align-items: start; }
  li p { font-size: 15px; line-height: 1.45; color: var(--ink-2); }
  li p b { color: var(--ink); }
  .def-icon { width: 32px; height: 32px; border-radius: 9px; background: var(--feature-soft); color: #1c5cab; display: grid; place-items: center; }
</style>
