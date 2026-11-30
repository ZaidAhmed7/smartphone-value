<script>
  // The opening screen: a title, one sentence on what the site helps you do, and one button.
  // The four phones are an illustration of the hook, not a control, so they carry no "Tap"
  // marker and sit under a caption like any other figure.
  import * as d3 from 'd3';
  import { BRANDS, fmtUSD, phonesIn, priceRange, listAnd, numWord } from '../lib/data.js';
  import { PARTS, TITLE } from '../lib/screens.js';

  let { D, go } = $props();

  // The hook comes from the data: the most recent year every brand launched at one price.
  const hookYear = $derived(
    [...D.years].reverse().find((y) => {
      const v = phonesIn(D, y);
      return v.length === BRANDS.length && d3.max(v, (p) => p.price) === d3.min(v, (p) => p.price);
    }) ?? D.last
  );
  const phones = $derived(phonesIn(D, hookYear).sort((a, b) => BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand)));
  // the first year's cheapest and priciest flagship, by name
  const first = $derived(priceRange(D, D.first));
  const models = (list) => listAnd(list.map((p) => p.model));
</script>

<header class="hero wrap">
  <div class="hero-text">
    <p class="kicker">An interactive data story</p>
    <h1 data-focus tabindex="-1">{TITLE}</h1>
    <p class="purpose">
      Compare the prices and features of {listAnd(BRANDS)} phones from {D.first} to {D.last}, then find the one that gives you the most for your money.
    </p>
    <div class="first-step">
      <button type="button" class="cta" onclick={() => go('part-1')}>
        Start Part 1: compare prices
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
      <p class="how">{numWord(PARTS.length).replace(/^./, (c) => c.toUpperCase())} short parts, then the answer. In each part you tap a phone to open its charts.</p>
    </div>
    <p class="byline">By Zaid Ahmed for Harvard’s CS171, fall 2026</p>
  </div>

  <figure class="hero-fig">
    <div class="hero-phones">
      {#each phones as p, i}
        <div class="hp" style="--i:{i}">
          <div class="hp-body" aria-hidden="true"><div class="hp-screen"></div></div>
          <div class="hp-tag" aria-hidden="true"><span>{fmtUSD(p.price)}</span></div>
          <p class="hp-name"><strong>{p.model}</strong><span>{p.brand}</span></p>
        </div>
      {/each}
    </div>
    <figcaption>
      In {hookYear}, all {numWord(phones.length)} brands launched their main phone at {fmtUSD(phones[0]?.price)}. In {D.first}, the cheapest cost {fmtUSD(first.lo)} ({models(first.cheap)}) and the
      priciest {fmtUSD(first.hi)} ({models(first.dear)}).
    </figcaption>
  </figure>
</header>

<style>
  .hero { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); align-items: center; gap: 28px clamp(24px, 5vw, 72px); padding-top: clamp(22px, 6vh, 64px); padding-bottom: clamp(40px, 8vh, 80px); }
  .hero-text { display: grid; gap: 18px; justify-items: start; }
  h1 { font-size: clamp(36px, 4.6vw, 62px); font-weight: 820; font-stretch: 112%; letter-spacing: -0.025em; line-height: 1.02; }
  h1:focus { outline: none; }
  .purpose { font-size: clamp(18px, 1.7vw, 22px); line-height: 1.45; color: var(--ink-2); max-width: 44ch; }

  /* the first action: the only filled button on the screen */
  .first-step { display: grid; gap: 10px; justify-items: start; margin-top: 4px; }
  .cta { font: inherit; display: inline-flex; align-items: center; gap: 12px; background: var(--ink); color: #fff; border: 2px solid var(--ink); border-radius: 14px; padding: 14px 22px; min-height: 60px; font-size: clamp(18px, 1.8vw, 21px); font-weight: 780; font-stretch: 104%; line-height: 1.2; text-align: left; cursor: pointer; box-shadow: 0 10px 24px rgba(17, 20, 24, 0.18); }
  .cta:hover { background: #2b3038; }
  .cta svg { flex: none; }
  .how { font-size: 15px; line-height: 1.45; color: var(--ink-2); max-width: 46ch; }
  .byline { font-size: 14px; color: var(--muted); margin-top: 6px; }

  .hero-fig { margin: 0; display: grid; gap: 16px; }
  .hero-phones { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(8px, 1.6vw, 22px); align-items: start; }
  .hp { position: relative; display: grid; justify-items: center; gap: 10px; padding-top: 62px; }
  .hp-body { width: min(100%, 78px); aspect-ratio: 9 / 19; border: 3px solid var(--ink); border-radius: 16px; background: var(--panel); padding: 6px; }
  .hp-screen { width: 100%; height: 100%; border-radius: 10px; background: #e4e8ee; }
  .hp-tag { position: absolute; top: 0; left: 50%; width: 68px; margin-left: -34px; transform-origin: 50% -24px; animation: swing 1.6s cubic-bezier(0.3, 0.6, 0.3, 1) both; animation-delay: calc(var(--i) * 140ms + 200ms); }
  .hp-tag::before { content: ''; position: absolute; left: 50%; top: -24px; height: 28px; border-left: 2px solid var(--ink-2); }
  .hp-tag span { display: block; background: var(--price); color: #fff; font-weight: 800; font-stretch: 78%; font-size: 23px; line-height: 1; text-align: center; padding: 11px 5px 8px; border-radius: 8px 8px 10px 10px; }
  .hp-tag span::before { content: ''; display: block; width: 7px; height: 7px; border-radius: 50%; background: var(--page); margin: -5px auto 5px; }
  .hp-name { display: grid; text-align: center; gap: 1px; font-size: 14px; line-height: 1.25; }
  .hp-name span { color: var(--muted); font-size: 13px; }
  figcaption { font-size: 15px; line-height: 1.45; color: var(--ink-2); text-align: center; max-width: 44ch; justify-self: center; }
  @keyframes swing {
    0% { transform: rotate(-28deg); opacity: 0; }
    20% { opacity: 1; }
    45% { transform: rotate(14deg); }
    70% { transform: rotate(-6deg); }
    88% { transform: rotate(2deg); }
    100% { transform: rotate(0deg); }
  }
  @media (prefers-reduced-motion: reduce) { .hp-tag { animation: none; } }
  @media (max-width: 860px) {
    .hero { grid-template-columns: minmax(0, 1fr); }
    .hp { padding-top: 56px; }
    .hp-name { font-size: 13px; }
  }
</style>
