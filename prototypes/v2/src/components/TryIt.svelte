<script>
  let { children } = $props();
</script>

<p class="tryit">
  <span class="tryit-tag"
    ><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l13 7-5.5 1.8L10.5 18z" /></svg>Try it</span
  >
  <span>{@render children()}</span>
</p>
