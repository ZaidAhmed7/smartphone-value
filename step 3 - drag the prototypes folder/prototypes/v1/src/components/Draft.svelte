<script>
  let { title, note, sketch = 'Draft, see the process book' } = $props();
</script>

<section class="card draft">
  <h2>{title}</h2>
  <p class="note">{note}</p>
  <div class="frame">{sketch}</div>
</section>
