<script>
  // Part 2, the whole phone: price growth weighed against feature growth, two years at a time.
  // This is where "features" first appear, so each one is defined here in plain language.
  import BalanceScales from '../BalanceScales.svelte';
  import Answer from '../Answer.svelte';
  import PartIcon from '../PartIcon.svelte';
  import { SPECS, PHONE_PARTS, specByKey, PRICE, FEATURE, fmtUSD, fmtPct, fmtRatio, foldWords, numWord, growth, periods } from '../../lib/data.js';

  let { D, period = $bindable(null) } = $props();

  const P = $derived(periods(D));
  const G = $derived(P.map((p) => growth(D, p.start, p.end)));
  const all = $derived(growth(D, D.first, D.last));
  const allReal = $derived(growth(D, D.first, D.last, { real: true }));
  const shown = $derived(period === null ? { start: D.first, end: D.last, ...all } : { ...P[period], ...G[period] });
  const wins = $derived(G.filter((g) => g.fg > g.pg).length);
  // the two features that grew most in the span on show
  const top = $derived([...SPECS].sort((a, b) => shown.ratio[b.key] - shown.ratio[a.key]).slice(0, 2));
</script>

<h3 class="panel-title">Price growth against feature growth, two years at a time</h3>
<p class="guide">
  <b>How to read it:</b> each scale weighs two years for the average flagship of the four brands. The orange dish holds how much the launch price grew, the blue dish how much the five
  features grew. The side that grew more sinks.
</p>
<div class="legend">
  <span><i class="sw" style="background:{PRICE}"></i>Price growth</span>
  <span><i class="sw" style="background:{FEATURE}"></i>Feature growth</span>
</div>

<BalanceScales {D} windows={P} selected={period} onpick={(i) => (period = period === i ? null : i)} />
<p class="note">Tap a scale to read those two years. Tap it again to go back to all ten.</p>

<div class="readout" aria-live="polite">
  <p class="ro-when">{period === null ? `All ten years, ${D.first} to ${D.last}` : `${shown.start} to ${shown.end}`}</p>
  <div class="ro-nums">
    <div>
      <span class="ro-label"><i class="sw" style="background:{PRICE}"></i>Average launch price</span>
      <span class="ro-val">{fmtPct(shown.pg)}</span>
      <span class="ro-sub">{fmtUSD(shown.A.price)} → {fmtUSD(shown.B.price)}</span>
    </div>
    <div>
      <span class="ro-label"><i class="sw" style="background:{FEATURE}"></i>The five features</span>
      <span class="ro-val">{fmtPct(shown.fg)}</span>
      <span class="ro-sub">most: {top.map((s) => `${s.noun} ${fmtRatio(shown.ratio[s.key])}`).join(', ')}</span>
    </div>
  </div>
  <p class="ro-verdict">{shown.fg > shown.pg ? 'Features grew faster than the price.' : 'The price grew faster than features.'}</p>
</div>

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
  <p class="note">“Feature growth” is the average growth of these five numbers. The price is the launch price in U.S. dollars.</p>
</section>

<Answer>
  <p>
    <b>Yes, on paper.</b> Features grew faster than the price in {wins === P.length ? `all ${numWord(P.length)}` : `${numWord(wins)} of ${numWord(P.length)}`} two-year periods. Over the decade the
    average launch price rose {foldWords(1 + all.pg)} ({foldWords(1 + allReal.pg)} after inflation) while the five features together grew {foldWords(1 + all.fg)}.
  </p>
  <p>But “features” lumps five different things together. Tap a part of the phone to see how each one grew against the price.</p>
</Answer>

<style>
  .ro-when { font-size: 15px; font-weight: 700; color: var(--ink-2); }
  .ro-nums { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .ro-nums > div { display: grid; gap: 1px; align-content: start; }
  .ro-label { display: inline-flex; align-items: center; gap: 6px; font-size: 14px; color: var(--ink-2); line-height: 1.3; }
  .ro-val { font-size: clamp(30px, 4.4vw, 44px); font-weight: 800; font-stretch: 82%; line-height: 1.05; font-variant-numeric: tabular-nums; }
  .ro-sub { font-size: 14px; color: var(--ink-2); line-height: 1.35; font-variant-numeric: tabular-nums; }
  .ro-verdict { font-weight: 700; }
  .defs { border-top: 1px solid var(--rule); padding-top: 16px; display: grid; gap: 10px; }
  h4 { margin: 0; font-size: 17px; font-weight: 750; font-stretch: 104%; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 10px; align-items: start; }
  li p { font-size: 15px; line-height: 1.45; color: var(--ink-2); }
  li p b { color: var(--ink); }
  .def-icon { width: 32px; height: 32px; border-radius: 9px; background: var(--feature-soft); color: #1c5cab; display: grid; place-items: center; }
</style>
