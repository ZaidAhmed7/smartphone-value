<script>
  // Sits beside the "Launch price in" switch. It says that the two options are the same launch
  // price in two kinds of dollars, works one real phone from the data through both amounts, and
  // names the source of the inflation figures and the base year.
  import { fmtUSD, byBrand, CPI_NOTE } from '../lib/data.js';

  let { D, phone = null } = $props();

  // A phone launched in the base year shows the same amount twice, which explains nothing,
  // so the example falls back to that brand's first phone.
  const p = $derived.by(() => {
    if (phone && phone.year !== D.cpiBase) return phone;
    return (phone ? byBrand(D, phone.brand)[0] : null) ?? D.phones[0];
  });
  const idx = (y) => D.cpi.get(y).toFixed(1);
  // the base year's index is not always a plain twelve-month average; if not, the note says what it is
  const caveat = $derived(CPI_NOTE[D.cpiBase] ? ` (${D.cpiBase}: ${CPI_NOTE[D.cpiBase]})` : '');
</script>

<p class="note dollars">
  <b>Both options show the same launch price.</b>
  Example: the {p.model} launched at {fmtUSD(p.price)} in {p.year}. In {D.cpiBase} dollars that is <b class="amt">{fmtUSD(p.real)}</b>
  ({fmtUSD(p.price)} × {idx(D.cpiBase)} ÷ {idx(p.year)}, the consumer price index for {D.cpiBase} and for {p.year}).
  Source: U.S. Bureau of Labor Statistics, CPI-U annual averages{caveat}. Base year: {D.cpiBase}.
</p>

<style>
  .dollars { max-width: 78ch; }
  .dollars b { color: var(--ink-2); }
  .amt { font-variant-numeric: tabular-nums; }
</style>
