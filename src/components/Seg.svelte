<script>
  // Segmented control: one value from a short list of options.
  let { options, value = $bindable(), label, swatch = null } = $props();
</script>

<div class="seg" role="group" aria-label={label}>
  {#each options as o}
    <button type="button" aria-pressed={value === o.value} onclick={() => (value = o.value)}>
      {#if swatch}<span class="sw" style="background:{swatch(o.value)}"></span>{/if}{o.label}
    </button>
  {/each}
</div>
