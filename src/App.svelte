<script>
  // The site is a short series of screens: a start, four parts, the answer, an explore view
  // and the notes on the data. One screen shows at a time, under one bar that is the same
  // everywhere, so a reader always knows where they are and what the next step is.
  // The screen is kept in the address (#part-2, #answer, …), so the browser's own Back button
  // and a reload both work.
  import { onMount, tick } from 'svelte';
  import { fade } from 'svelte/transition';
  import { loadData } from './lib/data.js';
  import { isScreen, screenById } from './lib/screens.js';
  import { dur } from './lib/motion.js';
  import TopBar from './components/TopBar.svelte';
  import ScreenFoot from './components/ScreenFoot.svelte';
  import Hero from './components/Hero.svelte';
  import PhoneStory from './components/PhoneStory.svelte';
  import Matchmaker from './components/Matchmaker.svelte';
  import Takeaways from './components/Takeaways.svelte';
  import Explore from './components/Explore.svelte';
  import Methods from './components/Methods.svelte';

  let D = $state(null);
  let error = $state(null);

  const fromHash = () => {
    try {
      const h = decodeURIComponent(window.location.hash.slice(1));
      return isScreen(h) ? h : null;
    } catch {
      return null;
    }
  };
  let screen = $state(fromHash() ?? 'start');
  const part = $derived(screenById[screen].part ?? 0);

  // kept across the four parts, so the brand and model a reader follows stay put
  let brand = $state('Apple');
  let mi = $state(0);

  async function arrive() {
    await tick();
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('[data-screen] [data-focus]')?.focus({ preventScroll: true });
  }
  function go(id) {
    if (!isScreen(id)) return;
    if (id !== screen) {
      screen = id;
      try {
        if (window.location.hash.slice(1) !== id) window.location.hash = id;
      } catch {
        // an address that cannot be changed is fine: the screen still changes
      }
    }
    arrive();
  }

  onMount(() => {
    loadData()
      .then((d) => {
        D = d;
        mi = d.years.length - 1;
      })
      .catch((e) => (error = e.message));
    const onHash = () => {
      const h = fromHash() ?? 'start';
      if (h !== screen) {
        screen = h;
        arrive();
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  });
</script>

{#if error}
  <p class="wrap" style="padding: 80px 0">The data could not be loaded: {error}</p>
{:else if !D}
  <p class="wrap" style="padding: 80px 0; color: var(--muted)">Loading the data…</p>
{:else}
  <TopBar {screen} {go} />
  <main>
    {#key screen}
      <div class="screen" data-screen={screen} in:fade={{ duration: dur(240) }}>
        {#if screen === 'start'}
          <Hero {D} {go} />
        {:else if part}
          <PhoneStory {D} part={part - 1} bind:brand bind:mi />
        {:else if screen === 'answer'}
          <Matchmaker {D} />
          <Takeaways {D} />
        {:else if screen === 'explore'}
          <Explore {D} />
        {:else}
          <Methods {D} />
        {/if}
        {#if screen !== 'start'}<ScreenFoot {screen} {go} />{/if}
      </div>
    {/key}
  </main>
{/if}
