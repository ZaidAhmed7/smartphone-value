<script>
  import Scrolly from './Scrolly.svelte';
  let { steps, step = $bindable(0) } = $props();
</script>

<div class="steps">
  <Scrolly bind:value={step}>
    {#each steps as s, i}
      <div class="step" class:active={i === step}><div class="step-card">{@html s}</div></div>
    {/each}
  </Scrolly>
</div>
