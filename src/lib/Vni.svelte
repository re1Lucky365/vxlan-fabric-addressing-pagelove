<script>
  import { pad } from '../calc.js';
  import { C } from './colors.js';
  import Digit from './Digit.svelte';

  let { vrfId, vlan = 0, isL3 = false } = $props();

  let vs = $derived(pad(vrfId, 4));
  let ws = $derived(isL3 ? '0000' : pad(vlan, 4));
</script>

<span class="vni">
  <span class="vni-group">
    {#each vs.split('') as c, i}
      <Digit ch={c} color={C.vrf} label={i === 0 ? 'VRF' : i === 3 ? 'ID' : ''} />
    {/each}
  </span>
  <span class="vni-group">
    {#each ws.split('') as c, i}
      <Digit
        ch={c}
        color={isL3 ? C.dim : C.subnet}
        label={isL3 && i === 0 ? 'always' : isL3 && i === 3 ? '0000' : i === 0 ? 'WKLD' : i === 3 ? 'VLAN' : ''}
      />
    {/each}
  </span>
</span>
