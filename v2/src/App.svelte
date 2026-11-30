<script>
  import { onMount } from 'svelte';
  import { loadData } from './lib/data.js';
  import Hero from './components/Hero.svelte';
  import Ch1Prices from './components/Ch1Prices.svelte';
  import Ch2Balance from './components/Ch2Balance.svelte';
  import Ch3Fingerprint from './components/Ch3Fingerprint.svelte';
  import Ch4Staircase from './components/Ch4Staircase.svelte';
  import Matchmaker from './components/Matchmaker.svelte';
  import Takeaways from './components/Takeaways.svelte';
  import Explore from './components/Explore.svelte';
  import Methods from './components/Methods.svelte';

  let D = $state(null);
  let error = $state(null);
  let progress = $state(0);
  onMount(() => {
    loadData().then((d) => (D = d)).catch((e) => (error = e.message));
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress = max > 0 ? scrollY / max : 0;
    };
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  });
</script>

<div class="progress" style="transform: scaleX({progress})" aria-hidden="true"></div>
{#if error}
  <p class="wrap" style="padding: 80px 0">The data could not be loaded: {error}</p>
{:else if !D}
  <p class="wrap" style="padding: 80px 0; color: var(--muted)">Loading the data…</p>
{:else}
  <main>
    <Hero {D} />
    <Ch1Prices {D} />
    <Ch2Balance {D} />
    <Ch3Fingerprint {D} />
    <Ch4Staircase {D} />
    <Matchmaker {D} />
    <Takeaways {D} />
    <Explore {D} />
    <Methods {D} />
  </main>
{/if}
