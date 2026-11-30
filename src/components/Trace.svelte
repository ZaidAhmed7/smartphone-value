<script>
  // Where a growth figure such as "8×" or "+69%" comes from. It lists the phones of the first
  // year and of the last year with their values, averages each column, and shows the division
  // that gives the figure, so the number can be checked by hand.
  import * as d3 from 'd3';
  import { BRANDS, BRAND_COLOR, measureByKey, valueOf, phonesIn, fmtRatio, fmtQuot, numWord, cellText } from '../lib/data.js';

  let { D, measure, from = D.first, to = D.last, brands = BRANDS } = $props();

  const m = $derived(measureByKey[measure]);
  const rows = $derived(brands.map((b) => ({ brand: b, a: phonesIn(D, from, [b])[0] ?? null, b: phonesIn(D, to, [b])[0] ?? null })));
  const mean = (side) => d3.mean(rows.filter((r) => r[side]), (r) => valueOf(r[side], measure));
  const A = $derived(mean('a'));
  const B = $derived(mean('b'));
  const r = $derived(B / A);
  const n = $derived(rows.filter((r) => r.a && r.b).length);
  const pct = $derived(Math.abs(Math.round((r - 1) * 100)));
  // "the 2025 average storage", and "the 2025 average for camera megapixels" (a plural reads better after "for")
  const what = $derived(m.counted ? `for ${m.thing}` : m.thing);
</script>

<section class="trace" aria-label="Where the figure {fmtRatio(r)} comes from">
  <h4>Where {fmtRatio(r)} comes from</h4>
  <div class="tablewrap">
    <table>
      <thead>
        <tr>
          <th scope="col">Brand</th>
          <th scope="col">{from} flagship</th>
          <th scope="col">{to} flagship</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row (row.brand)}
          <tr>
            <th scope="row"><span class="b"><i class="sw" style="background:{BRAND_COLOR[row.brand]}"></i>{row.brand}</span></th>
            {#each [row.a, row.b] as p}
              <td>
                {#if p}<span class="mdl">{p.model}</span><span class="v">{cellText(m.fmt(valueOf(p, measure)))}</span>{:else}<span class="mdl">No phone listed</span>{/if}
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Average of the {numWord(n)}</th>
          <td><span class="v">{cellText(m.fmt(A))}</span></td>
          <td><span class="v">{cellText(m.fmt(B))}</span></td>
        </tr>
      </tfoot>
    </table>
  </div>
  <p class="calc">
    <b>{m.fmt(B)} ÷ {m.fmt(A)} = {fmtQuot(r)}.</b>
    {#if r === 1}
      The two averages are the same.
    {:else if r >= 2}
      The {to} average {what} is {fmtRatio(r)} the {from} average.
    {:else}
      The {to} average {what} is {pct}% {r > 1 ? 'higher' : 'lower'} than the {from} average, which is the baseline.
    {/if}
    Each average is the {numWord(n)} phones’ values added up and divided by {numWord(n)}.
  </p>
</section>

<style>
  .trace { display: grid; gap: 8px; border-top: 1px solid var(--rule); padding-top: 14px; container-type: inline-size; }
  h4 { margin: 0; font-size: 16px; font-weight: 750; font-stretch: 104%; }
  .tablewrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 15px; font-variant-numeric: tabular-nums; }
  th, td { padding: 7px 8px; border-bottom: 1px solid var(--grid); text-align: left; vertical-align: top; }
  thead th { font-size: 13px; font-weight: 650; color: var(--muted); line-height: 1.25; }
  tbody th { font-weight: 700; }
  .b { display: flex; align-items: center; gap: 7px; line-height: 1.25; }
  .mdl { display: block; font-size: 13px; line-height: 1.3; color: var(--ink-2); }
  .v { display: block; font-weight: 750; white-space: nowrap; }
  tfoot th, tfoot td { border-bottom: 0; font-weight: 650; color: var(--ink-2); background: var(--page); }
  tfoot .v { color: var(--ink); }
  .calc { font-size: 15px; line-height: 1.5; color: var(--ink-2); }
  .calc b { color: var(--ink); font-variant-numeric: tabular-nums; }
  @media (max-width: 420px) {
    table { font-size: 14px; }
    th, td { padding: 6px 4px; }
  }
  /* the narrowest boxes: a value may wrap between number and unit rather than widen the table. Last, so it wins. */
  @container (max-width: 290px) {
    .v { white-space: normal; }
    th, td { padding: 6px 3px; }
  }
</style>
