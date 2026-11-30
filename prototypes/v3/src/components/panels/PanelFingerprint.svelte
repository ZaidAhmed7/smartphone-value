<script>
  // Part 3, the whole phone: the feature fingerprint. Every name and value is plain text at
  // full contrast, with a one-sentence guide above it and the takeaway below it.
  import Fingerprint from '../Fingerprint.svelte';
  import Answer from '../Answer.svelte';
  import { SPECS, FEATURE, PRICE, foldWords, listAnd, growth } from '../../lib/data.js';

  let { D, onopen } = $props();

  const g = $derived(growth(D, D.first, D.last));
  const ranked = $derived([...SPECS].sort((a, b) => g.ratio[b.key] - g.ratio[a.key]));
  // "Storage grew 8-fold, memory 4-fold and camera megapixels 3.7-fold"
  const said = (list) => {
    const parts = list.map((s, i) => `${s.noun} ${i === 0 ? 'grew ' : ''}${foldWords(g.ratio[s.key])}`);
    const t = listAnd(parts);
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const big = $derived(ranked.slice(0, 3));
  const small = $derived(ranked.slice(3));
  const below = $derived(ranked.filter((s) => g.ratio[s.key] - 1 < g.pg));
</script>

<h3 class="panel-title">The feature fingerprint, {D.first} to {D.last}</h3>
<p class="guide">
  <b>How to read it:</b> each line is one feature of the average flagship, and the thicker the line, the more that feature grew from {D.first} to {D.last}; the label beside it gives the exact
  change.
</p>
<div class="legend">
  <span><i class="sw line" style="background:{FEATURE}"></i>A feature</span>
  <span><i class="sw line" style="background:{PRICE}"></i>The launch price, for comparison</span>
</div>

<Fingerprint {D} from={D.first} to={D.last} pricerow {onopen} />
<p class="note">Tap a row, or the same part on the phone, to compare the four brands on that feature.</p>

<Answer>
  <p><b>{said(big)}.</b> {said(small)}, the two smallest gains.</p>
  <p>
    The average launch price grew {foldWords(1 + g.pg)} over the same years.
    {#if below.length}Only {listAnd(below.map((s) => s.noun))} grew less than that.{:else}Every feature grew more than that.{/if}
    The brands also differ feature by feature, so the next thing to check is who leads in what.
  </p>
</Answer>
