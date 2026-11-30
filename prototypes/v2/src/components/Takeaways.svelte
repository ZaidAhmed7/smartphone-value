<script>
  // Solution: what a buyer should do, each point backed by a number from the data.
  import * as d3 from 'd3';
  import { BRANDS, specByKey, fmtUSD, phonesIn, upgradeSummary } from '../lib/data.js';

  let { D } = $props();
  const now = $derived(phonesIn(D, D.last));
  const lo = $derived(d3.min(now, (p) => p.price));
  const hi = $derived(d3.max(now, (p) => p.price));
  const leaders = (k, set) => {
    const top = d3.max(set, (p) => p[k]);
    return { top, phones: set.filter((p) => p[k] === top).map((p) => p.model) };
  };
  const list = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
  const cheap = $derived(now.filter((p) => p.price === lo));
  const store = $derived(leaders('storage_gb', now));
  const bat = $derived(leaders('battery_mah', now));
  const batCheap = $derived(leaders('battery_mah', cheap));
  const ram = $derived(leaders('ram_gb', now));
  const camLo = $derived(d3.min(now, (p) => p.camera_mp));
  const camHi = $derived(d3.max(now, (p) => p.camera_mp));
  const sum = $derived(upgradeSummary(D));
  const android = $derived(sum.filter((s) => s.brand !== 'Apple'));
  const pc = (v) => `${Math.round(v * 100)}%`;
</script>

<section class="chapter wrap" id="takeaways">
  <div class="chapter-head">
    <p class="kicker">What to do with this</p>
    <h2>How to buy a flagship phone</h2>
    <p class="dek">Four rules that follow from the data, for anyone shopping for a new phone.</p>
  </div>
  <div class="tk">
    <article class="card">
      <p class="big">{fmtUSD(lo)}–{fmtUSD(hi)}</p>
      <h3>Treat the price tag as a tie</h3>
      <p>Every base flagship from the four brands launched between {fmtUSD(lo)} and {fmtUSD(hi)} in {D.last}. The price no longer tells you which phone is better.</p>
    </article>
    <article class="card">
      <p class="big">1 spec</p>
      <h3>Pick your top spec, then the phone that leads it</h3>
      <p>
        Most storage: {list(store.phones)} ({specByKey.storage_gb.fmt(store.top)}). Biggest battery: {list(bat.phones)} ({specByKey.battery_mah.fmt(bat.top)}), or the
        {list(batCheap.phones)} ({specByKey.battery_mah.fmt(batCheap.top)}) at {fmtUSD(lo)}. Most memory: {list(ram.phones)} ({specByKey.ram_gb.fmt(ram.top)}).
      </p>
    </article>
    <article class="card">
      <p class="big">{camLo}–{camHi} MP</p>
      <h3>Ignore the megapixel count</h3>
      <p>Every {D.last} flagship here has a {camLo} or {camHi} megapixel main camera. The spec sheet cannot tell you which one takes better photos, so read camera reviews instead.</p>
    </article>
    <article class="card">
      <p class="big">2 years</p>
      <h3>Skip a year between upgrades</h3>
      <p>
        At Samsung, Google and OnePlus, {d3.sum(android, (s) => s.small)} of {d3.sum(android, (s) => s.n)} new models added less than 5% to the spec sheet. Two years apart, the typical gain
        was {pc(d3.min(sum, (s) => s.two))} to {pc(d3.max(sum, (s) => s.two))}.
      </p>
    </article>
  </div>
</section>

<style>
  .tk { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); gap: 18px; }
  article { display: grid; align-content: start; gap: 10px; }
  .big { font-size: clamp(34px, 3.4vw, 44px); font-weight: 820; font-stretch: 78%; line-height: 1; color: var(--ink); }
  h3 { font-size: 20px; font-stretch: 104%; line-height: 1.2; }
  article p:last-child { font-size: 16px; color: var(--ink-2); }
</style>
