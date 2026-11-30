<script>
  // Chapter 2: price growth vs. feature growth, two years at a time (ZA4 balance scales).
  import StepCards from './StepCards.svelte';
  import TryIt from './TryIt.svelte';
  import BalanceScales from './BalanceScales.svelte';
  import { PRICE, FEATURE, fmtPct, growth, periods } from '../lib/data.js';

  let { D } = $props();
  let step = $state(0);
  const P = $derived(periods(D));
  const G = $derived(P.map((p) => growth(D, p.start, p.end)));
  const Greal = $derived(P.map((p) => growth(D, p.start, p.end, { real: true })));
  const all = $derived(growth(D, D.first, D.last));
  const highlight = $derived(step < 4 ? step : null);
  const shown = $derived(highlight === null ? { start: D.first, end: D.last, ...all } : { ...P[highlight], ...G[highlight] });
  const pc = (v) => `${Math.round(Math.abs(v) * 100)}%`;
  const wins = $derived(G.filter((g) => g.fg > g.pg).length);

  const steps = $derived([
    `<strong>How to read a scale.</strong><p>The <b>orange dish</b> holds how much the average flagship’s price grew. The <b>blue dish</b> holds how much its specs grew. Whichever grew more sinks.</p><p>From ${P[0].start} to ${P[0].end}, prices rose ${pc(G[0].pg)} and features ${pc(G[0].fg)}, so the blue side dips.</p>`,
    `<strong>${P[1].start} to ${P[1].end}: bigger screens, more memory.</strong><p>The average screen passed six inches, memory grew by half, and the OnePlus 7 Pro brought the first 48-megapixel camera of the four brands. Features grew ${pc(G[1].fg)}, the most of any period. Prices grew ${pc(G[1].pg)}.</p>`,
    `<strong>${P[2].start} to ${P[2].end}: the best stretch for buyers.</strong><p>The average price <b>fell</b> ${pc(G[2].pg)} while features grew ${pc(G[2].fg)}. Samsung cut $200 off the Galaxy S21 and Google launched the Pixel 6 at $599.</p>`,
    `<strong>${P[3].start} to ${P[3].end}: a quiet two years.</strong><p>Prices rose only ${pc(G[3].pg)}, which is a ${pc(Greal[3].pg)} drop after inflation. Features grew ${pc(G[3].fg)}, and most of that was megapixels.</p>`,
    `<strong>In all ${P.length} periods, the feature side sinks.</strong><p>Over the whole decade the average flagship’s price rose ${pc(all.pg)} while its specs grew ${pc(all.fg)}. On paper, phones got better much faster than they got more expensive.</p><p>But “features” here lumps five specs together. Did they all grow?</p>`,
  ]);
</script>

<section class="chapter wrap" id="features">
  <div class="chapter-head">
    <p class="kicker">Part 2 of 4: price against features</p>
    <h2>Features grew faster than prices, every time</h2>
    <p class="dek">Each scale weighs two years of price growth against two years of feature growth for the average flagship of the four brands.</p>
  </div>

  <div class="scrolly">
    <div class="graphic">
      <div class="graphic-inner">
        <div class="chart-head">
          <div class="legend">
            <span><i class="sw" style="background:{PRICE}"></i>Price growth</span>
            <span><i class="sw" style="background:{FEATURE}"></i>Feature growth</span>
            <span>The side that grew more sinks</span>
          </div>
        </div>
        <div class="stage">
          <div class="readout" aria-live="polite">
            <p class="ro-when">{shown.start} to {shown.end}</p>
            <div class="ro-nums">
              <div><span class="ro-label"><i class="sw" style="background:{PRICE}"></i>Price</span><span class="ro-val">{fmtPct(shown.pg)}</span></div>
              <div><span class="ro-label"><i class="sw" style="background:{FEATURE}"></i>Features</span><span class="ro-val">{fmtPct(shown.fg)}</span></div>
            </div>
            <p class="ro-verdict">{shown.fg > shown.pg ? 'Features grew faster' : 'Prices grew faster'}{highlight === null ? ` in ${wins} of ${P.length} periods` : ''}</p>
          </div>
          <BalanceScales {D} windows={P} {highlight} />
        </div>
        <TryIt>Hover any scale to see the price and every spec for that period.</TryIt>
      </div>
    </div>
    <StepCards {steps} bind:step />
  </div>
</section>

<style>
  .stage { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: clamp(16px, 4vh, 44px); }
  .readout { display: grid; justify-items: center; gap: 6px; text-align: center; }
  .ro-when { font-size: 16px; font-weight: 650; color: var(--muted); }
  .ro-nums { display: flex; gap: clamp(24px, 6vw, 72px); }
  .ro-nums > div { display: grid; justify-items: center; }
  .ro-label { display: inline-flex; align-items: center; gap: 6px; font-size: 15px; color: var(--ink-2); }
  .ro-val { font-size: clamp(40px, 5vw, 64px); font-weight: 800; font-stretch: 80%; line-height: 1; letter-spacing: -0.01em; }
  .ro-verdict { font-size: 16px; font-weight: 650; }
</style>
