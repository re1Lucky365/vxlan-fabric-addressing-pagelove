<script>
  import { computeSchema } from '../calc.js';
  import { C } from './colors.js';

  let { allocations = [], dcId = '1', onDelete } = $props();

  let rows = $derived(
    [...allocations]
      .sort((a, b) => a.subnet - b.subnet)
      .map((a) => ({ a, s: computeSchema({ subnet: a.subnet, mask: a.mask, vrfId: a.vrfId ?? a.subnet, isNewVrf: a.mode === 'new', isL2Only: a.mode === 'l2' }, dcId) })),
  );

  const modeLabel = { new: 'New VRF', existing: 'Existing VRF', l2: 'L2 only' };
  let deleting = $state(null);

  async function del(a) {
    if (!confirm(`Delete allocation "${a.name}" (SUBNET ${a.subnet})?`)) return;
    deleting = a.id;
    try { await onDelete(a.id); } finally { deleting = null; }
  }
</script>

{#if rows.length === 0}
  <p class="hint">No allocations yet. Use <strong>Add allocation</strong> to reserve the first SUBNET.</p>
{:else}
  <div class="scroll-x">
    <table class="ref-table alloc-table">
      <thead>
        <tr>
          <th>SUBNET</th><th>Mask</th><th>Mode</th><th>VRF</th><th>Name</th>
          <th>Prefix{rows.some((r) => r.s.segments.length > 1) ? 'es' : ''}</th><th>Workload VLAN</th><th>L3 VNI</th><th>FW transit</th><th></th>
        </tr>
      </thead>
      <tbody>
        {#each rows as { a, s } (a.id)}
          <tr>
            <td class="mono" style="color:{C.subnet};font-weight:700">{a.subnet}</td>
            <td class="mono" style="color:{C.seg}">/{a.mask}</td>
            <td style="color:{C.muted}">{modeLabel[a.mode] ?? a.mode}</td>
            <td class="mono" style="color:{C.vrf}">{a.mode === 'l2' ? '—' : s.effVrf}</td>
            <td>
              <div style="font-weight:600">{a.name}</div>
              {#if a.notes}<div class="dim">{a.notes}</div>{/if}
            </td>
            <td class="mono">{#each s.segments as seg}<div>{seg.ip}</div>{/each}</td>
            <td class="mono">{s.segments.map((x) => x.vlan).join(', ')}</td>
            <td class="mono" style="color:{C.vrf}">{s.vrfScope ? s.vrfScope.l3Vni : '—'}</td>
            <td class="mono" style="color:{C.fw}">{s.vrfScope ? s.vrfScope.fwTransitVlan : '—'}</td>
            <td><button class="icon-btn" title="Delete" disabled={deleting === a.id} onclick={() => del(a)}>&#x1F5D1;</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
