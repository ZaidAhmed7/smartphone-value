<script>
  import { fmtUSD } from '../lib/metrics.js';
  let { D } = $props();
  // The hook: the newest phones that share one launch price.
  const hook = $derived.by(() => {
    if (!D) return [];
    const last = D.years[D.years.length - 1];
    const latest = D.phones.filter((p) => p.year === last).sort((a, b) => a.price - b.price);
    const common = latest.filter((p) => p.price === latest[0].price);
    return common.length >= 2 ? common : latest.slice(0, 3);
  });
</script>

<header class="hero">
  <p class="eyebrow">CS171 final project, Prototype V1</p>
  <h1>Are phones getting better, or just more expensive?</h1>
  <p class="message">Three flagships, one price tag. If every phone costs about the same, the best phone for your money is the one that leads in the feature you actually use, not the cheapest and not the newest.</p>
  {#if hook.length}
    <div class="tags" aria-label="Launch prices of the newest phones">
      {#each hook as p}
        <div class="tag"><div class="phone"></div><span class="name">{p.model}</span><span class="price">{fmtUSD(p.price)}</span></div>
      {/each}
    </div>
  {/if}
</header>
