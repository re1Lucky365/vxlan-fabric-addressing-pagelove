<script>
  let { title = '', children } = $props();
</script>

<div class="section">
  {#if title}<h2 class="section-title">{title}</h2>{/if}
  {@render children?.()}
</div>
