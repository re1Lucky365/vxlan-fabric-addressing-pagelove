<script>
  import { C } from './colors.js';
  import Section from './Section.svelte';

  const params = [
    { n: 'SUBNET', r: '26–255', d: 'Unique per workload. Maps to the third octet — must fall on a valid network boundary for masks larger than /24.', c: C.subnet },
    { n: 'DC_ID', r: 'Per IP schema', d: 'Site identifier from the IP Addressing Schema.', c: C.muted },
    { n: 'VRF_ID', r: '0–255', d: '0 = L2-only. Existing VRF = reuse. New tenant = same as SUBNET.', c: C.vrf },
    { n: 'MASK', r: '/17 – /30', d: 'Subnet mask. Practically /23–/29. /16 excluded as it requires SUBNET 0 which is reserved.', c: C.seg },
    { n: 'SEGMENT_ID', r: '0–8', d: 'Index within a subdivided /24. Always 0 for /24 or larger. 0–8 for masks smaller than /24. 9 reserved for FW transit.', c: C.seg },
    { n: 'SEGMENT', r: '0, 32, 64…', d: 'Fourth octet start. Determined by MASK and SEGMENT_ID.', c: C.seg },
  ];

  const boundaries = [
    { m: '/23', s: '2', r: 'Even', e: '26, 28, 30…' },
    { m: '/22', s: '4', r: '÷ 4', e: '28, 32, 36…' },
    { m: '/21', s: '8', r: '÷ 8', e: '32, 40, 48…' },
    { m: '/20', s: '16', r: '÷ 16', e: '32, 48, 64…' },
  ];

  const formulas = [
    ['IP Subnet', '10.<DC_ID>.<SUBNET>.<SEGMENT>/<MASK>', 'Per segment'],
    ['Multicast Group', '239.0.<SEGMENT_ID>.<SUBNET>', 'Per L2 VNI'],
    ['L3 VNI VLAN', '<VRF_ID>', 'Per VRF (26–255)'],
    ['FW Transit VLAN', '<VRF_ID><9> (SEGMENT_ID 9 reserved)', 'Per VRF (269–2559)'],
    ['Workload VLAN', '<SUBNET><SEGMENT_ID> (concatenated)', 'Per segment (260–2558)'],
    ['L3 VNI', '<VRF_ID (4-digit)> + 0000', 'Per VRF'],
    ['Workload VNI', '<VRF_ID (4-digit)> + <WKLD_VLAN (4-digit)>', 'Per segment'],
    ['Seg FW /29', '100.<DC_ID>.<150 + ⌊VRF/32⌋>.<(VRF%32)×8>', 'Per VRF'],
    ['Perim FW /29', '100.<DC_ID>.<160 + ⌊VRF/32⌋>.<(VRF%32)×8>', 'Per VRF'],
  ];

  const vlanRanges = [
    ['L3 VNI VLANs', '1–255', 'One per VRF, equals VRF_ID'],
    ['FW Transit VLANs', '269–2559', 'One per VRF — SEGMENT_ID 9 is reserved for FW transit'],
    ['Workload VLANs', '260–2558', 'SEGMENT_ID 0–8 only'],
  ];

  const vniRanges = [
    ['L2-Only VNIs', '00000260–00002558', 'VRF_ID = 0000'],
    ['L3 VNIs', '00260000–02550000', 'Per VRF, always ends in 0000'],
    ['Workload VNIs', '00260260–02552558', 'Encoded as VRF_ID + WORKLOAD_VLAN'],
  ];
</script>

<Section title="Input parameters">
  <div style="display:grid;gap:8px">
    {#each params as p}
      <div style="display:grid;grid-template-columns:100px 90px 1fr;gap:12px;padding:8px 12px;background:{C.surfaceAlt};border-radius:6px;border-left:3px solid {p.c};align-items:center">
        <span style="font-family:monospace;font-weight:700;color:{p.c};font-size:14px">{p.n}</span>
        <span style="font-family:monospace;font-size:12px;color:{C.muted}">{p.r}</span>
        <span style="font-size:13px;color:{C.muted}">{p.d}</span>
      </div>
    {/each}
  </div>

  <div style="background:{C.segDim}22;border:1px solid {C.seg}44;border-radius:8px;padding:16px;margin-top:16px;display:flex;flex-direction:column;gap:16px">
    <div>
      <h4 style="font-size:12px;font-weight:700;color:{C.seg};letter-spacing:0.06em;text-transform:uppercase;margin-bottom:8px">Why SUBNET starts at 26</h4>
      <p style="font-size:13px;color:{C.muted};line-height:1.6">L3 VNI VLANs occupy the range <span style="color:{C.vrf};font-family:monospace;font-weight:600">1–255</span> (one per VRF_ID). Workload VLANs are calculated as SUBNET concatenated with SEGMENT_ID, so SUBNET 25 → VLAN <span style="font-family:monospace;font-weight:600;color:{C.text}">250</span>, which falls inside the L3 VNI range. SUBNET 26 → VLAN <span style="font-family:monospace;font-weight:600;color:{C.text}">260</span>, which clears it. Reserving SUBNETs 1–25 guarantees the workload VLAN and L3 VNI VLAN ranges never collide.</p>
    </div>

    <div>
      <h4 style="font-size:12px;font-weight:700;color:{C.seg};letter-spacing:0.06em;text-transform:uppercase;margin-bottom:8px">Network boundary alignment (masks larger than /24)</h4>
      <p style="font-size:13px;color:{C.muted};line-height:1.6;margin-bottom:8px">SUBNET maps directly to the third octet. When a mask is larger than /24, the prefix spans multiple /24 blocks — so the third octet must fall on the correct network boundary for the IP prefix to be valid.</p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">
        {#each boundaries as x}
          <div style="background:{C.surface};border-radius:4px;padding:6px 8px;text-align:center">
            <div style="font-size:13px;font-weight:700;color:{C.seg};font-family:monospace">{x.m}</div>
            <div style="font-size:10px;color:{C.dim}">{x.s}× /24s</div>
            <div style="font-size:11px;color:{C.muted};font-weight:600">Boundary {x.r}</div>
            <div style="font-size:10px;color:{C.dim};font-family:monospace;margin-top:2px">{x.e}</div>
          </div>
        {/each}
      </div>
    </div>
  </div>
</Section>

<Section title="All formulas">
  <div class="scroll-x">
    <table class="ref-table">
      <thead>
        <tr>
          <th>Resource</th>
          <th>Formula</th>
          <th>Scope</th>
        </tr>
      </thead>
      <tbody>
        {#each formulas as [r, f, s]}
          <tr>
            <td style="color:{C.text};font-weight:600">{r}</td>
            <td style="color:{C.accent};font-family:monospace;font-size:12px">{f}</td>
            <td style="color:{C.muted}">{s}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</Section>

<Section title="VLAN ranges">
  <div class="scroll-x">
    <table class="ref-table">
      <thead>
        <tr>
          <th>Type</th>
          <th>Range</th>
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>
        {#each vlanRanges as [ty, rn, no]}
          <tr>
            <td style="color:{C.text};font-weight:600">{ty}</td>
            <td style="color:{C.accent};font-family:monospace">{rn}</td>
            <td style="color:{C.muted}">{no}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</Section>

<Section title="VNI ranges">
  <div class="scroll-x">
    <table class="ref-table">
      <thead>
        <tr>
          <th>Type</th>
          <th>Range</th>
          <th>Notes</th>
        </tr>
      </thead>
      <tbody>
        {#each vniRanges as [ty, rn, no]}
          <tr>
            <td style="color:{C.text};font-weight:600">{ty}</td>
            <td style="color:{C.accent};font-family:monospace">{rn}</td>
            <td style="color:{C.muted}">{no}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</Section>
