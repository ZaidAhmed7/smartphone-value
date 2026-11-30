<script>
  // Positioned inside a relative container; flips left when it would run off the right edge.
  let { x = 0, y = 0, show = false, width = 0, children } = $props();
  let tw = $state(0);
  let th = $state(0);
  const left = $derived(x + 18 + tw > width ? Math.max(0, x - tw - 18) : x + 18);
  const top = $derived(Math.max(0, y - th - 10));
</script>

{#if show}
  <div class="tip" role="status" bind:offsetWidth={tw} bind:offsetHeight={th} style="left:{left}px; top:{top}px">
    {@render children()}
  </div>
{/if}
