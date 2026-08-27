<script>
  import { C } from './colors.js';
  import Section from './Section.svelte';

  const scenarios = [
    {
      t: 'New tenant, single /24', i: 'SUBNET = 50, new VRF, /24',
      r: [
        ['VRF_ID', '50 (= SUBNET)'], ['IP', '10.<DC_ID>.50.0/24'], ['Workload VLAN', '500'],
        ['L3 VNI VLAN', '50'], ['FW Transit VLAN', '509'], ['Workload VNI', '00500500'],
        ['L3 VNI', '00500000'], ['Multicast', '239.0.0.50'],
      ],
    },
    {
      t: 'Second workload added to same tenant', i: 'SUBNET = 87, existing VRF 50, /24',
      r: [
        ['VRF_ID', '50 (inherited)'], ['IP', '10.<DC_ID>.87.0/24'], ['Workload VLAN', '870'],
        ['L3 VNI VLAN', '50 (unchanged)'], ['FW Transit VLAN', '509 (unchanged)'],
        ['Workload VNI', '00500870'], ['Multicast', '239.0.0.87'],
      ],
    },
    {
      t: 'Tenant needs 3× /27 segments', i: 'SUBNET = 140, new VRF, /27',
      r: [
        ['VRF_ID', '140 (= SUBNET)'], ['IPs', '.140.0/27, .140.32/27, .140.64/27'],
        ['Workload VLANs', '1400, 1401, 1402'], ['FW Transit VLAN', '1409'],
        ['VNIs', '01401400, 01401401, 01401402'], ['Multicast', '239.0.0–2.140'],
      ],
    },
    {
      t: 'L2-only stretch, no routing', i: 'SUBNET = 30, L2-only, /24',
      r: [
        ['VRF_ID', '0'], ['IP', '10.<DC_ID>.30.0/24'], ['Workload VLAN', '300'],
        ['L3 VNI / FW Transit', 'N/A'], ['Workload VNI', '00000300'], ['Multicast', '239.0.0.30'],
      ],
    },
  ];
</script>

<Section title="Common scenarios">
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
    {#each scenarios as sc}
      <div style="background:{C.surfaceAlt};border:1px solid {C.border};border-radius:8px;padding:16px">
        <h4 style="font-size:13px;font-weight:700;color:{C.accent};margin-bottom:4px">{sc.t}</h4>
        <p style="font-size:11px;color:{C.dim};font-family:monospace;margin-bottom:10px">{sc.i}</p>
        {#each sc.r as [k, v]}
          <div style="display:flex;justify-content:space-between;padding:3px 0;font-size:12px">
            <span style="color:{C.muted}">{k}</span>
            <span style="color:{C.text};font-family:monospace;font-weight:600">{v}</span>
          </div>
        {/each}
      </div>
    {/each}
  </div>
</Section>
