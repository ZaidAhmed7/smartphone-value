<script>
  // The same two buttons at the foot of every screen. Each one says where it leads.
  import { neighbours, whereOf, backOf } from '../lib/screens.js';

  let { screen, go } = $props();
  const nb = $derived(neighbours(screen));
</script>

<nav class="wrap" aria-label="Previous and next section">
  <div class="screen-foot">
    {#if nb.prev}
      <button type="button" class="btn foot-back" onclick={() => go(nb.prev.id)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        <span>Back to {backOf(nb.prev)}</span>
      </button>
    {/if}
    {#if nb.next}
      <button type="button" class="btn primary foot-next" onclick={() => go(nb.next.id)}>
        <span class="fn-text"><span class="fn-where">Next: {whereOf(nb.next)}</span><span class="fn-title">{nb.next.title}</span></span>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    {:else}
      <button type="button" class="btn primary foot-next" onclick={() => go('start')}>
        <span class="fn-text"><span class="fn-where">That is everything</span><span class="fn-title">Back to the start</span></span>
      </button>
    {/if}
  </div>
</nav>

<style>
  .screen-foot { display: flex; flex-wrap: wrap; gap: 12px; align-items: stretch; justify-content: space-between; margin-top: clamp(28px, 5vh, 48px); border-top: 1px solid var(--rule); padding-top: 20px; margin-bottom: clamp(40px, 8vh, 80px); }
  .btn { display: inline-flex; align-items: center; gap: 8px; text-align: left; line-height: 1.3; }
  .btn svg { flex: none; }
  .foot-back { min-height: 48px; align-self: center; }
  .foot-next { margin-left: auto; padding: 12px 18px; border-radius: 12px; gap: 14px; }
  .fn-text { display: grid; gap: 2px; }
  .fn-where { font-size: 13px; font-weight: 650; color: #d5d9df; }
  .fn-title { font-size: clamp(17px, 1.8vw, 20px); font-weight: 780; font-stretch: 104%; }
</style>
