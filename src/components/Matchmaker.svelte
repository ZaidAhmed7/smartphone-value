<script>
  // The answer: ZA3 Shopping Shelf as a matchmaker. The reader says what matters most, and
  // the best phone for that choice appears directly under the buttons they pressed. The shelf
  // and the side-by-side table update with it (linked views).
  import * as d3 from 'd3';
  import Seg from './Seg.svelte';
  import Hint from './Hint.svelte';
  import Flash from './Flash.svelte';
  import { tick } from 'svelte';
  import { BRANDS, BRAND_COLOR, specByKey, fmtUSD, fmtRatio, phonesIn, numWord, listAnd, growth } from '../lib/data.js';
  import { showResult } from '../lib/motion.js';
  import { TITLE } from '../lib/screens.js';

  let { D } = $props();
  const ORDER = ['battery_mah', 'storage_gb', 'screen_in', 'ram_gb', 'camera_mp'];
  const LEVELS = [
    { value: 0, label: 'Don’t care' },
    { value: 1, label: 'Matters' },
    { value: 3, label: 'Top priority' },
  ];
  // one-tap choices: every feature the same, or one feature as the top priority
  const QUICK = [
    { key: 'all', label: 'Everything equally' },
    { key: 'battery_mah', label: 'Battery' },
    { key: 'storage_gb', label: 'Storage' },
    { key: 'screen_in', label: 'Screen size' },
    { key: 'ram_gb', label: 'Memory' },
    // "Megapixels", not "Camera": the choice counts megapixels, and a megapixel count cannot say which camera is better
    { key: 'camera_mp', label: 'Megapixels' },
  ];
  let weights = $state(Object.fromEntries(ORDER.map((k) => [k, 1])));
  let only = $state(true);
  let picks = $state([]);
  let fine = $state(false); // the five separate settings stay folded away until asked for

  const all = $derived(phonesIn(D, D.last).sort((a, b) => a.price - b.price || BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand)));
  const minPrice = $derived(d3.min(all, (p) => p.price));
  const pricier = $derived(all.filter((p) => p.price > minPrice));
  const shown = $derived(only ? all.filter((p) => p.price === minPrice) : all);
  const best = $derived(Object.fromEntries(ORDER.map((k) => [k, d3.max(shown, (p) => p[k])])));
  const totalW = $derived(d3.sum(ORDER, (k) => weights[k]));
  const W = (k) => (totalW > 0 ? weights[k] : 1);
  const scored = $derived(
    shown.map((p) => {
      const match = d3.sum(ORDER, (k) => W(k) * (p[k] / best[k])) / d3.sum(ORDER, (k) => W(k));
      return { p, match, value: match / p.price };
    })
  );
  const ranked = $derived([...scored].sort((a, b) => b.value - a.value));
  const winner = $derived(ranked[0]);
  const counted = $derived(ORDER.filter((k) => W(k) > 0));
  const leads = $derived(winner ? counted.filter((k) => winner.p[k] === best[k]) : []);
  const strict = $derived(leads.filter((k) => shown.filter((p) => p[k] === best[k]).length === 1));
  const ties = $derived(leads.filter((k) => !strict.includes(k)));
  const WORD = { battery_mah: 'battery', storage_gb: 'storage', screen_in: 'screen', ram_gb: 'memory', camera_mp: 'megapixels' };
  const names = (ks) => {
    const l = ks.map((k) => WORD[k]);
    return l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
  };
  const extra = $derived(winner && winner.p.price > minPrice ? `, for ${fmtUSD(winner.p.price - minPrice)} more than the others` : '');
  // which one-tap choice the current settings amount to (none, once the reader mixes their own)
  const active = $derived.by(() => {
    if (ORDER.every((k) => weights[k] === 1)) return 'all';
    const tops = ORDER.filter((k) => weights[k] === 3);
    return tops.length === 1 && ORDER.every((k) => k === tops[0] || weights[k] === 1) ? tops[0] : null;
  });
  // The group the winner is the best of, named in the label above it: "the three $799 phones" or
  // "all four phones". "Best value" is never left without its group.
  const groupWord = $derived(numWord(shown.length));
  const vLabel = $derived(shown.length === all.length ? `Best value of all ${groupWord} phones` : `Best value of the ${groupWord} ${fmtUSD(minPrice)} phones`);
  const CAPW = { battery_mah: 'Battery', storage_gb: 'Storage', screen_in: 'Screen', ram_gb: 'Memory', camera_mp: 'Megapixels' };
  const why = $derived.by(() => {
    if (!winner) return '';
    // One feature picked as the top priority: the reason starts with how the winner does on that
    // feature, whether it leads it or not, with the two values. The winner is the best mix, which
    // is not always the phone that leads the feature picked.
    if (active && active !== 'all') {
      const k = active;
      const s = specByKey[k];
      const v = winner.p[k];
      const holders = shown.filter((p) => p[k] === best[k]);
      const oStrict = strict.filter((x) => x !== k);
      const oTies = ties.filter((x) => x !== k);
      const the = (list) => listAnd(list.map((p) => `the ${p.model}`));
      if (v === best[k]) {
        const first =
          holders.length === 1
            ? `${CAPW[k]}: ${s.fmt(v)}, the most of the ${groupWord}.`
            : `${CAPW[k]}: ${s.fmt(v)}, tied with ${the(holders.filter((p) => p !== winner.p))} for the most of the ${groupWord}.`;
        const second =
          oStrict.length && oTies.length
            ? `It also has the most ${names(oStrict)} and ties for the most ${names(oTies)}${extra}.`
            : oStrict.length
              ? `It also has the most ${names(oStrict)}${extra}.`
              : oTies.length
                ? `It also ties for the most ${names(oTies)}${extra}.`
                : extra
                  ? `It costs ${fmtUSD(winner.p.price - minPrice)} more than the others.`
                  : '';
        return `${first} ${second}`.trim();
      }
      const first = `${CAPW[k]}: ${s.fmt(v)}, against ${s.fmt(best[k])} on ${the(holders)}.`;
      const second =
        oStrict.length && oTies.length
          ? `It still has the best mix: the most ${names(oStrict)}, and it ties for the most ${names(oTies)}${extra}.`
          : oStrict.length
            ? `It still has the best mix: the most ${names(oStrict)}${extra}.`
            : oTies.length
              ? `It still has the best mix: it ties for the most ${names(oTies)}${extra}.`
              : `It still has the best mix for its price${extra}.`;
      return `${first} ${second}`;
    }
    return strict.length === counted.length
      ? `It has the most of everything you picked${extra}.`
      : strict.length && ties.length
        ? `It has the most ${names(strict)} and ties for the most ${names(ties)}${extra}.`
        : strict.length
          ? `It has the most ${names(strict)} of the phones shown${extra}.`
          : ties.length
            ? `It ties for the most ${names(ties)} and gives the best mix for its price${extra}.`
            : `It does not lead any single feature, but it gives the best mix for its price${extra}.`;
  });

  // ---- the title question, answered once more on this screen, with the three numbers behind it ----
  const decade = $derived(growth(D, D.first, D.last));
  const decadeReal = $derived(growth(D, D.first, D.last, { real: true }));
  const pc = (v) => `${Math.round(v * 100)}%`;
  const featSaid = $derived(1 + decade.fg >= 2 ? `reached ${fmtRatio(1 + decade.fg)} their ${D.first} level` : `grew ${pc(decade.fg)}`);

  // ---- what the main message comes to for the newest phones ----
  // Among the phones at the lowest price: which one leads a feature outright. Megapixels are left
  // out, because a megapixel count cannot rank cameras (see the takeaways below this section).
  const cheapSet = $derived(all.filter((p) => p.price === minPrice));
  const SOLO = ['battery_mah', 'storage_gb', 'ram_gb', 'screen_in'];
  const soloLeads = $derived(
    SOLO.map((k) => {
      const top = d3.max(cheapSet, (p) => p[k]);
      const who = cheapSet.filter((p) => p[k] === top);
      return who.length === 1 ? { k, p: who[0] } : null;
    }).filter(Boolean)
  );
  // a pricier phone that leads or ties on every feature among all the phones of the year
  const sweep = $derived(pricier.filter((p) => ORDER.every((k) => p[k] === d3.max(all, (q) => q[k]))));

  // Side by side: the two phones the reader tapped, else the top two values.
  let verdictEl = $state();
  let compareEl = $state();
  async function pick(id) {
    const next = picks.filter((x) => x !== id);
    next.push(id);
    picks = next.slice(-2);
    await tick();
    showResult(compareEl);
  }
  const shownIds = $derived(new Set(shown.map((p) => p.id)));
  const compare = $derived.by(() => {
    const valid = picks.filter((id) => shownIds.has(id));
    const ids = [...valid];
    // With nothing tapped, and a winner that does not lead the feature picked, the table sets the
    // winner beside the phone that does lead it: the phone the reason sentence has just named.
    if (!ids.length && winner && active && active !== 'all' && winner.p[active] !== best[active]) {
      const lead = shown.find((p) => p[active] === best[active]);
      ids.push(winner.p.id);
      if (lead) ids.push(lead.id);
    }
    for (const r of ranked) if (ids.length < 2 && !ids.includes(r.p.id)) ids.push(r.p.id);
    return ids.map((id) => scored.find((s) => s.p.id === id)).filter(Boolean);
  });

  async function quick(key) {
    for (const k of ORDER) weights[k] = key === 'all' ? 1 : k === key ? 3 : 1;
    await tick();
    showResult(verdictEl);
  }
</script>

<section class="chapter wrap">
  <div class="chapter-head">
    <p class="kicker">The answer</p>
    <p class="title-answer">
      <b>{TITLE}</b>
      {#if decade.fg > 0 && decade.pg > 0}Both.{/if}
      On paper the five features {featSaid}, while the average launch price rose {pc(decade.pg)}, or {pc(decadeReal.pg)} in {D.cpiBase} dollars.
    </p>
    <h2 data-focus tabindex="-1">Which phone should you buy?</h2>
    <p class="message">
      When every flagship costs about the same, the best phone for your money is not the cheapest or the newest. It is the one that leads in what you actually use.
    </p>
    {#if soloLeads.length || sweep.length}
      <p class="message-sub">
        {#if soloLeads.length}
          Among the {numWord(cheapSet.length)} {fmtUSD(minPrice)} phones of {D.last} that is {listAnd(soloLeads.map((l) => `the ${l.p.model} for ${WORD[l.k]}`))}.
        {/if}
        {#each sweep as p (p.id)}
          For {fmtUSD(p.price - minPrice)} more, the {p.model} leads or ties on all {numWord(ORDER.length)} features.
        {/each}
      </p>
    {/if}
    <Hint start>Pick what matters most to you. The best {D.last} phone for that choice appears under the buttons.</Hint>
  </div>

  <div class="mm">
    <div class="card choose">
      <h3 id="mm-q">What matters most to you?</h3>
      <div class="quick" role="group" aria-labelledby="mm-q">
        {#each QUICK as q (q.key)}
          <button type="button" class="chip" aria-pressed={active === q.key} onclick={() => quick(q.key)}>{q.label}</button>
        {/each}
      </div>
      {#if active === null}<p class="note">You set your own mix below.</p>{/if}

      <div class="verdict" aria-live="polite" bind:this={verdictEl}>
        <p class="v-label">{vLabel}</p>
        <Flash on={`${winner?.p.id}|${why}`} tag="div">
          <p class="v-name">{winner?.p.model}</p>
          <p class="v-why">{why}</p>
        </Flash>
      </div>

      {#if pricier.length}
        <label class="only">
          <input type="checkbox" checked={!only} onchange={(e) => (only = !e.currentTarget.checked)} />
          <span>Also show {pricier.map((p) => `the ${p.model} (${fmtUSD(p.price)})`).join(', ')}</span>
        </label>
      {/if}

      <button type="button" class="btn fine-toggle" aria-expanded={fine} onclick={() => (fine = !fine)}>
        {fine ? 'Hide the five settings' : 'Set each feature yourself'}
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={fine ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
      </button>
      {#if fine}
        <div class="fine">
          {#each ORDER as k}
            {@const s = specByKey[k]}
            <div class="crow">
              <p class="clabel"><b>{s.label}</b><span>{s.about}</span></p>
              <Seg label="How much {s.label} matters" bind:value={weights[k]} options={LEVELS} />
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <div class="card results">
      <p class="chart-title">The {D.last} shelf: {shown.length === all.length ? `all ${numWord(shown.length)} flagships` : `the ${numWord(shown.length)} flagships that launched at ${fmtUSD(minPrice)}`}</p>
      <Hint>Tap two phones to compare them in the table below.</Hint>
      <div class="shelf" class:four={scored.length > 3} role="group" aria-label="Phones launched in {D.last}" style="--n:{scored.length}">
        {#each scored as s (s.p.id)}
          {@const isBest = s === winner}
          {@const picked = compare.some((c) => c.p.id === s.p.id)}
          <button type="button" class="ph" class:picked aria-pressed={picked} onclick={() => pick(s.p.id)} aria-label="{s.p.model}, {fmtUSD(s.p.price)}, match {Math.round(s.match * 100)}%{isBest ? ', best value' : ''}{picked ? ', in the comparison' : '. Tap to compare.'}">
            <span class="star" class:on={isBest}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor" /></svg>
              Best value
            </span>
            <span class="body" style="border-color:{BRAND_COLOR[s.p.brand]}">
              <span class="fill" style="height:{Math.round(s.match * 100)}%"></span>
            </span>
            <span class="pname">{s.p.model}</span>
            <span class="pprice">{fmtUSD(s.p.price)}</span>
            <span class="pmatch">Match <b>{Math.round(s.match * 100)}%</b></span>
            <span class="pcmp" class:on={picked}>
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
              Comparing
            </span>
          </button>
        {/each}
      </div>
      <p class="note">The blue fill is how close each phone comes to the best of this group on the features you picked, weighted by how much you care. The star marks the most fill per dollar.</p>

      <div class="compare" bind:this={compareEl}>
        <div aria-live="polite"><Flash on={compare.map((c) => c.p.id).join('|')} class="chart-title">Side by side: {compare.map((c) => c.p.model).join(' and ')}</Flash></div>
        <table>
          <thead>
            <tr>
              <th scope="col"><span class="sr-only">Feature</span></th>
              {#each compare as c (c.p.id)}<th scope="col">{c.p.model}<span>{fmtUSD(c.p.price)}</span></th>{/each}
            </tr>
          </thead>
          <tbody>
            {#each ORDER as k}
              {@const s = specByKey[k]}
              {@const top = d3.max(compare, (c) => c.p[k])}
              <tr class:muted={weights[k] === 0}>
                <th scope="row">{s.label}{#if weights[k] === 0}<span class="nc">not counted</span>{/if}</th>
                {#each compare as c (c.p.id)}
                  {@const lead = c.p[k] === top && compare.some((o) => o.p[k] !== top)}
                  <td class:lead>
                    <span class="bar"><span style="width:{(c.p[k] / best[k]) * 100}%"></span></span>
                    <span class="val"><span class="num">{s.fmt(c.p[k])}</span>{#if lead}<span class="more">Most</span>{/if}</span>
                  </td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
</section>

<style>
  /* This header holds more than the other screens' (the title question answered, the message, and
     what the message comes to in 2025). On a wide screen it gets a wider measure, so it takes fewer
     lines and the first thing to do stays on the first screenful of a laptop. */
  .chapter-head { max-width: 920px; }
  .message { font-size: clamp(20px, 2.2vw, 28px); line-height: 1.3; font-weight: 700; font-stretch: 104%; max-width: 50ch; }
  /* the title question and its answer, before this screen's own question */
  .title-answer { font-size: clamp(16px, 1.5vw, 18px); line-height: 1.5; color: var(--ink-2); max-width: 80ch; border-left: 4px solid var(--axis); padding: 2px 0 2px 12px; }
  .title-answer b { color: var(--ink); }
  /* what the message comes to for this year's phones */
  .message-sub { font-size: clamp(16px, 1.5vw, 18px); line-height: 1.5; color: var(--ink-2); max-width: 80ch; }
  .mm { display: grid; grid-template-columns: minmax(300px, 400px) minmax(0, 1fr); gap: 24px; align-items: start; }
  @media (max-width: 960px) { .mm { grid-template-columns: minmax(0, 1fr); } }
  h3 { font-size: 20px; font-stretch: 104%; }
  .choose { display: grid; gap: 14px; }
  .quick { display: flex; flex-wrap: wrap; gap: 8px; }
  .quick .chip { min-height: 42px; padding: 8px 15px; font-size: 15px; }
  .verdict { display: grid; gap: 2px; border-top: 1px solid var(--rule); padding-top: 14px; }
  .v-label { font-size: 14px; font-weight: 700; color: var(--muted); }
  .v-name { font-size: clamp(32px, 3.6vw, 46px); font-weight: 820; font-stretch: 108%; line-height: 1.05; letter-spacing: -0.015em; }
  .v-why { font-size: 17px; line-height: 1.4; color: var(--ink-2); margin-top: 4px; }
  .only { display: flex; gap: 10px; align-items: flex-start; font-size: 15px; line-height: 1.35; cursor: pointer; border-top: 1px solid var(--rule); padding-top: 14px; }
  .only input { width: 20px; height: 20px; flex: none; accent-color: var(--ink); margin: 0; }
  .fine-toggle { display: inline-flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; text-align: left; }
  .fine-toggle svg { flex: none; }
  .fine { display: grid; gap: 14px; }
  .crow { display: grid; gap: 6px; }
  .clabel { display: grid; font-size: 16px; line-height: 1.3; }
  .clabel span { font-size: 13px; color: var(--muted); }
  .crow :global(.seg) { width: 100%; }
  .crow :global(.seg button) { flex: 1; justify-content: center; padding: 6px 8px; }

  .results { display: grid; gap: 14px; container-type: inline-size; }
  .shelf { position: relative; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: clamp(6px, 1.4vw, 14px); border-bottom: 8px solid #d5d9df; padding-bottom: 10px; }
  /* each phone on the shelf is a button, and looks like one */
  .ph { font: inherit; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 4px; background: var(--panel); border: 2px solid var(--axis); padding: 8px 4px 8px; border-radius: 12px; cursor: pointer; color: var(--ink); min-width: 0; }
  .ph:hover { border-color: var(--ink); background: var(--page); }
  .ph.picked { border-color: var(--ink); background: var(--page); }
  .star { visibility: hidden; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; color: var(--good); line-height: 1.2; text-align: center; }
  .star.on { visibility: visible; }
  .body { position: relative; width: min(100%, 70px); aspect-ratio: 9 / 17; border: 3px solid; border-radius: 15px; background: var(--panel); overflow: hidden; display: block; margin-bottom: 6px; }
  .fill { position: absolute; left: 0; right: 0; bottom: 0; background: #86b6ef; border-top: 3px solid var(--feature); transition: height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1); }
  .pname { font-weight: 700; font-size: 15px; text-align: center; line-height: 1.2; }
  .pprice { font-size: 14px; color: var(--muted); }
  .pmatch { font-size: 14px; color: var(--ink-2); }
  .pmatch b { font-size: 17px; font-weight: 800; color: var(--ink); }
  .pcmp { visibility: hidden; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 750; line-height: 1.2; }
  .pcmp.on { visibility: visible; }
  /* If a fallback font is too wide for the table on a very small screen, the table scrolls inside its own box, not the page. */
  .compare { border-top: 1px solid var(--rule); padding-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--grid); vertical-align: middle; }
  thead th { font-size: 16px; }
  thead th span { display: block; font-weight: 400; font-size: 13px; color: var(--muted); }
  tbody th { font-weight: 600; width: 30%; }
  td { width: 35%; }
  .bar { display: block; height: 8px; background: var(--grid); border-radius: 4px; overflow: hidden; margin-bottom: 4px; }
  .bar span { display: block; height: 100%; background: var(--feature); border-radius: 4px; transition: width 0.5s; }
  .val { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; font-variant-numeric: tabular-nums; }
  .num { white-space: nowrap; }
  td.lead .val { font-weight: 750; }
  .more { font-weight: 700; color: var(--good); font-size: 12px; }
  tr.muted th, tr.muted td { color: var(--muted); }
  tr.muted .bar span { background: var(--axis); }
  .nc { display: block; font-size: 12.5px; font-weight: 400; }

  /* ---- narrow screens. These come last so they win over the rules above. ---- */
  /* four phones on a narrow screen stand on two shelves of two, so every label still fits */
  @container (max-width: 380px) {
    .shelf.four { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 1fr; row-gap: 28px; }
    .shelf.four::before { content: ''; position: absolute; left: 0; right: 0; top: calc(50% - 9px); height: 8px; background: #d5d9df; }
  }
  @container (max-width: 290px) {
    .ph { padding-left: 2px; padding-right: 2px; }
    .star, .pcmp { font-size: 11px; gap: 3px; }
    .pcmp svg { display: none; }
    table { font-size: 14px; }
    th, td { padding-left: 2px; padding-right: 2px; }
    thead th { font-size: 15px; }
    tbody th { font-size: 13px; }
    .num { white-space: normal; } /* a wider fallback font may wrap a value here instead of widening the table */
    .pname { font-size: 14px; }
  }
</style>
