<script>
  // "2015 average 24 GB → 2025 average 192 GB": the two values behind a growth figure, each
  // with its year and its unit. The two halves are kept whole, so a label that has to wrap
  // breaks before the arrow and never between a number and its unit.
  import { avgHalves } from '../lib/data.js';

  let { m, a, b, from, to } = $props();
  const h = $derived(avgHalves(m, a, b, from, to));
</script>

<span class="nb">{h[0]}</span> <span class="nb">{h[1]}</span>

<style>
  .nb { display: inline-block; max-width: 100%; }
</style>
