<script>
  // The one navigation bar, the same on every screen: where you are, a Back and a Next button
  // that name where they lead, and a button for every section so any of them is one tap away.
  // On a narrow screen the section buttons move to a strip under the bar that scrolls sideways.
  import { SCREENS, PARTS, neighbours, whereOf, shortOf } from '../lib/screens.js';

  let { screen, go } = $props();
  const nb = $derived(neighbours(screen));
  const atStart = $derived(screen === 'start');

  // keep the current section's button in view inside the sideways-scrolling strip
  let stripEl = $state();
  $effect(() => {
    void screen;
    const on = stripEl?.querySelector('[aria-current="page"]');
    if (on && stripEl.scrollWidth > stripEl.clientWidth) stripEl.scrollLeft = on.offsetLeft - (stripEl.clientWidth - on.offsetWidth) / 2;
  });
</script>

{#snippet steps()}
  {#each SCREENS as s (s.id)}
    {#if s.part === 1}<span class="count">{nb.cur.part ? whereOf(nb.cur) : `${PARTS.length} parts`}</span>{/if}
    <button type="button" class="step" class:num={s.part} data-go={s.id} aria-current={s.id === screen ? 'page' : undefined} aria-label={s.part ? `Part ${s.part}: ${s.chip}` : s.where} onclick={() => go(s.id)}>
      {#if s.part}<span class="n">{s.part}</span><span class="t">{s.chip}</span>{:else}{s.chip}{/if}
    </button>
  {/each}
{/snippet}

<nav class="topbar" class:at-start={atStart} aria-label="Sections">
  <div class="wrap bar">
    {#if nb.prev}
      <button type="button" class="btn nav-btn nav-back" aria-label="Back to {shortOf(nb.prev)}" onclick={() => go(nb.prev.id)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        <span class="lbl-long">Back: {shortOf(nb.prev)}</span><span class="lbl-short">{shortOf(nb.prev)}</span>
      </button>
    {:else}
      <span></span>
    {/if}

    <div class="steps">{@render steps()}</div>
    <p class="where" aria-live="polite"><b>{whereOf(nb.cur)}</b>{#if nb.cur.part}<span>{nb.cur.chip}</span>{/if}</p>

    {#if nb.next && !atStart}
      <button type="button" class="btn primary nav-btn nav-next" aria-label="Next: {shortOf(nb.next)}" onclick={() => go(nb.next.id)}>
        <span class="lbl-long">Next: {shortOf(nb.next)}</span><span class="lbl-short">{shortOf(nb.next)}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    {:else}
      <span></span>
    {/if}
  </div>
</nav>
<div class="strip" bind:this={stripEl}><div class="strip-in">{@render steps()}</div></div>

<style>
  .topbar { position: sticky; top: env(safe-area-inset-top, 0px); z-index: 30; background: var(--page); border-bottom: 1px solid var(--rule); }
  .bar { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 10px; min-height: var(--nav-h); padding-top: 6px; padding-bottom: 6px; }
  .nav-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; white-space: nowrap; }
  .nav-btn svg { flex: none; }
  .nav-back { justify-self: start; }
  .nav-next { justify-self: end; }
  .lbl-short { display: none; }

  .steps { display: flex; align-items: center; gap: 6px; }
  .count { font-size: 14px; font-weight: 750; white-space: nowrap; min-width: 84px; text-align: right; margin-left: 6px; }
  .step { font: inherit; display: inline-flex; align-items: center; gap: 6px; border: 1.5px solid var(--axis); background: var(--panel); color: var(--ink-2); border-radius: 999px; min-height: 32px; padding: 3px 12px; font-size: 13px; font-weight: 650; cursor: pointer; white-space: nowrap; flex: none; }
  .step.num { padding: 3px 11px 3px 3px; }
  .step:hover { border-color: var(--ink); color: var(--ink); }
  .step .n { width: 22px; height: 22px; border-radius: 50%; background: var(--page); color: var(--ink); display: grid; place-items: center; font-size: 12px; font-weight: 800; }
  .step[aria-current='page'] { background: var(--ink); border-color: var(--ink); color: #fff; }
  .step[aria-current='page'] .n { background: transparent; color: #fff; }

  .where { display: none; justify-items: center; text-align: center; line-height: 1.2; }
  .where b { font-size: 15px; font-weight: 750; }
  .where span { font-size: 13px; font-weight: 600; color: var(--ink-2); }
  .strip { display: none; }

  /* mid-width windows: the four parts show their numbers only, and Back and Next their short names */
  @media (max-width: 1139px) {
    .step.num .t { display: none; }
    .step.num { padding: 3px; }
  }
  @media (max-width: 879px) {
    .lbl-long { display: none; }
    .lbl-short { display: inline; }
  }
  /* narrow screens: the bar keeps Back, the place and Next; the section buttons scroll sideways under it */
  @media (max-width: 799px) {
    .bar { min-height: 56px; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; }
    .steps { display: none; }
    .where { display: grid; text-wrap: balance; }
    .topbar.at-start { display: none; }
    .strip { display: block; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--rule); }
    .strip::-webkit-scrollbar { display: none; }
    .strip-in { display: flex; align-items: center; gap: 6px; width: max-content; padding: 8px var(--gutter); }
    .strip .step.num .t { display: inline; }
    .strip .step.num { padding: 3px 11px 3px 3px; }
    .strip .count { display: none; }
  }
  @media (max-width: 359px) {
    .nav-btn { padding-left: 10px; padding-right: 10px; gap: 4px; }
    .where b { font-size: 14px; }
  }
</style>
