<script>
  // Part 3, the whole phone: the feature fingerprint. Every name and value is plain text at
  // full contrast, with a one-sentence guide above it and the takeaway below it. A second line
  // says exactly which phones are averaged, and a note under the takeaway works one figure
  // through from the eight phones' values, so "8×" or "+69%" is never left on its own.
  import Fingerprint from '../Fingerprint.svelte';
  import Answer from '../Answer.svelte';
  import Hint from '../Hint.svelte';
  import { BRANDS, SPECS, FEATURE, PRICE, PRICE_MEASURE, fmtRatio, fmtQuot, fmtMult, groupFig, saidVs, spanOf, usdSpan, listAnd, numWord, growth, phonesIn } from '../../lib/data.js';

  let { D, onopen } = $props();

  const g = $derived(growth(D, D.first, D.last));
  // the same ten years with every launch price in base-year dollars
  const gReal = $derived(growth(D, D.first, D.last, { real: true }));
  const ranked = $derived([...SPECS].sort((a, b) => g.ratio[b.key] - g.ratio[a.key]));
  const top = $derived(ranked[0]);
  const base = $derived(`the ${D.first} average`);
  // The figures in the takeaway are read as one list, like the rows of the chart, so they share
  // one unit (see groupFig): "memory 4× (2.75 GB → 11 GB)", "battery capacity 1.69× (+69%; 2,754 mAh → 4,666 mAh)".
  const fig = $derived(groupFig([...SPECS.map((s) => g.ratio[s.key]), 1 + g.pg]));
  const item = (s) => `${s.thing} ${fig.withSpan(g.ratio[s.key], spanOf(s, g.A[s.key], g.B[s.key]))}`;
  const mid = $derived(ranked.slice(1, 3));
  const small = $derived(ranked.slice(3));
  // which features grew less than the price: in launch-year dollars, and in base-year dollars
  const below = $derived(ranked.filter((s) => g.ratio[s.key] - 1 < g.pg));
  const belowReal = $derived(ranked.filter((s) => g.ratio[s.key] - 1 < gReal.pg));
  const pc = (v) => `${Math.round(v * 100)}%`;
  // how much thicker the thickest line is than the next one, in words: "twice", or "1.5 times"
  const thicker = $derived.by(() => {
    const k = g.ratio[ranked[0].key] / g.ratio[ranked[1].key];
    return Math.abs(k - 2) < 0.05 ? 'twice' : `${fmtQuot(k)} times`;
  });
  const group = (y) => listAnd(phonesIn(D, y).map((p) => p.model));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // one figure worked through from the phones' own values, in the order the phones are named above:
  // "(16 + 32 + 32 + 16) ÷ 4 = 24 GB"
  const sum = (y, s, avg) => {
    const v = phonesIn(D, y);
    return `(${v.map((p) => s.num(p[s.key])).join(' + ')}) ÷ ${v.length} = ${s.fmt(avg)}`;
  };
  // and one figure that is written as a percent, to say what its baseline is
  const pctEx = $derived(ranked.find((s) => g.ratio[s.key] > 1 && g.ratio[s.key] < 2));
</script>

<h3 class="panel-title">The feature fingerprint, {D.first} to {D.last}</h3>
<p class="guide">
  <b>How to read it:</b> each line is one feature of the average flagship. Its thickness is the {D.last} average as a multiple of the {D.first} average, so the {ranked[0].thing} line
  ({fmtRatio(g.ratio[ranked[0].key])}) is {thicker} as thick as the {ranked[1].thing} line ({fmtRatio(g.ratio[ranked[1].key])}).
</p>
<p class="note who">
  <b>What is compared:</b> the average of the {numWord(BRANDS.length)} {D.first} flagships ({group(D.first)}) with the average of the {numWord(BRANDS.length)} {D.last} flagships ({group(D.last)}).
</p>
<div class="legend">
  <span><i class="sw line" style="background:{FEATURE}"></i>A feature</span>
  <span><i class="sw line" style="background:{PRICE}"></i>The launch price, for comparison</span>
</div>

<Hint>Tap a row, or the same part on the phone, to compare the four brands and see the phones behind its number.</Hint>
<Fingerprint {D} from={D.first} to={D.last} pricerow {onopen} />

<Answer>
  <p>
    <b>{cap(top.thing)} grew the most: the {D.last} average {saidVs(g.ratio[top.key], base)}</b> ({spanOf(top, g.A[top.key], g.B[top.key])}). Then {listAnd(mid.map(item))}.
    {cap(listAnd(small.map(item)))} grew least.
  </p>
  <p>
    The {D.last} average launch price {saidVs(1 + g.pg, base)} in launch-year dollars ({spanOf(PRICE_MEASURE, g.A.price, g.B.price)}), and
    {below.length ? `only ${listAnd(below.map((s) => s.thing))} grew less than that` : 'every feature grew more than that'}. In {D.cpiBase} dollars the price rose {pc(gReal.pg)} ({usdSpan(
      gReal.A.price,
      gReal.B.price
    )}){belowReal.length ? `, and ${listAnd(belowReal.map((s) => s.thing))} grew less than that` : `, less than all ${numWord(SPECS.length)} features`}.
    The brands also differ feature by feature, so the next thing to check is who leads in what.
  </p>
</Answer>

<p class="note who how">
  <b>How a figure is worked out:</b> take {top.thing}. {D.first}: {sum(D.first, top, g.A[top.key])}. {D.last}: {sum(D.last, top, g.B[top.key])}. Then {fmtQuot(g.B[top.key])} ÷
  {fmtQuot(g.A[top.key])} = {fmtQuot(g.ratio[top.key])}, shown as {fmtRatio(g.ratio[top.key])}.
  {#if pctEx}A figure such as {fig.label(g.ratio[pctEx.key])} means the {D.last} average is {fig.big ? `${fmtMult(g.ratio[pctEx.key])} times the ${D.first} average, which is ` : ''}{Math.round(
      (g.ratio[pctEx.key] - 1) * 100
    )}% above {fig.big ? 'it' : `the ${D.first} average`}. The {D.first} average is the baseline.{/if}
</p>

<style>
  .who { max-width: 82ch; }
  .who b { color: var(--ink-2); }
  .how { font-variant-numeric: tabular-nums; }
</style>
