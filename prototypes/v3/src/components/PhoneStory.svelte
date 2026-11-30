<script>
  // The story in four parts, told with one phone. Each part asks a question. The reader moves
  // with Back and Next and taps labeled parts of the phone; whatever they tap opens in the
  // panel beside the phone (below it on a narrow screen), which has room for the chart, its
  // labels and the takeaway. Nothing floats over a chart: every explanation has its own space.
  import * as d3 from 'd3';
  import { tick, untrack, onDestroy } from 'svelte';
  import { fade } from 'svelte/transition';
  import Phone from './Phone.svelte';
  import TryIt from './TryIt.svelte';
  import PanelByBrand from './panels/PanelByBrand.svelte';
  import PanelScales from './panels/PanelScales.svelte';
  import PanelGrowth from './panels/PanelGrowth.svelte';
  import PanelFingerprint from './panels/PanelFingerprint.svelte';
  import PanelStaircase from './panels/PanelStaircase.svelte';
  import PanelCalendar from './panels/PanelCalendar.svelte';
  import { BRANDS, BRAND_COLOR, PHONE_PARTS, MEASURES, PRICE_MEASURE, specByKey, fmtUSD, fmtPct, fmtRatio, spanOf, listAnd, numWord, growth, phonesIn, priceOf, byBrand } from '../lib/data.js';
  import { dur, reduced } from '../lib/motion.js';

  let { D } = $props();

  const PARTS = [
    { short: 'Price', q: 'Do flagship phones cost more than they used to?' },
    { short: 'Value', q: 'Did you get more phone for the money?' },
    { short: 'Features', q: 'Which parts of the phone improved the most?' },
    { short: 'Upgrades', q: 'Is a new phone every year worth it?' },
  ];

  let part = $state(0);
  let sel = $state(null); // parts 2–4: which part of the phone is open (null = the whole phone)
  let brand = $state('Apple'); // the brand the reader is following, kept across parts
  let year = $state(untrack(() => D.first));
  let real = $state(false); // part 1: prices in today's dollars
  let period = $state(null); // part 2: the two-year scale in focus
  let mi = $state(untrack(() => D.years.length - 1)); // part 4: which model of the brand

  // ---- moving through the story ----
  let storyEl = $state();
  let navEl = $state();
  let panelEl = $state();
  let headEl = $state();
  async function go(i) {
    stop();
    if (i < 0) return;
    if (i >= PARTS.length) {
      document.getElementById('answer')?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
      return;
    }
    part = i;
    sel = null;
    period = null;
    year = i === 0 ? D.first : D.last;
    await tick();
    const top = storyEl.getBoundingClientRect().top;
    if (Math.abs(top) > 4) window.scrollTo({ top: window.scrollY + top, behavior: 'instant' });
    headEl?.focus({ preventScroll: true });
  }
  // bring the panel into view when it is off screen (it sits below the phone on narrow screens)
  function reveal() {
    if (!panelEl) return;
    const navH = navEl?.offsetHeight ?? 0;
    const r = panelEl.getBoundingClientRect();
    if (r.top < navH + 4 || r.top > window.innerHeight * 0.55) window.scrollTo({ top: window.scrollY + r.top - navH - 12, behavior: reduced ? 'instant' : 'smooth' });
  }
  async function pick(id) {
    if (part === 0) brand = id;
    else sel = id;
    await tick();
    reveal();
  }

  // ---- part 1: one price tag per brand, for the year on the phone's screen ----
  const inYear = $derived(phonesIn(D, year));
  const brandTags = $derived(
    BRANDS.map((b) => {
      const p = inYear.find((q) => q.brand === b);
      return { id: b, label: b, swatch: BRAND_COLOR[b], value: p ? fmtUSD(priceOf(p, real)) : 'Price unavailable', missing: !p };
    })
  );
  const lo = $derived(d3.min(inYear, (p) => priceOf(p, real)));
  const hi = $derived(d3.max(inYear, (p) => priceOf(p, real)));
  const who = (v) => (lo === hi ? `all ${numWord(inYear.length)}` : listAnd(inYear.filter((p) => priceOf(p, real) === v).map((p) => p.model)));
  let playing = $state(false);
  let timer;
  function stop() {
    playing = false;
    clearInterval(timer);
  }
  function play() {
    if (playing) return stop();
    if (year >= D.last) year = D.first;
    playing = true;
    timer = setInterval(() => {
      if (year >= D.last) stop();
      else year += 1;
    }, 900);
  }
  onDestroy(stop);

  // ---- parts 2 and 3: the average flagship, first year → last year ----
  // In part 2 the features appear for the first time, so each part of the phone carries a
  // one-line definition with its unit. In part 3 the same line gives the growth instead.
  const decade = $derived(growth(D, D.first, D.last));
  const avgTag = $derived([
    { id: 'price', label: 'Price', value: `${fmtUSD(decade.A.price)} → ${fmtUSD(decade.B.price)}`, note: part === 1 ? PRICE_MEASURE.gloss : `${fmtPct(decade.pg)} since ${D.first}` },
  ]);
  const avgParts = $derived(
    PHONE_PARTS.map((k) => {
      const s = specByKey[k];
      return { id: k, label: s.part, value: spanOf(s, decade.A[k], decade.B[k]), note: part === 1 ? s.gloss : `${fmtRatio(decade.ratio[k])} since ${D.first}` };
    })
  );

  // ---- part 4: one model, compared with the model before it ----
  const models = $derived(byBrand(D, brand));
  const ci = $derived(Math.max(0, Math.min(mi, models.length - 1)));
  const cur = $derived(models[ci]);
  const prev = $derived(ci > 0 ? models[ci - 1] : null);
  const was = (now, before, f) => (!prev ? 'first model in the data' : now === before ? 'no change' : `was ${f(before)}`);
  const modelTag = $derived(cur ? [{ id: 'price', label: 'Price', value: fmtUSD(cur.price), note: was(cur.price, prev?.price, fmtUSD) }] : []);
  const modelParts = $derived(
    cur
      ? PHONE_PARTS.map((k) => {
          const s = specByKey[k];
          return { id: k, label: s.part, value: s.fmt(cur[k]), note: was(cur[k], prev?.[k], s.fmt) };
        })
      : []
  );
</script>

<section class="story" id="story" bind:this={storyEl} aria-label="The story in four parts">
  <div class="story-nav" bind:this={navEl}>
    <div class="wrap nav-row">
      <button type="button" class="btn nav-btn back" aria-label="Back" disabled={part === 0} onclick={() => go(part - 1)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        <span class="lbl">Back</span>
      </button>
      <div class="nav-mid">
        <p class="nav-count" aria-live="polite">Part {part + 1} of {PARTS.length}</p>
        <ol class="nav-steps">
          {#each PARTS as p, i}
            <li>
              <button type="button" aria-current={i === part ? 'step' : undefined} aria-label="Part {i + 1}: {p.short}" onclick={() => go(i)}>
                <span class="n">{i + 1}</span><span class="t">{p.short}</span>
              </button>
            </li>
          {/each}
        </ol>
      </div>
      <button type="button" class="btn nav-btn primary" onclick={() => go(part + 1)}>
        {#if part < PARTS.length - 1}Next{:else}<span class="wide">The answer</span><span class="narrow">Answer</span>{/if}
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  </div>

  {#key part}
    <div class="wrap stage" in:fade={{ duration: dur(260) }}>
      <header class="part-head">
        <p class="kicker">{PARTS[part].short}</p>
        <h2 tabindex="-1" bind:this={headEl}>{PARTS[part].q}</h2>
        {#if part === 0}
          <p class="dek">A flagship is a brand’s main phone of the year. The four price tags show what Apple, Samsung, Google and OnePlus charged for theirs on launch day.</p>
          <TryIt><b>Tap a price tag</b> to follow that brand. Use the arrows on the phone to move from {D.first} to {D.last}, or press Play.</TryIt>
        {:else if part === 1}
          <p class="dek">Open the phone up. The price tag and the five parts inside show the average flagship in {D.first} and in {D.last}. The scales weigh how much the price grew against how much the features grew.</p>
          <TryIt><b>Tap a part of the phone</b> to see what it is and whether it grew faster than the price.</TryIt>
        {:else if part === 2}
          <p class="dek">The five features did not grow at the same pace, and the four brands are not equally strong on each one.</p>
          <TryIt><b>Tap a part of the phone</b> to compare the four brands on it, year by year.</TryIt>
        {:else}
          <p class="dek">The phone now shows one model and what changed from the model before it. Step through the years to see what each upgrade added and what it cost.</p>
          <TryIt><b>Tap a part of the phone</b> to see in which years it changed. The arrows under the chart step through the models.</TryIt>
        {/if}
      </header>

      <div class="duo">
        <div class="phone-col">
          {#if part === 0}
            <Phone caption="Launch prices in {year}{real ? `, in ${D.cpiBase} dollars` : ''}" tags={brandTags} selected={brand} onpick={pick}>
              <div class="check">
                <p class="check-year" aria-live="polite">{year}</p>
                {#if inYear.length}
                  <dl class="check-list">
                    <div><dt>Cheapest</dt><dd><b>{fmtUSD(lo)}</b><span>{who(lo)}</span></dd></div>
                    <div><dt>Priciest</dt><dd><b>{fmtUSD(hi)}</b><span>{who(hi)}</span></dd></div>
                    <div><dt>Gap</dt><dd><b>{fmtUSD(hi - lo)}</b></dd></div>
                  </dl>
                {:else}
                  <p>Price unavailable</p>
                {/if}
                <div class="check-ctl">
                  <button type="button" class="stepbtn" aria-label="Previous year" disabled={year <= D.first} onclick={() => { stop(); year = Math.max(D.first, year - 1); }}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                  </button>
                  <button type="button" class="btn play" onclick={play}>{playing ? 'Pause' : `Play ${D.first} to ${D.last}`}</button>
                  <button type="button" class="stepbtn" aria-label="Next year" disabled={year >= D.last} onclick={() => { stop(); year = Math.min(D.last, year + 1); }}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            </Phone>
          {:else if part === 3}
            <Phone caption="{cur.model} ({cur.year}){prev ? `, compared with the ${prev.model}` : ''}" tags={modelTag} parts={modelParts} selected={sel} onpick={pick} />
          {:else}
            <Phone caption="The average flagship, {D.first} → {D.last}" tags={avgTag} parts={avgParts} selected={sel} onpick={pick} />
          {/if}
        </div>

        <div class="panel card" bind:this={panelEl}>
          {#if part > 0}
            <div class="switch" role="group" aria-label="What this panel shows">
              <button type="button" class="chip" aria-pressed={sel === null} onclick={() => pick(null)}>Whole phone</button>
              {#each MEASURES as m}
                <button type="button" class="chip" aria-pressed={sel === m.key} onclick={() => pick(m.key)}>{m.part}</button>
              {/each}
            </div>
            {#if sel !== null}
              <button type="button" class="btn back-whole" onclick={() => pick(null)}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                Whole phone
              </button>
            {/if}
          {/if}

          {#if part === 0}
            <PanelByBrand {D} measure="price" story bind:brand bind:year bind:real />
          {:else if part === 1}
            {#if sel === null}<PanelScales {D} bind:period />{:else}{#key sel}<PanelGrowth {D} measure={sel} />{/key}{/if}
          {:else if part === 2}
            {#if sel === null}<PanelFingerprint {D} onopen={pick} />{:else}{#key sel}<PanelByBrand {D} measure={sel} bind:brand bind:year bind:real />{/key}{/if}
          {:else if sel === null}
            <PanelStaircase {D} bind:brand bind:mi />
          {:else}
            {#key sel}<PanelCalendar {D} measure={sel} bind:brand bind:mi />{/key}
          {/if}
        </div>
      </div>

      <div class="part-foot">
        {#if part > 0}
          <button type="button" class="btn foot-btn" onclick={() => go(part - 1)}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            <span>Back: {PARTS[part - 1].short}</span>
          </button>
        {/if}
        <button type="button" class="btn foot-btn primary next" onclick={() => go(part + 1)}>
          <span>{part < PARTS.length - 1 ? `Next: ${PARTS[part + 1].q}` : 'The answer: so which phone should you buy?'}</span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  {/key}
</section>

<style>
  .story { border-top: 1px solid var(--rule); }

  /* Back, "Part X of 4" and Next stay in reach while the story is on screen */
  .story-nav { position: sticky; top: 0; z-index: 30; background: var(--page); border-bottom: 1px solid var(--rule); }
  .nav-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: var(--nav-h); padding-top: 6px; padding-bottom: 6px; }
  .nav-btn, .foot-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
  .nav-btn svg, .foot-btn svg, .back-whole svg { flex: none; }
  .nav-mid { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px 14px; min-width: 0; }
  .nav-count { font-size: 15px; font-weight: 750; white-space: nowrap; }
  .nav-steps { list-style: none; display: flex; gap: 6px; margin: 0; padding: 0; }
  .nav-steps button { font: inherit; display: inline-flex; align-items: center; gap: 6px; border: 1.5px solid var(--axis); background: var(--panel); color: var(--ink-2); border-radius: 999px; min-height: 30px; padding: 2px 11px 2px 3px; font-size: 13px; font-weight: 650; cursor: pointer; }
  .nav-steps button:hover { border-color: var(--ink); color: var(--ink); }
  .nav-steps .n { width: 22px; height: 22px; border-radius: 50%; background: var(--page); color: var(--ink); display: grid; place-items: center; font-size: 12px; font-weight: 800; }
  .nav-steps button[aria-current='step'] { background: var(--ink); border-color: var(--ink); color: #fff; }

  .stage { padding-top: clamp(22px, 4vh, 40px); padding-bottom: clamp(40px, 8vh, 80px); display: grid; gap: clamp(18px, 3vh, 28px); }
  .part-head { display: grid; gap: 12px; max-width: 820px; }
  .part-head h2 { font-size: clamp(30px, 4.2vw, 50px); font-weight: 800; font-stretch: 108%; letter-spacing: -0.015em; }
  .part-head h2:focus { outline: none; }

  .duo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: start; }
  .phone-col { display: grid; justify-items: center; }
  .panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0; align-content: start; }
  .switch { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 14px; border-bottom: 1px solid var(--rule); }
  .back-whole { display: none; justify-self: start; align-items: center; gap: 6px; }
  @media (min-width: 800px) {
    .duo { grid-template-columns: minmax(280px, 330px) minmax(0, 1fr); gap: clamp(20px, 3vw, 36px); }
    .switch { display: none; }
    .back-whole { display: inline-flex; }
  }
  /* keep the phone beside a long panel, but only when the whole phone fits on screen */
  @media (min-width: 800px) and (min-height: 800px) {
    .phone-col { position: sticky; top: calc(var(--nav-h) + 14px); }
  }
  .narrow { display: none; }
  @media (max-width: 799px) {
    .nav-steps .t { display: none; }
    .nav-steps button { padding: 2px 3px; }
    .wide { display: none; }
    .narrow { display: inline; }
  }
  @media (max-width: 420px) {
    .nav-row { gap: 6px; }
    .nav-steps { gap: 4px; }
    .nav-btn { padding-left: 11px; padding-right: 11px; }
  }
  /* very small phones: the Back button keeps its arrow and drops the word */
  @media (max-width: 350px) {
    .nav-btn.back .lbl { display: none; }
    .nav-btn.back { min-width: 44px; justify-content: center; }
  }

  /* part 1: the phone's screen */
  .check { display: grid; gap: 14px; padding: 6px 6px 0; }
  .check-year { font-size: 54px; font-weight: 820; font-stretch: 80%; line-height: 1; text-align: center; font-variant-numeric: tabular-nums; }
  .check-list { margin: 0; display: grid; gap: 0; }
  .check-list > div { display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 8px; align-items: baseline; padding: 9px 0; border-top: 1px solid var(--grid); }
  .check-list dt { font-size: 14px; font-weight: 650; color: var(--ink-2); }
  .check-list dd { margin: 0; display: grid; gap: 1px; }
  .check-list dd b { font-size: 22px; font-weight: 800; font-stretch: 88%; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .check-list dd span { font-size: 13px; line-height: 1.3; color: var(--ink-2); }
  .check-ctl { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; align-items: center; }
  .play { min-height: 42px; padding: 6px 8px; }

  .part-foot { display: flex; flex-wrap: wrap; gap: 10px; align-items: stretch; justify-content: space-between; border-top: 1px solid var(--rule); padding-top: 18px; }
  .foot-btn { text-align: left; line-height: 1.3; }
  .foot-btn.next { margin-left: auto; }
</style>
