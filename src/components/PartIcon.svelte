<script>
  // Small line icons for the parts of the phone. Decorative: the name is always written next to them.
  let { name, size = 22 } = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  {#if name === 'price'}
    <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.3 7.3a1 1 0 0 1-1.4 0z" />
    <circle cx="8" cy="8" r="1.4" />
  {:else if name === 'camera_mp'}
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="3.8" />
  {:else if name === 'battery_mah'}
    <rect x="2.5" y="7" width="17" height="10" rx="2.2" />
    <path d="M22 10.5v3M6.2 10.5v3M9.8 10.5v3M13.4 10.5v3" />
  {:else if name === 'storage_gb'}
    <ellipse cx="12" cy="6" rx="7.5" ry="3" />
    <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" />
    <path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
  {:else if name === 'ram_gb'}
    <rect x="6.5" y="6.5" width="11" height="11" rx="1.8" />
    <path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3" />
  {:else if name === 'screen_in'}
    <rect x="6" y="2.5" width="12" height="19" rx="2.4" />
    <path d="M9.3 16.8l5.4-9.6M14.7 7.2l-2.6.5M14.7 7.2l.5 2.6M9.3 16.8l2.6-.5M9.3 16.8l-.5-2.6" />
  {:else}
    <rect x="6" y="2.5" width="12" height="19" rx="2.4" />
    <path d="M10.5 18.5h3" />
  {/if}
</svg>
