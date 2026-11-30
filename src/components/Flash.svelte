<script>
  // Wraps a sentence or number that is the result of an action. Whenever `on` changes, the
  // text is redrawn with a brief highlight, so the reader sees what their tap changed.
  // Nothing is highlighted on first render, and not at all with reduced motion.
  let { on, tag = 'p', class: cls = '', children } = $props();
  let first = true;
  let live = $state(false);
  $effect(() => {
    void on;
    if (first) first = false;
    else live = true;
  });
</script>

{#key on}
  <svelte:element this={tag} class={[cls, live && 'flash']}>{@render children()}</svelte:element>
{/key}
