<script>
  // A short instruction placed beside the thing it is about. `start` marks the first action on
  // a screen. A hint is plain text with a pointer icon: it never looks like a button, so the
  // black "Tap" markers stay the only sign of what can be pressed.
  let { start = false, children } = $props();
</script>

<p class="hint" class:start>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3l13 7-5.5 1.8L10.5 18z" /></svg>
  <span>{#if start}<b>Start here:</b>{' '}{/if}{@render children()}</span>
</p>
