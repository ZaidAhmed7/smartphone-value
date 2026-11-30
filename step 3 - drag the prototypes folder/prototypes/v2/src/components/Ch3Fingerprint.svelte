<script>
  // Chapter 3: which specs grew (ZA5 fingerprint), linked to a decade-long balance scale.
  import StepCards from './StepCards.svelte';
  import TryIt from './TryIt.svelte';
  import Fingerprint from './Fingerprint.svelte';
  import BalanceScales from './BalanceScales.svelte';
  import { SPEC_KEYS, specByKey, fmtPct, fmtRatio, growth } from '../lib/data.js';

  let { D } = $props();
  let step = $state(0);
  let specs = $state([...SPEC_KEYS]);
  $effect(() => {
    if (step < 4) specs = [...SPEC_KEYS];
  });
  function toggle(k) {
    const next = specs.includes(k) ? specs.filter((s) => s !== k) : [...specs, k];
    if (next.length) specs = SPEC_KEYS.filter((s) => next.includes(s));
  }
  const highlight = $derived(
    [['storage_gb'], ['ram_gb'], ['camera_mp'], ['battery_mah', 'screen_in']][step] ?? null
  );

  const g = $derived(growth(D, D.first, D.last));
  const daily = ['battery_mah', 'screen_in'];
  const gDaily = $derived(growth(D, D.first, D.last, { specs: daily }));
  const gCount = $derived(growth(D, D.first, D.last, { specs }));
  const fold = (r) => `${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Math.round(r)] ?? Math.round(r) + '-'}fold`;
  const pct = (r) => `${Math.round((r - 1) * 100)}%`;
  const span = (k) => `${specByKey[k].fmt(g.A[k])} to ${specByKey[k].fmt(g.B[k])}`;

  const steps = $derived([
    `<strong>Storage grew ${fold(g.ratio.storage_gb)}.</strong><p>The average flagship went from ${span('storage_gb')}. That is the thickest ridge in the fingerprint.</p>`,
    `<strong>Memory grew ${fold(g.ratio.ram_gb)}.</strong><p>From ${span('ram_gb')} of RAM, which lets more apps stay open at once.</p>`,
    `<strong>Megapixels almost quadrupled.</strong><p>From ${span('camera_mp')}. But since 2023 every flagship in this story has had a 48 or 50 megapixel main camera, and megapixels say little about how good the photos look.</p>`,
    `<strong>The things you notice every day grew the least.</strong><p>Battery capacity grew ${pct(g.ratio.battery_mah)} (${span('battery_mah')}). Screens grew ${pct(g.ratio.screen_in)} (${span('screen_in')}).</p>`,
    `<strong>So “better” depends on what you count.</strong><p>Count all five specs and features beat prices by a mile: ${fmtPct(g.fg)} against ${fmtPct(g.pg)}.</p><p>Count only battery and screen, and the scale tips the other way: features ${fmtPct(gDaily.fg)}, prices ${fmtPct(g.pg)} (before inflation).</p><p><b>Try it:</b> click the specs on the chart to choose what counts.</p>`,
  ]);

  let gw = $state(0);
  const narrow = $derived(gw < 560);
</script>

<section class="chapter wrap" id="which">
  <div class="chapter-head">
    <p class="kicker">Part 3 of 4: which features</p>
    <h2>But not every feature grew</h2>
    <p class="dek">How much each spec of the average flagship grew from {D.first} to {D.last}. A thicker ridge means more growth.</p>
  </div>

  <div class="scrolly">
    <div class="graphic">
      <div class="graphic-inner" bind:clientWidth={gw}>
        <div class="chart-head">
          <p class="chart-title">The feature fingerprint, {D.first} to {D.last}</p>
          <p class="chart-sub">Ticked specs count toward “features”</p>
        </div>
        <div class="stack">
          <Fingerprint {D} from={D.first} to={D.last} {specs} {highlight} ontoggle={toggle} />
          <div class="decade" class:narrow>
            {#if !narrow}
              <div class="bal"><BalanceScales {D} windows={[{ start: D.first, end: D.last }]} {specs} /></div>
            {/if}
            <div class="side">
              <p class="bal-title">The whole decade, counting {specs.length} of 5 specs</p>
              <p class="bal-note">Features <b>{fmtPct(gCount.fg)}</b>, prices <b>{fmtPct(gCount.pg)}</b>: {gCount.fg > gCount.pg ? 'features win.' : 'prices win.'}</p>
              <div class="presets">
                <button class="btn" type="button" onclick={() => (specs = [...SPEC_KEYS])}>Count all five</button>
                <button class="btn" type="button" onclick={() => (specs = [...daily])}>Only battery and screen</button>
              </div>
            </div>
          </div>
        </div>
        <TryIt>Click a spec (or its checkbox) to stop counting it, or use the buttons. The scale below re-weighs the whole decade.</TryIt>
      </div>
    </div>
    <StepCards {steps} bind:step />
  </div>
</section>

<style>
  .stack { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 10px; overflow: auto; }
  .decade { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px 20px; align-items: center; border-top: 1px solid var(--grid); padding-top: 10px; }
  .decade.narrow { grid-template-columns: minmax(0, 1fr); }
  .side { display: grid; gap: 8px; }
  .bal-title { font-size: 14px; font-weight: 650; color: var(--muted); }
  .bal-note { font-size: 17px; color: var(--ink); }
  .presets { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
