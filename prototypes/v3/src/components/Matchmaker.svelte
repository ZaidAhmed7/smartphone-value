<script>
  // Climax: ZA3 Shopping Shelf as a matchmaker. Readers say what matters to them; the shelf,
  // the verdict and the side-by-side comparison update together (linked views).
  import * as d3 from 'd3';
  import Seg from './Seg.svelte';
  import TryIt from './TryIt.svelte';
  import { BRANDS, BRAND_COLOR, FEATURE, specByKey, fmtUSD, phonesIn } from '../lib/data.js';

  let { D } = $props();
  const ORDER = ['battery_mah', 'storage_gb', 'screen_in', 'ram_gb', 'camera_mp'];
  const LEVELS = [
    { value: 0, label: 'Don’t care' },
    { value: 1, label: 'Matters' },
    { value: 3, label: 'Top priority' },
  ];
  let weights = $state(Object.fromEntries(ORDER.map((k) => [k, 1])));
  let only = $state(true);
  let picks = $state([]);

  const all = $derived(phonesIn(D, D.last).sort((a, b) => a.price - b.price || BRANDS.indexOf(a.brand) - BRANDS.indexOf(b.brand)));
  const minPrice = $derived(d3.min(all, (p) => p.price));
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
  const why = $derived(
    !winner
      ? ''
      : strict.length === counted.length
        ? `It has the most of everything you picked${extra}.`
        : strict.length && ties.length
          ? `It has the most ${names(strict)} and ties for the most ${names(ties)}${extra}.`
          : strict.length
            ? `It has the most ${names(strict)} of the phones shown${extra}.`
            : ties.length
              ? `It ties for the most ${names(ties)} and gives the best mix for its price${extra}.`
              : `It does not lead any single spec, but it gives the best mix for its price${extra}.`
  );

  // Compare panel: the two phones the reader picked, else the top two values.
  function pick(id) {
    const next = picks.filter((x) => x !== id);
    next.push(id);
    picks = next.slice(-2);
  }
  const shownIds = $derived(new Set(shown.map((p) => p.id)));
  const compare = $derived.by(() => {
    const valid = picks.filter((id) => shownIds.has(id));
    const ids = [...valid];
    for (const r of ranked) if (ids.length < 2 && !ids.includes(r.p.id)) ids.push(r.p.id);
    return ids.map((id) => scored.find((s) => s.p.id === id)).filter(Boolean);
  });

  function preset(k) {
    for (const key of ORDER) weights[key] = k === null ? 1 : key === k ? 3 : 1;
  }
</script>

<section class="chapter wrap climax" id="answer">
  <div class="chapter-head">
    <p class="kicker">The answer</p>
    <h2>So which phone should you buy?</h2>
    <p class="message">
      When every flagship costs about the same, the best phone for your money is not the cheapest or the newest. It is the one that leads in what you actually use.
    </p>
    <p class="dek">Tell the shelf what matters to you. It compares the {D.last} flagships that launched at {fmtUSD(minPrice)}, spec by spec, against the best of the group. Then add the pricier phone to see what more money buys.</p>
  </div>

  <div class="mm">
    <div class="card controls">
      <h3>What matters to you?</h3>
      {#each ORDER as k}
        {@const s = specByKey[k]}
        <div class="crow">
          <p class="clabel"><b>{s.label}</b><span>{s.about}</span></p>
          <Seg label="How much {s.label} matters" bind:value={weights[k]} options={LEVELS} />
        </div>
      {/each}
      <div class="presets">
        <span class="note">Quick picks:</span>
        <button class="btn" type="button" onclick={() => preset(null)}>Everything equal</button>
        <button class="btn" type="button" onclick={() => preset('battery_mah')}>Battery first</button>
        <button class="btn" type="button" onclick={() => preset('storage_gb')}>Storage first</button>
      </div>
      <label class="only"><input type="checkbox" checked={!only} onchange={(e) => (only = !e.currentTarget.checked)} /> Also show {all.filter((p) => p.price > minPrice).map((p) => `the ${p.model} (${fmtUSD(p.price)})`).join(", ")}</label>
    </div>

    <div class="card results">
      <div class="verdict" aria-live="polite">
        <p class="v-label">Best value for you</p>
        <p class="v-name">{winner?.p.model}</p>
        <p class="v-why">{why}</p>
      </div>

      <div class="shelf" role="group" aria-label="Phones launched in {D.last}" style="grid-template-columns: repeat({scored.length}, minmax(0, 1fr))">
        {#each scored as s (s.p.id)}
          {@const isBest = s === winner}
          {@const picked = compare.some((c) => c.p.id === s.p.id)}
          <button type="button" class="ph" class:picked aria-pressed={picked} onclick={() => pick(s.p.id)} aria-label="{s.p.model}, {fmtUSD(s.p.price)}, match {Math.round(s.match * 100)}%{isBest ? ', best value' : ''}. Click to compare.">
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
          </button>
        {/each}
        <div class="board" aria-hidden="true"></div>
      </div>
      <p class="note">The blue fill is how close each phone comes to the best of this group on the specs you picked, weighted by how much you care. The star marks the most fill per dollar.</p>

      <div class="compare">
        <div class="cmp-head">
          <p class="chart-title">Side by side</p>
          <TryIt>Tap any two phones on the shelf to compare them.</TryIt>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col"><span class="sr-only">Spec</span></th>
              {#each compare as c}<th scope="col">{c.p.model}<span>{fmtUSD(c.p.price)}</span></th>{/each}
            </tr>
          </thead>
          <tbody>
            {#each ORDER as k}
              {@const s = specByKey[k]}
              {@const top = d3.max(compare, (c) => c.p[k])}
              <tr class:muted={weights[k] === 0}>
                <th scope="row">{s.label}{#if weights[k] === 0}<span class="nc">not counted</span>{/if}</th>
                {#each compare as c}
                  {@const lead = c.p[k] === top && compare.some((o) => o.p[k] !== top)}
                  <td class:lead>
                    <span class="bar"><span style="width:{(c.p[k] / best[k]) * 100}%"></span></span>
                    <span class="val">{s.fmt(c.p[k])}{#if lead}<span class="more">Most</span>{/if}</span>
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
  .message { font-size: clamp(22px, 2.4vw, 30px); line-height: 1.3; font-weight: 700; font-stretch: 104%; max-width: 34ch; }
  .mm { display: grid; grid-template-columns: minmax(300px, 400px) minmax(0, 1fr); gap: 24px; align-items: start; }
  @media (max-width: 960px) { .mm { grid-template-columns: minmax(0, 1fr); } }
  h3 { font-size: 20px; font-stretch: 104%; margin-bottom: 4px; }
  .controls { display: grid; gap: 16px; position: sticky; top: 16px; }
  @media (max-width: 960px) { .controls { position: static; } }
  .crow { display: grid; gap: 6px; }
  .clabel { display: grid; font-size: 16px; line-height: 1.3; }
  .clabel span { font-size: 13px; color: var(--muted); }
  .crow :global(.seg) { width: 100%; }
  .crow :global(.seg button) { flex: 1; justify-content: center; padding: 6px 8px; }
  .presets { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .only { display: flex; gap: 8px; align-items: center; font-size: 15px; cursor: pointer; }
  .only input { width: 18px; height: 18px; accent-color: var(--ink); }
  .results { display: grid; gap: 18px; }
  .verdict { display: grid; gap: 2px; }
  .v-label { font-size: 15px; font-weight: 650; color: var(--muted); }
  .v-name { font-size: clamp(34px, 4vw, 52px); font-weight: 820; font-stretch: 108%; line-height: 1.05; letter-spacing: -0.015em; }
  .v-why { font-size: 18px; color: var(--ink-2); }
  .shelf { position: relative; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(8px, 2vw, 22px); padding: 0 6px 0; }
  .board { position: absolute; left: 0; right: 0; bottom: 88px; height: 8px; border-radius: 4px; background: #d5d9df; z-index: 0; }
  .ph { position: relative; z-index: 1; display: grid; justify-items: center; gap: 4px; background: none; border: 0; padding: 6px 4px 8px; border-radius: 12px; cursor: pointer; color: var(--ink); }
  .ph:hover { background: var(--page); }
  .ph.picked { background: var(--feature-soft); }
  .star { visibility: hidden; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; color: var(--good); }
  .star.on { visibility: visible; }
  .body { position: relative; width: min(100%, 70px); aspect-ratio: 9 / 17; border: 3px solid; border-radius: 15px; background: var(--panel); overflow: hidden; display: block; margin-bottom: 14px; }
  .fill { position: absolute; left: 0; right: 0; bottom: 0; background: #86b6ef; border-top: 3px solid var(--feature); transition: height 0.6s cubic-bezier(0.2, 0.7, 0.2, 1); }
  .pmatch { font-size: 14px; color: var(--ink-2); }
  .pmatch b { font-size: 17px; font-weight: 800; color: var(--ink); }
  .pname { font-weight: 700; font-size: 15px; text-align: center; line-height: 1.2; }
  .pprice { font-size: 14px; color: var(--muted); }
  .compare { border-top: 1px solid var(--rule); padding-top: 16px; display: grid; gap: 10px; }
  .cmp-head { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid var(--grid); vertical-align: middle; }
  thead th { font-size: 16px; }
  thead th span { display: block; font-weight: 400; font-size: 13px; color: var(--muted); }
  tbody th { font-weight: 600; width: 30%; }
  td { width: 35%; }
  .bar { display: block; height: 8px; background: var(--grid); border-radius: 4px; overflow: hidden; margin-bottom: 4px; }
  .bar span { display: block; height: 100%; background: var(--feature); border-radius: 4px; transition: width 0.5s; }
  .val { font-variant-numeric: tabular-nums; }
  td.lead .val { font-weight: 750; }
  .more { font-weight: 700; color: var(--good); font-size: 12px; margin-left: 8px; }
  tr.muted th, tr.muted td { color: var(--muted); }
  tr.muted .bar span { background: var(--axis); }
  .nc { display: block; font-size: 12.5px; font-weight: 400; }
</style>
