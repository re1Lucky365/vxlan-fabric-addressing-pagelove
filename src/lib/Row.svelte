<script>
  let { label, value, color = '', mono = false, sub = false } = $props();
</script>

<div class="row">
  <span class="row-label {sub ? 'sub' : ''}">{label}</span>
  <span class="row-value {mono ? 'mono' : ''}" style={color ? `color:${color}` : ''}>{value}</span>
</div>
