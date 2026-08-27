<script>
  let { label, value = $bindable(), min, max, color, suffix = '' } = $props();
</script>

<div class="slider-group">
  <div class="slider-header">
    <span class="slider-label">{label}</span>
    <span class="slider-value" style="color:{color}">{value}{suffix}</span>
  </div>
  <input type="range" {min} {max} bind:value style="accent-color:{color}" />
</div>
