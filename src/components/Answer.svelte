<script>
  // The takeaway under a chart. It always sits in its own box below the visualization.
  let { label = 'What the data says', children } = $props();
</script>

<aside class="answer">
  <p class="answer-tag">{label}</p>
  <div class="answer-body">{@render children()}</div>
</aside>
