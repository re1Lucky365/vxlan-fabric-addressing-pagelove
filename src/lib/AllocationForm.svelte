<script>
  import { computeSchema } from '../calc.js';
  import { C } from './colors.js';
  import { nextFree, overlapping, vrfsInUse } from './planning.js';
  import { newId } from './api.js';
  import Slider from './Slider.svelte';
  import Row from './Row.svelte';
  import Vni from './Vni.svelte';

  let { allocations = [], dcId = '1', onAdd } = $props();

  let mask = $state(24);
  let subnet = $state(nextFree(allocations, 24) ?? 26);
  let mode = $state('new');
  let vrfId = $state(50);
  let name = $state('');
  let notes = $state('');
  let busy = $state(false);
  let error = $state('');

  const modes = [
    { id: 'new', label: 'New VRF' },
    { id: 'existing', label: 'Existing VRF' },
    { id: 'l2', label: 'L2 Only' },
  ];

  let vrfs = $derived(vrfsInUse(allocations));
  let schema = $derived(computeSchema({ subnet, mask, vrfId, isNewVrf: mode === 'new', isL2Only: mode === 'l2' }, dcId));
  let conflict = $derived(overlapping(allocations, schema.aligned, mask));
  let suggestion = $derived(nextFree(allocations, mask));
  let problem = $derived(
    !schema.isAligned ? `SUBNET ${subnet} is not on a /${mask} boundary — it would be stored as ${schema.aligned}.`
    : conflict ? `Overlaps "${conflict.name}" (SUBNET ${conflict.subnet} /${conflict.mask}).`
    : mode === 'existing' && !vrfs.includes(vrfId) ? `VRF ${vrfId} isn't used in this network yet — pick one from the list or use "New VRF".`
    : !name.trim() ? 'Give the allocation a name.'
    : '',
  );

  function useSuggestion() { if (suggestion != null) subnet = suggestion; }

  async function submit(ev) {
    ev.preventDefault();
    if (problem || busy) return;
    busy = true; error = '';
    try {
      await onAdd({
        id: newId(), subnet, mask, mode,
        vrfId: mode === 'existing' ? vrfId : null,
        name: name.trim(), notes: notes.trim(),
        created: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      });
      name = ''; notes = '';
      const n = nextFree([...allocations, { subnet, mask }], mask, subnet + 1);
      if (n != null) subnet = n;
    } catch (e) {
      error = e.message;
    } finally {
      busy = false;
    }
  }
</script>

<form class="alloc-form" onsubmit={submit}>
  <div class="controls">
    <div class="mode-row">
      {#each modes as m}
        <button type="button" class="mode-btn {mode === m.id ? 'active' : ''}" onclick={() => (mode = m.id)}>{m.label}</button>
      {/each}
      {#if suggestion != null && suggestion !== subnet}
        <button type="button" class="link-btn" onclick={useSuggestion}>next free: {suggestion}</button>
      {/if}
    </div>

    <Slider label="SUBNET" bind:value={subnet} min={26} max={255} color={C.subnet} />
    <Slider label="Mask" bind:value={mask} min={17} max={30} color={C.seg} suffix={` (/${mask})`} />
    {#if mode === 'existing'}
      {#if vrfs.length}
        <label class="field">
          <span>Existing VRF_ID</span>
          <select bind:value={vrfId}>
            {#each vrfs as v}<option value={v}>{v}</option>{/each}
          </select>
        </label>
      {:else}
        <p class="hint warn">No VRFs exist in this network yet — create a "New VRF" allocation first.</p>
      {/if}
    {/if}

    <label class="field"><span>Name</span><input bind:value={name} maxlength="80" placeholder="e.g. Playout A workloads" required></label>
    <label class="field"><span>Notes</span><input bind:value={notes} maxlength="200" placeholder="optional"></label>

    {#if problem}<p class="hint warn">⚠ {problem}</p>{/if}
    {#if error}<p class="hint error">✖ {error}</p>{/if}
    <button class="btn" type="submit" disabled={!!problem || busy}>{busy ? 'Saving…' : 'Add allocation'}</button>
  </div>

  <div class="preview">
    <h3 style="color:{C.vrf}">{mode === 'l2' ? 'L2-only — no VRF' : `VRF scope (VRF_ID ${schema.effVrf})`}</h3>
    {#if schema.vrfScope}
      <Row label="L3 VNI VLAN" value={schema.vrfScope.l3VniVlan} color={C.vrf} mono />
      <Row label="FW Transit VLAN" value={schema.vrfScope.fwTransitVlan} color={C.fw} mono />
      <div class="row"><span class="row-label">L3 VNI</span><Vni vrfId={schema.effVrf} vlan={0} isL3 /></div>
      <Row label="Seg FW /29" value={schema.vrfScope.segFwSubnet} color={C.fw} mono />
      <Row label="Perim FW /29" value={schema.vrfScope.perimFwSubnet} color={C.fw} mono />
    {/if}
    <h3 style="color:{C.subnet};margin-top:14px">Segments (SUBNET {schema.aligned})</h3>
    {#each schema.segments as seg}
      <Row label={`Seg ${seg.id} · VLAN ${seg.vlan}`} value={seg.ip} color={C.subnet} mono />
      <div class="row"><span class="row-label sub">VNI</span><Vni vrfId={schema.effVrf} vlan={seg.vlan} /></div>
    {/each}
  </div>
</form>
