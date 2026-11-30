<script>
  import { onMount } from 'svelte';
  import { loadData } from './lib/data.js';
  import { ui } from './lib/state.svelte.js';
  import { spanStats, fmtPct } from './lib/metrics.js';
  import Hero from './components/Hero.svelte';
  import Controls from './components/Controls.svelte';
  import Balance from './components/Balance.svelte';
  import Fingerprint from './components/Fingerprint.svelte';
  import Shelf from './components/Shelf.svelte';
  import Draft from './components/Draft.svelte';

  let D = $state(null);
  let error = $state(null);
  onMount(async () => {
    try { D = await loadData(); ui.from = D.years[0]; ui.to = D.years[D.years.length - 1]; }
    catch (e) { error = e.message; }
  });

  // Headline numbers for the brushed window, shared by the section notes.
  const sel = $derived(D ? spanStats(D, { brands: ui.brands, specs: ui.specs, real: ui.real }, ui.from, ui.to) : null);
</script>

<main class="page">
  <Hero {D} />

  {#if error}
    <p class="error">The data files could not be loaded: {error}</p>
  {:else if !D}
    <p class="muted">Loading the data…</p>
  {:else}
    <Controls {D} />

    <!-- Rising insight 1: features vs. prices -->
    <section class="card" id="balance">
      <h2>Which grew faster, prices or features?</h2>
      <p class="note">Left dish: launch price. Right dish: features. The one that grew faster drops. Selected {ui.from} to {ui.to}: prices {fmtPct(sel.pg)}, features {fmtPct(sel.fg)}. Drag across the scales to change the window; the views below follow it.</p>
      <Balance {D} />
    </section>

    <div class="two">
      <!-- Rising insight 2: which features grew -->
      <section class="card" id="fingerprint">
        <h2>Which features improved most, {ui.from} to {ui.to}</h2>
        <p class="note">Thicker ridge, bigger improvement in the average flagship. Click a ridge to drop that spec from the feature score, which re-tilts the scales and refills the shelf.</p>
        <Fingerprint {D} />
      </section>

      <!-- Rising insight 3: draft -->
      <Draft title="Everyone ended up at $799" note="Draft: a slope chart of each brand’s base-flagship launch price in 2015 and 2025, showing the cheap flagship disappearing and the brands converging on one price tier." sketch="Slope chart placeholder (price ladder, 2015 → 2025)" />
    </div>

    <!-- Main message -->
    <section class="card" id="shelf">
      <h2>Phones launched in {ui.to}</h2>
      <p class="note">Cheapest to priciest{ui.real ? `, in ${D.cpiBase} dollars` : ''}. The fill is the feature score from the counted specs; ★ marks the best score per dollar. Same price, different phone: pick the one that leads in the spec you use.</p>
      <Shelf {D} />
    </section>

    <div class="two">
      <Draft title="How much does one upgrade buy?" note="Draft (ZA2 Upgrade Staircase): one brand’s generations as steps, step height the price change and step width the feature improvement, to show whether a yearly upgrade is worth it." sketch="Upgrade staircase placeholder" />
      <Draft title="Pin two phones to compare" note="Draft: pinning two phones on the shelf opens side-by-side spec bars (storage, RAM, battery, screen, camera) with the shared price tag on top." sketch="Comparison panel placeholder" />
    </div>

    <!-- Solution -->
    <section class="card" id="solution">
      <h2>How to buy</h2>
      <ol class="checklist">
        <li>Treat the price as a tie, not a ranking: the base flagships of the big brands cost about the same.</li>
        <li>Pick your top spec, then the phone that leads it: battery first, storage first, or most spec per dollar.</li>
        <li>Weigh what the spec sheet misses: software support, camera quality, repairability.</li>
        <li>Upgrade every two years, not every year: most gains arrive in two-year steps.</li>
      </ol>
    </section>

    <footer class="card">
      <p>Data: U.S. launch prices for base-model flagships (Apple, Samsung, Google, OnePlus, 2015–2025) from the makers’ launch announcements as compiled by ecoATM, Android Authority, Tech Advisor, Android Central and PhoneArena; CPI-U annual averages from the Bureau of Labor Statistics; specs from manufacturer spec sheets. Feature score: the counted specs averaged on a 0–100 scale (storage on a doubling scale). Feature growth: geometric mean of the growth in each counted spec’s average.</p>
      <p>Zaid Ahmed, CS171 final project, Prototype V1.</p>
    </footer>
  {/if}
</main>
