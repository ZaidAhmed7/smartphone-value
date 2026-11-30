<script>
  // The interactive phone. Every tappable part is a real button that shows its name, a value
  // and a "Tap" marker, laid out in ordinary flow so no label can sit on top of another.
  // The part that is open in the panel turns black and its marker changes to a tick and "Shown".
  // `tags` hang above the phone (one price tag, or one per brand); `parts` fill the body.
  // With no parts, the body shows whatever the parent passes in as the phone's screen.
  // `sub` is a second, quieter line of the caption: which phones the numbers come from.
  import PartIcon from './PartIcon.svelte';

  let { caption = '', sub = '', tags = [], parts = [], selected = null, onpick = null, children = null } = $props();
  const many = $derived(tags.length > 1);
</script>

<figure class="phone-fig">
  <figcaption class="cap">{caption}{#if sub}<span class="cap-sub">{sub}</span>{/if}</figcaption>

  <div class="tags" class:many>
    {#each tags as t (t.id)}
      {@const on = selected === t.id}
      <button type="button" class="tag" class:on aria-pressed={on} onclick={() => onpick?.(t.id)}>
        {#if many}
          <span class="stripe" style="background:{t.swatch}" aria-hidden="true"></span>
          <span class="tag-name">{t.label}</span>
          {#if t.missing}<span class="tag-miss">{t.value}</span>{:else}<span class="tag-val">{t.value}</span>{/if}
          <span class="pill">
            {#if on}
              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
              <span class="sr-only">Shown in the chart</span>
            {:else}
              Tap
            {/if}
          </span>
        {:else}
          <span class="icon price"><PartIcon name="price" /></span>
          <span class="text">
            <span class="name">{t.label}</span>
            <span class="val">{t.value}</span>
            {#if t.note}<span class="note">{t.note}</span>{/if}
          </span>
          <span class="pill">{#if on}<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>Shown{:else}Tap{/if}</span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="body">
    <div class="island" aria-hidden="true"></div>
    {#if parts.length}
      {#each parts as p (p.id)}
        {@const on = selected === p.id}
        <button type="button" class="part" class:on aria-pressed={on} onclick={() => onpick?.(p.id)}>
          <span class="icon"><PartIcon name={p.id} /></span>
          <span class="text">
            <span class="name">{p.label}</span>
            <span class="val">{p.value}</span>
            {#if p.note}<span class="note">{p.note}</span>{/if}
          </span>
          <span class="pill">{#if on}<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>Shown{:else}Tap{/if}</span>
        </button>
      {/each}
    {:else}
      <div class="screen">{@render children?.()}</div>
    {/if}
  </div>
</figure>

<style>
  .phone-fig { margin: 0; width: 100%; max-width: 340px; display: grid; gap: 10px; }
  .cap { font-size: 14px; font-weight: 650; color: var(--ink-2); text-align: center; line-height: 1.3; }
  .cap-sub { display: block; margin-top: 3px; font-size: 12.5px; font-weight: 500; line-height: 1.35; text-wrap: balance; }

  /* price tags: tied to the phone with a short string */
  .tags { display: grid; gap: 6px; padding: 0 16px 14px; }
  .tags.many { grid-template-columns: repeat(4, minmax(0, 1fr)); padding: 0 6px 14px; }
  .tag { position: relative; font: inherit; color: var(--ink); cursor: pointer; background: var(--price-soft); border: 2px solid var(--price); border-radius: 12px; min-width: 0; }
  .tag::after { content: ''; position: absolute; left: 50%; top: calc(100% + 2px); height: 14px; border-left: 2px solid var(--ink-2); }
  .tag:hover { background: #fbdccf; }
  .tag.on { background: var(--ink); border-color: var(--ink); color: #fff; }
  .tags.many .tag { display: grid; justify-items: center; gap: 3px; padding: 0 3px 7px; text-align: center; }
  .stripe { display: block; justify-self: stretch; height: 7px; margin: 0 -3px 4px; border-radius: 10px 10px 0 0; }
  .tag-name { font-size: 12.5px; font-weight: 650; line-height: 1.15; font-stretch: 88%; }
  .tag-val { font-size: 17px; font-weight: 800; font-stretch: 85%; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .tag-miss { font-size: 11.5px; font-weight: 650; line-height: 1.15; }
  .tags.many .pill { margin-top: 2px; min-height: 20px; }
  .tags:not(.many) .tag { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; text-align: left; padding: 8px 10px; min-height: 62px; }

  /* the phone body */
  .body { border: 3px solid var(--ink); border-radius: 32px; background: var(--panel); padding: 12px 12px 18px; display: grid; gap: 8px; align-content: start; min-height: 448px; }
  .body:has(> .screen) { grid-template-rows: auto 1fr; align-content: stretch; }
  .island { justify-self: center; width: 70px; height: 9px; border-radius: 99px; background: var(--ink); margin: 2px 0 6px; }
  /* from the top, not centered: when the text under the year gets a line shorter or longer, the
     year and its arrows stay exactly where they are */
  .screen { display: grid; align-content: start; }
  .part { font: inherit; color: var(--ink); cursor: pointer; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 10px; align-items: center; text-align: left; background: var(--panel); border: 2px solid var(--axis); border-radius: 14px; padding: 8px 10px; min-height: 66px; }
  .part:hover { border-color: var(--ink); background: var(--page); }
  .part.on { background: var(--ink); border-color: var(--ink); color: #fff; }

  .icon { width: 36px; height: 36px; border-radius: 10px; background: var(--feature-soft); color: #1c5cab; display: grid; place-items: center; flex: none; }
  .icon.price { background: #fff; color: #b8451c; }
  .on .icon { background: #fff; color: var(--ink); }
  .text { display: grid; gap: 1px; min-width: 0; }
  .name { font-size: 15px; font-weight: 700; line-height: 1.2; }
  .val { font-size: 14px; line-height: 1.25; font-variant-numeric: tabular-nums; }
  .note { font-size: 13px; line-height: 1.25; color: var(--muted); }
  .on .note { color: #d5d9df; }
  .on .pill { background: #fff; color: var(--ink); }
</style>
