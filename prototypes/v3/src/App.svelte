<script>
  import { onMount } from 'svelte';
  import { loadData } from './lib/data.js';
  import Hero from './components/Hero.svelte';
  import PhoneStory from './components/PhoneStory.svelte';
  import Matchmaker from './components/Matchmaker.svelte';
  import Takeaways from './components/Takeaways.svelte';
  import Explore from './components/Explore.svelte';
  import Methods from './components/Methods.svelte';

  let D = $state(null);
  let error = $state(null);
  onMount(() => {
    loadData().then((d) => (D = d)).catch((e) => (error = e.message));
  });
</script>

{#if error}
  <p class="wrap" style="padding: 80px 0">The data could not be loaded: {error}</p>
{:else if !D}
  <p class="wrap" style="padding: 80px 0; color: var(--muted)">Loading the data…</p>
{:else}
  <main>
    <Hero {D} />
    <PhoneStory {D} />
    <Matchmaker {D} />
    <Takeaways {D} />
    <Explore {D} />
    <Methods {D} />
  </main>
{/if}
