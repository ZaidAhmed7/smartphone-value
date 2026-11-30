<script>
  // One part of the four-part story, told with the phone. Each part asks a question. The
  // reader taps a labeled part of the phone and its comparison opens in the panel beside the
  // phone (below it on a narrow screen), which has room for the chart, its labels and the
  // takeaway. Nothing floats over a chart: every explanation has its own space.
  // Moving between parts is the job of the top bar and the foot of the screen (see App).
  import { tick, untrack, onDestroy } from 'svelte';
  import Phone from './Phone.svelte';
  import Hint from './Hint.svelte';
  import PanelByBrand from './panels/PanelByBrand.svelte';
  import PanelScales from './panels/PanelScales.svelte';
  import PanelGrowth from './panels/PanelGrowth.svelte';
  import PanelFingerprint from './panels/PanelFingerprint.svelte';
  import PanelStaircase from './panels/PanelStaircase.svelte';
  import PanelCalendar from './panels/PanelCalendar.svelte';
  import { BRANDS, BRAND_COLOR, PHONE_PARTS, MEASURES, PRICE_MEASURE, specByKey, fmtUSD, groupFig, dollarsOf, spanOf, TO, listAnd, numWord, growth, phonesIn, priceOf, priceRange, byBrand } from '../lib/data.js';
  import { PARTS } from '../lib/screens.js';
  import { reduced } from '../lib/motion.js';

  // `part` is 0 to 3. `brand` and `mi` (which model, in part 4) belong to the reader's whole
  // visit, so the parent keeps them; everything else starts fresh in each part.
  let { D, part, brand = $bindable('Apple'), mi = $bindable(0) } = $props();
  const here = $derived(PARTS[part]);
  // the chart each part opens with, by name, so the way back to it can be labeled
  const OVERVIEW = [null, 'the scales', 'the fingerprint', 'the staircase'];
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  let sel = $state(null); // parts 2–4: which part of the phone is open (null = the overview chart)
  let year = $state(untrack(() => (part === 0 ? D.first : D.last)));
  let real = $state(false); // launch prices in base-year (2025) dollars instead of launch-year dollars
  let period = $state(null); // part 2: the two-year scale in focus

  // After a tap on the phone, put the result on screen. Side by side, the phone and its panel
  // line up just under the bar; stacked (narrow screens), the panel does, since it sits below
  // the phone.
  let panelEl = $state();
  let duoEl = $state();
  function reveal() {
    const el = window.matchMedia('(min-width: 800px)').matches ? duoEl : panelEl;
    if (!el) return;
    const navH = Math.max(0, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
    const top = el.getBoundingClientRect().top;
    if (Math.abs(top - navH - 12) > 24) window.scrollTo({ top: window.scrollY + top - navH - 12, behavior: reduced ? 'instant' : 'smooth' });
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
  // the cheapest and the priciest of the year, with the models behind each amount
  const range = $derived(priceRange(D, year, real));
  const who = (list) => listAnd(list.map((p) => p.model));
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
  // Every value here is an average: the four flagships launched in a year, added up and
  // divided by four. In part 2 the features appear for the first time, so each part of the
  // phone carries a one-line definition with its unit. In part 3 the same line gives the
  // growth instead, with its baseline named ("8× the 2015 average").
  const decade = $derived(growth(D, D.first, D.last));
  const baseline = $derived(`the ${D.first} average`);
  // the eight phones behind the two averages, named under the phone's caption
  const group = (y) => listAnd(phonesIn(D, y).map((p) => p.model));
  const avgWho = $derived(`${D.first}: ${group(D.first)}. ${D.last}: ${group(D.last)}.`);
  // The six growth figures on the phone are read as one list, so they share one unit (see
  // groupFig): "8× the 2015 average" beside "1.69× the 2015 average (+69%)".
  const fig = $derived(groupFig([1 + decade.pg, ...PHONE_PARTS.map((k) => decade.ratio[k])]));
  const avgTag = $derived([
    { id: 'price', label: 'Price', value: spanOf(PRICE_MEASURE, decade.A.price, decade.B.price), note: part === 1 ? PRICE_MEASURE.gloss : fig.vsBase(1 + decade.pg, baseline) },
  ]);
  const avgParts = $derived(
    PHONE_PARTS.map((k) => {
      const s = specByKey[k];
      return { id: k, label: s.part, value: spanOf(s, decade.A[k], decade.B[k]), note: part === 1 ? s.gloss : fig.vsBase(decade.ratio[k], baseline) };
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

<section class="story wrap" id="story" aria-label="Part {part + 1} of {PARTS.length}: {here.chip}">
  <header class="part-head">
    <p class="kicker">Part {part + 1} of {PARTS.length} · {here.chip}</p>
    <h2 data-focus tabindex="-1">{here.title}</h2>
    {#if part === 0}
      <p class="dek">A flagship is a brand’s main phone of the year. Each price tag shows what one brand charged for its flagship on launch day.</p>
      <Hint start>Tap a price tag on the phone to follow that brand in the chart.</Hint>
    {:else if part === 1}
      <p class="dek">The phone is now opened up. The price tag and the five parts inside show the average of the {numWord(BRANDS.length)} brands’ flagships in {D.first} and in {D.last}.</p>
      <Hint start>Tap a part of the phone to see what it is and whether it grew more than the price.</Hint>
    {:else if part === 2}
      <p class="dek">The five features did not grow at the same pace, and the four brands are not equally strong on each one.</p>
      <Hint start>Tap a part of the phone to compare the four brands on it, year by year.</Hint>
    {:else}
      <p class="dek">The phone now shows one model and what changed from the model before it.</p>
      <Hint start>Tap a part of the phone to see in which years that part changed.</Hint>
    {/if}
  </header>

  <div class="duo" bind:this={duoEl}>
    <div class="phone-col">
      {#if part === 0}
        <Phone caption="{year} launch prices, in {dollarsOf(D, real, year)}" tags={brandTags} selected={brand} onpick={pick}>
          <div class="check">
            <div class="yearpick">
              <p class="yearpick-label">Year</p>
              <div class="yearpick-row">
                <button type="button" class="stepbtn" aria-label="Previous year" disabled={year <= D.first} onclick={() => { stop(); year = Math.max(D.first, year - 1); }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
                <p class="check-year" aria-live="polite">{year}</p>
                <button type="button" class="stepbtn" aria-label="Next year" disabled={year >= D.last} onclick={() => { stop(); year = Math.min(D.last, year + 1); }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <button type="button" class="btn play" onclick={play}>
                {#if playing}
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 5v14M17 5v14" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" /></svg>
                  Pause
                {:else}
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5l13 7.5-13 7.5z" fill="currentColor" /></svg>
                  Play {D.first} to {D.last}
                {/if}
              </button>
            </div>
            {#if range}
              <dl class="check-list">
                {#if range.diff === 0}
                  <div><dt>All {numWord(range.v.length)}</dt><dd><b>{fmtUSD(range.lo)}</b><span>{who(range.v)}</span></dd></div>
                {:else}
                  <div><dt>Cheapest</dt><dd><b>{fmtUSD(range.lo)}</b><span>{who(range.cheap)}</span></dd></div>
                  <div><dt>Priciest</dt><dd><b>{fmtUSD(range.hi)}</b><span>{who(range.dear)}</span></dd></div>
                {/if}
                <div><dt>Difference</dt><dd><b>{fmtUSD(range.diff)}</b><span>priciest minus cheapest</span></dd></div>
              </dl>
            {:else}
              <p>Price unavailable</p>
            {/if}
          </div>
        </Phone>
      {:else if part === 3}
        <Phone caption="{cur.model} ({cur.year}){prev ? `, compared with the ${prev.model}` : ''}" tags={modelTag} parts={modelParts} selected={sel} onpick={pick} />
      {:else}
        <Phone caption="Average of the {numWord(BRANDS.length)} flagships: {D.first} {TO}{D.last}" sub={avgWho} tags={avgTag} parts={avgParts} selected={sel} onpick={pick} />
      {/if}
    </div>

    <div class="panel card" bind:this={panelEl}>
      {#if part === 0}
        <!-- Stacked layout only (the rule below hides it beside the phone): there the price tags
             are above this panel and out of sight, so the same choice of brand sits here, as the
             "Showing" row does in the other parts. Side by side, the tags are the one brand control. -->
        <div class="switch" role="group" aria-label="Brand to follow in the chart">
          <span class="switch-label">Following:</span>
          {#each BRANDS as b}
            <button type="button" class="chip" aria-pressed={brand === b} onclick={() => (brand = b)}><i class="sw" style="background:{BRAND_COLOR[b]}"></i>{b}</button>
          {/each}
        </div>
      {/if}
      {#if part > 0}
        <div class="switch" role="group" aria-label="What this panel shows">
          <span class="switch-label">Showing:</span>
          <button type="button" class="chip" aria-pressed={sel === null} onclick={() => pick(null)}>{cap(OVERVIEW[part])}</button>
          {#each MEASURES as m}
            <button type="button" class="chip" aria-pressed={sel === m.key} onclick={() => pick(m.key)}>{m.part}</button>
          {/each}
        </div>
        {#if sel !== null}
          <button type="button" class="btn back-whole" onclick={() => pick(null)}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            Back to {OVERVIEW[part]}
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
</section>

<style>
  .story { padding-top: clamp(16px, 3vh, 30px); display: grid; gap: clamp(16px, 2.6vh, 24px); }
  .part-head { display: grid; gap: 10px; max-width: 820px; }
  .part-head h2 { font-size: clamp(30px, 4.2vw, 50px); font-weight: 800; font-stretch: 108%; letter-spacing: -0.015em; }
  .part-head h2:focus { outline: none; }

  .duo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; align-items: start; }
  .phone-col { display: grid; justify-items: center; }
  .panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0; align-content: start; }
  .switch { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding-bottom: 14px; border-bottom: 1px solid var(--rule); }
  .switch-label { font-size: 14px; font-weight: 650; color: var(--muted); margin-right: 2px; }
  .back-whole { display: none; justify-self: start; align-items: center; gap: 6px; }
  .back-whole svg { flex: none; }
  @media (min-width: 800px) {
    .duo { grid-template-columns: minmax(280px, 330px) minmax(0, 1fr); gap: clamp(20px, 3vw, 36px); }
    .switch { display: none; }
    .back-whole { display: inline-flex; }
  }
  /* keep the phone beside a long panel, but only when the whole phone fits on screen */
  @media (min-width: 800px) and (min-height: 800px) {
    .phone-col { position: sticky; top: calc(var(--nav-h) + 14px); }
  }

  /* part 1: the phone's screen. The year and the buttons that change it sit together. */
  .check { display: grid; gap: 12px; padding: 4px 6px 0; }
  .yearpick { display: grid; gap: 6px; justify-items: center; }
  .yearpick-label { font-size: 13px; font-weight: 700; color: var(--muted); }
  .yearpick-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; width: 100%; }
  .check-year { font-size: 52px; font-weight: 820; font-stretch: 80%; line-height: 1; text-align: center; font-variant-numeric: tabular-nums; }
  .play { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 6px 14px; width: 100%; margin-top: 4px; }
  .play svg { flex: none; }
  .check-list { margin: 0; display: grid; gap: 0; }
  .check-list > div { display: grid; grid-template-columns: 78px minmax(0, 1fr); gap: 8px; align-items: baseline; padding: 9px 0; border-top: 1px solid var(--grid); }
  .check-list dt { font-size: 14px; font-weight: 650; color: var(--ink-2); }
  .check-list dd { margin: 0; display: grid; gap: 1px; }
  .check-list dd b { font-size: 22px; font-weight: 800; font-stretch: 88%; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .check-list dd span { font-size: 13px; line-height: 1.3; color: var(--ink-2); }
</style>
