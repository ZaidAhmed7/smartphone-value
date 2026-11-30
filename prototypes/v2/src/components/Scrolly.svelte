<script>
  // Minimal scroller: reports the index of the step crossing the middle of the viewport.
  let { value = $bindable(0), children } = $props();
  let box;
  $effect(() => {
    const steps = Array.from(box.children);
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) value = steps.indexOf(e.target);
      },
      { rootMargin: '-48% 0px -48% 0px' }
    );
    steps.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  });
</script>

<div bind:this={box}>{@render children()}</div>
