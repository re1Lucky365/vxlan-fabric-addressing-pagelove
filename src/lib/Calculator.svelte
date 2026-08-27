<script>
  import { computeSchema } from '../calc.js';
  import { C } from './colors.js';
  import Slider from './Slider.svelte';
  import Row from './Row.svelte';
  import Vni from './Vni.svelte';

  let subnet = $state(50);
  let mask = $state(24);
  let vrfId = $state(50);
  let mode = $state('new'); // 'new' | 'existing' | 'l2'

  let isL2Only = $derived(mode === 'l2');
  let schema = $derived(
    computeSchema({
      subnet,
      mask,
      vrfId,
      isNewVrf: mode === 'new',
      isL2Only: mode === 'l2',
    }),
  );

  const modes = [
    { id: 'new', label: 'New VRF' },
    { id: 'existing', label: 'Existing VRF' },
    { id: 'l2', label: 'L2 Only' },
  ];
</script>

<p style="font-size:14px;color:{C.muted};margin-bottom:20px;line-height:1.6">
  Set the inputs and see every derived allocation in real time. The VNI digits
  are colour-coded to show the encoding structure.
</p>

<!-- Controls -->
<div style="background:{C.surfaceAlt};border-radius:10px;padding:24px;border:1px solid {C.border};margin-bottom:20px">
  <div style="display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap">
    {#each modes as m}
      <button class="mode-btn {mode === m.id ? 'active' : ''}" onclick={() => (mode = m.id)}>{m.label}</button>
    {/each}
  </div>

  <Slider label="SUBNET" bind:value={subnet} min={26} max={255} color={C.subnet} />
  <Slider label="Mask" bind:value={mask} min={17} max={30} color={C.seg} suffix={` (/${mask})`} />
  {#if mode === 'existing'}
    <Slider label="Existing VRF_ID" bind:value={vrfId} min={26} max={255} color={C.vrf} />
  {/if}

  {#if mask < 24}
    <div style="background:{schema.isAligned ? C.surfaceAlt : C.segDim + '44'};border:1px solid {schema.isAligned ? C.border : C.seg};border-radius:6px;padding:10px 14px;margin-top:4px;display:flex;align-items:center;gap:10px">
      <span style="font-size:14px">{schema.isAligned ? '✓' : '⚠'}</span>
      <span style="font-size:12px;color:{schema.isAligned ? C.muted : C.seg};line-height:1.5">
        {#if !schema.isAligned}
          /{mask} spans {schema.boundaryBlocks}× /24s — SUBNET is the third octet,
          so it must fall on a /{mask} network boundary (divisible by
          {schema.boundaryBlocks}). Snapped from {subnet} to <strong>{schema.aligned}</strong>.
        {:else}
          /{mask} spans {schema.boundaryBlocks}× /24s — SUBNET {schema.aligned} falls
          on a valid /{mask} network boundary (divisible by {schema.boundaryBlocks}).
        {/if}
      </span>
    </div>
  {/if}
</div>

<!-- Results -->
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
  <!-- VRF / L2 scope -->
  <div style="background:{C.surface};border:1px solid {C.border};border-radius:8px;padding:16px;{isL2Only ? 'grid-column:1 / -1' : ''}">
    <h3 style="font-size:12px;font-weight:700;color:{C.vrf};letter-spacing:0.08em;text-transform:uppercase;margin-bottom:12px">
      {isL2Only ? 'L2-Only — No VRF' : `VRF Scope (VRF_ID = ${schema.effVrf})`}
    </h3>
    {#if !isL2Only && schema.vrfScope}
      <Row label="L3 VNI VLAN" value={schema.vrfScope.l3VniVlan} color={C.vrf} mono />
      <Row label="FW Transit VLAN" value={schema.vrfScope.fwTransitVlan} color={C.fw} mono />
      <div class="row">
        <span class="row-label">L3 VNI</span>
        <Vni vrfId={schema.effVrf} vlan={0} isL3 />
      </div>
      <Row label="Seg FW Subnet" value={schema.vrfScope.segFwSubnet} color={C.fw} mono />
      <Row label="Perim FW Subnet" value={schema.vrfScope.perimFwSubnet} color={C.fw} mono />
    {:else}
      <p style="font-size:13px;color:{C.muted}">
        No L3 VNI, no FW transit, no VRF. VNIs prefixed with 0000.
      </p>
    {/if}
  </div>

  <!-- Segment scope -->
  <div style="background:{C.surface};border:1px solid {C.border};border-radius:8px;padding:16px">
    <h3 style="font-size:12px;font-weight:700;color:{C.subnet};letter-spacing:0.08em;text-transform:uppercase;margin-bottom:12px">
      {isL2Only ? `L2-Only Segments (SUBNET = ${subnet})` : `Workload Segments (SUBNET = ${subnet})`}
    </h3>
    {#each schema.segments as seg, idx}
      <div style="margin-bottom:{idx < schema.segments.length - 1 ? '12px' : '0'};padding-bottom:8px;border-bottom:{idx < schema.segments.length - 1 ? `1px solid ${C.border}` : 'none'}">
        {#if !isL2Only}
          <div style="display:flex;justify-content:space-between;margin-bottom:2px">
            <span style="font-size:11px;color:{C.seg};font-weight:600">Segment {seg.id}</span>
            <span style="font-size:12px;color:{C.muted};font-family:monospace">VLAN {seg.vlan}</span>
          </div>
          <Row label="IP" value={seg.ip} color={C.subnet} mono sub />
        {:else}
          <Row label={`Seg ${seg.id} — VLAN ${seg.vlan}`} value={seg.ip} color={C.subnet} mono />
        {/if}
        <Row label="Multicast" value={seg.mcast} color={C.l2} mono sub />
        <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">
          <span style="font-size:13px;color:{C.dim}">VNI</span>
          <Vni vrfId={schema.effVrf} vlan={seg.vlan} />
        </div>
      </div>
    {/each}
  </div>
</div>
