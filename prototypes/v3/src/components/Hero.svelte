<script>
  import * as d3 from 'd3';
  import { BRANDS, fmtUSD, phonesIn } from '../lib/data.js';

  let { D } = $props();

  // The hook comes from the data: the most recent year every brand launched at one price.
  const hookYear = $derived(
    [...D.years].reverse().find((y) => {
      const v = phonesIn(D, y);
      return v.length === BRANDS.length && d3.max(v, (p) => p.price) === d3.min(v, (p) => p.price);
    }) ?? D.last
  );
  const phones = $derived(phonesIn(D, hookYear).sort((a, b) => BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand)));
  const first = $derived(phonesIn(D, D.first));
  const lo = $derived(d3.min(first, (p) => p.price));
  const hi = $derived(d3.max(first, (p) => p.price));
</script>

<header class="hero wrap">
  <div class="hero-text">
    <h1>Are phones getting better, or just more expensive?</h1>
    <p class="hero-dek">
      In {hookYear}, Apple, Samsung, Google and OnePlus all launched their flagship phone at the same price:
      <strong>{fmtUSD(phones[0]?.price)}</strong>. In {D.first}, the cheapest of the four cost {fmtUSD(lo)} and the priciest
      {fmtUSD(hi)}. This story follows {D.phones.length} flagship phones from {D.first} to {D.last} to answer one question:
      <strong>which phone gives you the most for your money?</strong>
    </p>
    <p class="byline">By Zaid Ahmed for Harvard’s CS171, fall 2026</p>
  </div>

  <div class="hero-phones" aria-label="The {hookYear} flagships and their launch prices">
    {#each phones as p, i}
      <figure class="hp" style="--i:{i}">
        <div class="hp-body" aria-hidden="true"><div class="hp-screen"></div></div>
        <div class="hp-tag" aria-hidden="true"><span>{fmtUSD(p.price)}</span></div>
        <figcaption><strong>{p.model}</strong><span>{p.brand}, {p.year}</span></figcaption>
      </figure>
    {/each}
  </div>

  <a class="scroll-cue" href="#story">
    Start the story: part 1 of 4
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
  </a>
</header>

<style>
  .hero { min-height: 100vh; display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); grid-template-rows: 1fr auto; align-items: center; gap: 24px clamp(24px, 5vw, 72px); padding-top: 56px; padding-bottom: 28px; }
  .hero-text { display: grid; gap: 22px; }
  h1 { font-size: clamp(42px, 6.2vw, 86px); font-weight: 820; font-stretch: 112%; letter-spacing: -0.025em; line-height: 0.98; }
  .hero-dek { font-size: clamp(18px, 1.7vw, 22px); color: var(--ink-2); max-width: 46ch; }
  .byline { font-size: 15px; color: var(--muted); }
  .hero-phones { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(10px, 2vw, 26px); align-items: start; }
  .hp { margin: 0; position: relative; display: grid; justify-items: center; gap: 12px; padding-top: 70px; }
  .hp-body { width: min(100%, 92px); aspect-ratio: 9 / 19; border: 3px solid var(--ink); border-radius: 18px; background: var(--panel); padding: 7px; }
  .hp-screen { width: 100%; height: 100%; border-radius: 11px; background: #e4e8ee; }
  .hp-tag { position: absolute; top: 0; left: 50%; width: 76px; margin-left: -38px; transform-origin: 50% -26px; animation: swing 1.6s cubic-bezier(0.3, 0.6, 0.3, 1) both; animation-delay: calc(var(--i) * 140ms + 200ms); }
  .hp-tag::before { content: ''; position: absolute; left: 50%; top: -26px; height: 30px; border-left: 2px solid var(--ink-2); }
  .hp-tag span { display: block; background: var(--price); color: #fff; font-weight: 800; font-stretch: 78%; font-size: 26px; line-height: 1; text-align: center; padding: 12px 6px 9px; border-radius: 8px 8px 10px 10px; box-shadow: 0 6px 14px rgba(235, 104, 52, 0.28); }
  .hp-tag span::before { content: ''; display: block; width: 8px; height: 8px; border-radius: 50%; background: var(--page); margin: -5px auto 6px; }
  figcaption { display: grid; text-align: center; gap: 2px; font-size: 15px; line-height: 1.25; }
  figcaption span { color: var(--muted); font-size: 13px; }
  @keyframes swing {
    0% { transform: rotate(-28deg); opacity: 0; }
    20% { opacity: 1; }
    45% { transform: rotate(14deg); }
    70% { transform: rotate(-6deg); }
    88% { transform: rotate(2deg); }
    100% { transform: rotate(0deg); }
  }
  @media (prefers-reduced-motion: reduce) { .hp-tag { animation: none; } }
  .scroll-cue { grid-column: 1 / -1; justify-self: center; display: inline-flex; align-items: center; gap: 6px; background: var(--ink); color: #fff; font-weight: 700; font-size: 15px; text-decoration: none; padding: 10px 18px; min-height: 44px; border-radius: 999px; }
  .scroll-cue:hover { background: #2b3038; color: #fff; }
  @media (max-width: 900px) {
    .hero { grid-template-columns: minmax(0, 1fr); min-height: auto; padding-top: 40px; }
    .hero-phones { order: 2; }
    .scroll-cue { order: 3; }
    .hp { padding-top: 58px; }
    .hp-tag { width: 64px; margin-left: -32px; }
    .hp-tag span { font-size: 21px; }
    figcaption { font-size: 13px; }
  }
</style>
