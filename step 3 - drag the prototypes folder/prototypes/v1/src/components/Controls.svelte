<script>
  import { ui, toggleBrand, reset } from '../lib/state.svelte.js';
  import { BRANDS, BRAND_COLORS } from '../lib/metrics.js';
  let { D } = $props();
</script>

<div class="controls">
  <div class="group">
    <span class="group-label">Brands</span>
    {#each BRANDS as b}
      <button type="button" class="chip" aria-pressed={ui.brands.includes(b)} onclick={() => toggleBrand(b)}>
        <span class="sw" style="background: {BRAND_COLORS[b]}"></span>{b}
      </button>
    {/each}
  </div>
  <div class="group">
    <span class="group-label">Prices</span>
    <button type="button" class="chip" aria-pressed={!ui.real} onclick={() => (ui.real = false)}>As launched</button>
    <button type="button" class="chip" aria-pressed={ui.real} onclick={() => (ui.real = true)}>In {D.cpiBase} dollars</button>
  </div>
  <button type="button" class="chip" onclick={() => reset(D.years[0], D.years[D.years.length - 1])}>Reset</button>
</div>
