<script>
  let { ch, color, size = 'md', label = '' } = $props();
</script>

{#if label}
  <span class="digit-wrap">
    <span class="digit digit-{size}" style="background:{color}">{ch}</span>
    <span class="digit-label" style="color:{color}">{label}</span>
  </span>
{:else}
  <span class="digit digit-{size}" style="background:{color}">{ch}</span>
{/if}
