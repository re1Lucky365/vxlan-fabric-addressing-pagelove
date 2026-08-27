<script>
  import { C } from './colors.js';
  import Section from './Section.svelte';
  import Digit from './Digit.svelte';
  import Vni from './Vni.svelte';
</script>

<!-- Concept block -->
<div style="background:linear-gradient(135deg,{C.surfaceAlt} 0%,{C.surface} 100%);border:1px solid {C.borderHi};border-radius:12px;padding:28px;margin-bottom:32px">
  <p style="font-size:17px;line-height:1.7">Every allocation in the fabric — IP subnet, VLAN, VNI, multicast group — is derived from <strong style="color:{C.subnet}">one number</strong>: the <strong style="color:{C.subnet}">SUBNET</strong> identifier.</p>
  <p style="font-size:15px;color:{C.muted};line-height:1.7;margin-top:12px">Pick a SUBNET (26–255). Choose a mask. Everything else is deterministic — no spreadsheets, no coordination, no guesswork.</p>
</div>

<!-- How it works -->
<Section title="How it works">
  <p style="font-size:14px;color:{C.muted};line-height:1.7;margin-bottom:20px">Each data centre gets a <code style="color:{C.accent};background:{C.surfaceAlt};padding:1px 6px;border-radius:3px">10.{'<DC_ID>'}.0.0/16</code> prefix. You choose two things: a <strong style="color:{C.subnet}">SUBNET</strong> (26–255, maps to the third octet) and a <strong style="color:{C.seg}">MASK</strong>. Everything else — VLANs, VNIs, multicast groups, firewall subnets — derives automatically.</p>

  <!-- Flow diagram -->
  <div style="padding:12px 0 20px 0">
    <div style="display:flex;justify-content:center;gap:24px;margin-bottom:4px">
      <div style="background:{C.subnetDim};border:2px solid {C.subnet};border-radius:8px;padding:8px 16px;text-align:center">
        <div style="font-size:9px;color:{C.subnet};font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:2px">SUBNET</div>
        <div style="font-size:17px;font-weight:800;color:{C.subnet};font-family:'JetBrains Mono',monospace">50</div>
        <div style="font-size:9px;color:{C.subnet};opacity:0.7;margin-top:1px">you pick this</div>
      </div>
      <div style="background:{C.segDim}44;border:2px solid {C.seg};border-radius:8px;padding:8px 16px;text-align:center">
        <div style="font-size:9px;color:{C.seg};font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:2px">MASK</div>
        <div style="font-size:17px;font-weight:800;color:{C.seg};font-family:'JetBrains Mono',monospace">/24</div>
        <div style="font-size:9px;color:{C.seg};opacity:0.7;margin-top:1px">you pick this</div>
      </div>
    </div>

    <div style="display:flex;justify-content:center;height:32px">
      <svg width="240" height="32">
        <path d="M 70 0 L 70 12 Q 70 20 78 20 L 120 20" stroke={C.subnet} stroke-width="2" fill="none" opacity="0.5" />
        <path d="M 170 0 L 170 12 Q 170 20 162 20 L 120 20" stroke={C.seg} stroke-width="2" fill="none" opacity="0.5" />
        <path d="M 120 20 L 120 32" stroke={C.dim} stroke-width="2" fill="none" />
      </svg>
    </div>

    <!-- VRF decision -->
    <div style="display:flex;justify-content:center;margin-bottom:2px">
      <div style="background:{C.vrfDim}30;border:2px dashed {C.vrf};border-radius:8px;padding:10px 20px;text-align:center;max-width:340px">
        <div style="font-size:9px;color:{C.vrf};font-weight:700;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:2px">VRF_ID — determined automatically</div>
        <div style="display:flex;gap:16px;justify-content:center;margin-top:6px;flex-wrap:wrap">
          <div style="padding:4px 10px;border-radius:4px;background:{C.vrf}22;border:1px solid {C.vrf}">
            <div style="font-size:10px;font-weight:700;color:{C.vrf}">New tenant</div>
            <div style="font-size:11px;font-family:monospace;color:{C.vrf}">= SUBNET (50)</div>
          </div>
          <div style="padding:4px 10px;border-radius:4px;background:transparent;border:1px solid {C.border}">
            <div style="font-size:10px;font-weight:700;color:{C.muted}">Existing VRF</div>
            <div style="font-size:11px;font-family:monospace;color:{C.dim}">= inherited</div>
          </div>
          <div style="padding:4px 10px;border-radius:4px;background:transparent;border:1px solid {C.border}">
            <div style="font-size:10px;font-weight:700;color:{C.muted}">L2-only</div>
            <div style="font-size:11px;font-family:monospace;color:{C.dim}">= 0</div>
          </div>
        </div>
      </div>
    </div>
    <div style="width:2px;height:12px;background:{C.vrf};margin:0 auto"></div>
    <div style="text-align:center;line-height:1;padding:2px 0"><span style="color:{C.vrf};font-size:16px">▼</span></div>

    <!-- Branches -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <div style="background:{C.vrf}08;border:1px solid {C.vrf}33;border-radius:8px;padding:14px">
        <div style="font-size:10px;font-weight:700;color:{C.vrf};letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;text-align:center">VRF-scoped (one per tenant)</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          {@render flowRow('L3 VNI VLAN', '50', C.vrf)}
          {@render flowRow('L3 VNI', '00500000', C.vrf)}
          {@render flowRow('FW Transit VLAN', '509', C.fw)}
          {@render flowRow('Seg FW /29', '100.<DC_ID>.151.144/29', C.fw)}
          {@render flowRow('Perim FW /29', '100.<DC_ID>.161.144/29', C.fw)}
        </div>
      </div>
      <div style="background:{C.subnet}08;border:1px solid {C.subnet}33;border-radius:8px;padding:14px">
        <div style="font-size:10px;font-weight:700;color:{C.subnet};letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;text-align:center">Segment-scoped (per workload)</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          {@render flowRow('IP Subnet', '10.<DC_ID>.50.0/24', C.subnet)}
          {@render flowRow('Workload VLAN', '500', C.subnet)}
          {@render flowRow('Workload VNI', '00500500', C.accent)}
          {@render flowRow('Multicast', '239.0.0.50', C.l2)}
        </div>
      </div>
    </div>
  </div>
</Section>

<!-- Reading a VLAN number -->
<Section title="Reading a VLAN number">
  <div style="background:{C.surfaceAlt};border:1px solid {C.borderHi};border-radius:10px;padding:24px">
    <p style="font-size:13px;color:{C.muted};line-height:1.6;margin-bottom:20px">Every workload VLAN is just two values written side by side: the <strong style="color:{C.subnet}">SUBNET</strong> followed by the <strong style="color:{C.seg}">SEGMENT_ID</strong>.</p>
    <div style="text-align:center;padding:12px 0 24px 0;font-size:16px;font-family:'JetBrains Mono',monospace;font-weight:700;color:{C.text}">Workload VLAN = <span style="color:{C.subnet}">SUBNET</span><span style="color:{C.seg}">SEGMENT_ID</span></div>

    <div style="display:flex;flex-direction:column;gap:20px">
      <!-- /24 example -->
      <div>
        <div style="font-size:11px;color:{C.muted};font-weight:600;margin-bottom:8px">SUBNET 50, single /24 — one segment (0):</div>
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <div style="display:flex;align-items:flex-end;gap:2px">
            <div style="display:flex;flex-direction:column;align-items:center">
              <span style="font-size:8px;color:{C.subnet};font-weight:700;letter-spacing:0.1em;margin-bottom:3px">SUBNET</span>
              <div style="display:flex;gap:2px">
                <Digit ch="5" color={C.subnet} size="lg" />
                <Digit ch="0" color={C.subnet} size="lg" />
              </div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center">
              <span style="font-size:8px;color:{C.seg};font-weight:700;letter-spacing:0.1em;margin-bottom:3px">SEG</span>
              <Digit ch="0" color={C.seg} size="lg" />
            </div>
          </div>
          <span style="color:{C.dim};font-size:18px">→</span>
          <span style="font-size:13px;color:{C.muted}">VLAN <strong style="color:{C.text}">500</strong> = <span style="color:{C.subnet}">10.{'<DC_ID>'}.50</span>.<span style="color:{C.seg}">0</span>/24</span>
        </div>
      </div>

      <!-- /27 examples -->
      <div>
        <div style="font-size:11px;color:{C.muted};font-weight:600;margin-bottom:8px">SUBNET 50, three /27 segments:</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
            <div style="display:flex;gap:2px">
              <Digit ch="5" color={C.subnet} size="sm" />
              <Digit ch="0" color={C.subnet} size="sm" />
              <Digit ch="0" color={C.seg} size="sm" />
            </div>
            <span style="color:{C.dim};font-size:16px">→</span>
            <span style="font-size:13px;color:{C.muted}">VLAN <strong style="color:{C.text}">500</strong> = 10.{'<DC_ID>'}.<span style="color:{C.subnet}">50</span>.<span style="color:{C.seg}">0</span>/27</span>
          </div>
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
            <div style="display:flex;gap:2px">
              <Digit ch="5" color={C.subnet} size="sm" />
              <Digit ch="0" color={C.subnet} size="sm" />
              <Digit ch="1" color={C.seg} size="sm" />
            </div>
            <span style="color:{C.dim};font-size:16px">→</span>
            <span style="font-size:13px;color:{C.muted}">VLAN <strong style="color:{C.text}">501</strong> = 10.{'<DC_ID>'}.<span style="color:{C.subnet}">50</span>.<span style="color:{C.seg}">32</span>/27</span>
          </div>
          <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
            <div style="display:flex;gap:2px">
              <Digit ch="5" color={C.subnet} size="sm" />
              <Digit ch="0" color={C.subnet} size="sm" />
              <Digit ch="2" color={C.seg} size="sm" />
            </div>
            <span style="color:{C.dim};font-size:16px">→</span>
            <span style="font-size:13px;color:{C.muted}">VLAN <strong style="color:{C.text}">502</strong> = 10.{'<DC_ID>'}.<span style="color:{C.subnet}">50</span>.<span style="color:{C.seg}">64</span>/27</span>
          </div>
        </div>
      </div>

      <!-- 3-digit example -->
      <div>
        <div style="font-size:11px;color:{C.muted};font-weight:600;margin-bottom:8px">Same pattern with a 3-digit SUBNET — 140, second /27:</div>
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <div style="display:flex;gap:2px">
            <Digit ch="1" color={C.subnet} size="sm" />
            <Digit ch="4" color={C.subnet} size="sm" />
            <Digit ch="0" color={C.subnet} size="sm" />
            <Digit ch="1" color={C.seg} size="sm" />
          </div>
          <span style="color:{C.dim};font-size:16px">→</span>
          <span style="font-size:13px;color:{C.muted}">VLAN <strong style="color:{C.text}">1401</strong> = 10.{'<DC_ID>'}.<span style="color:{C.subnet}">140</span>.<span style="color:{C.seg}">32</span>/27</span>
        </div>
      </div>

      <!-- Readback -->
      <div style="background:{C.surface};border-radius:6px;padding:12px 16px;border-left:3px solid {C.accent}">
        <p style="font-size:13px;color:{C.muted};line-height:1.6"><strong style="color:{C.text}">Reading it back:</strong> see VLAN <strong style="color:{C.text}">1401</strong> on a switch? Everything except the last digit → SUBNET <span style="color:{C.subnet}">140</span> → IP range is <span style="color:{C.subnet}">10.{'<DC_ID>'}.140.x</span>. Last digit → segment <span style="color:{C.seg}">1</span>. No lookup required.</p>
      </div>
    </div>
  </div>
</Section>

<!-- VNI encoding -->
<Section title="VNI encoding — same pattern, same example">
  <div style="background:{C.surfaceAlt};border:1px solid {C.borderHi};border-radius:10px;padding:24px">
    <h3 style="font-size:13px;font-weight:700;color:{C.accent};letter-spacing:0.06em;text-transform:uppercase;margin-bottom:16px">How VNIs are encoded</h3>
    <p style="font-size:13px;color:{C.muted};margin-bottom:20px;line-height:1.6">The same VLAN encoding carries into the VNI. Every VNI is 8 digits: the first 4 identify the <span style="color:{C.vrf};font-weight:600">VRF</span>, the last 4 are the <span style="color:{C.subnet};font-weight:600">workload VLAN</span>.</p>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div style="margin-bottom:16px">
        <span style="font-size:12px;color:{C.muted};font-weight:600;display:block;margin-bottom:6px">L3 VNI — VRF 50 (SUBNET 50, new tenant):</span>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <Vni vrfId={50} vlan={0} isL3 />
          <span style="font-size:11px;color:{C.dim}">→ last 4 digits always 0000 for L3 VNI</span>
        </div>
      </div>
      <div style="margin-bottom:16px">
        <span style="font-size:12px;color:{C.muted};font-weight:600;display:block;margin-bottom:6px">Workload VNI — VRF 50, VLAN 500 (SUBNET 50, /24):</span>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <Vni vrfId={50} vlan={500} />
          <span style="font-size:11px;color:{C.dim}">→ last 4 = VLAN 500, so you can read back SUBNET 50 segment 0</span>
        </div>
      </div>
      <div style="margin-bottom:16px">
        <span style="font-size:12px;color:{C.muted};font-weight:600;display:block;margin-bottom:6px">Workload VNI — VRF 50, VLAN 502 (SUBNET 50, third /27):</span>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <Vni vrfId={50} vlan={502} />
          <span style="font-size:11px;color:{C.dim}">→ last 4 = VLAN 502, SUBNET 50 segment 2</span>
        </div>
      </div>
      <div style="margin-bottom:16px">
        <span style="font-size:12px;color:{C.muted};font-weight:600;display:block;margin-bottom:6px">L2-Only VNI — VLAN 300 (SUBNET 30, no VRF):</span>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <Vni vrfId={0} vlan={300} />
          <span style="font-size:11px;color:{C.dim}">→ VRF 0000 cleanly separates the L2-only range</span>
        </div>
      </div>
    </div>
  </div>
</Section>

<!-- The rules -->
<Section title="The rules">
  <div style="display:grid;gap:10px">
    {@render ruleCard('SUBNET range is 26–255', 'SUBNETs 1–25 produce workload VLANs (10–258) that overlap with the L3 VNI VLAN range (1–255). From SUBNET 26 onward, the lowest workload VLAN is 260 — cleanly above the L3 VNI range.')}
    {@render ruleCard('Masks larger than /24 must align SUBNET to network boundary', "SUBNET maps directly to the third octet. A /23 spans two consecutive /24s, so the third octet must fall on a /23 boundary (even number). A /22 spans four, so divisible by 4. The allocated SUBNET must be the starting third octet of the network — otherwise the IP prefix doesn't represent a valid network.")}
    {@render ruleCard('VRF_ID is automatic — not a user decision', 'New tenant → VRF_ID = SUBNET. Adding to existing tenant → inherit the original VRF_ID. L2-only → VRF_ID = 0.')}
    {@render ruleCard('Workload VLAN = SUBNET + SEGMENT_ID (concatenated)', 'Just write the SUBNET then append the SEGMENT_ID. VLAN 1401 → SUBNET 140, segment 1 → 10.<DC_ID>.140.32/27.')}
    {@render ruleCard('SEGMENT_ID 9 is reserved for FW Transit VLAN', 'Same last-digit pattern — VRF_ID followed by 9. VLAN 509 = VRF 50, firewall handoff. Locally significant — no overlay VNI needed.')}
    {@render ruleCard('SEGMENT_ID 0 for /24 or larger, 0–8 for smaller', 'A /24 or larger (e.g. /23, /17) always uses segment 0. Masks smaller than /24 can subdivide up to 9 segments (0–8) within the /24. SEGMENT_ID 9 is reserved for FW transit.')}
    {@render ruleCard('FW transit subnets come from infrastructure space', '/29s from 100.<DC_ID>.150-167.x — completely separate from workload addressing.')}
    {@render ruleCard('Multicast group = 239.0.<SEGMENT_ID>.<SUBNET>', 'Each L2 VNI gets a unique multicast group for BUM traffic. The group address encodes both the SEGMENT_ID and SUBNET — same pattern as everywhere else.')}
  </div>
</Section>

{#snippet flowRow(label, value, color)}
  <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 8px;background:{C.surface};border-radius:4px">
    <span style="font-size:11px;color:{C.muted}">{label}</span>
    <span style="font-size:12px;font-weight:700;color:{color};font-family:monospace">{value}</span>
  </div>
{/snippet}

{#snippet ruleCard(title, desc)}
  <div style="background:{C.surfaceAlt};border-radius:6px;padding:12px 16px;border-left:3px solid {C.accent}">
    <div style="font-size:14px;font-weight:700;color:{C.text};margin-bottom:2px">{title}</div>
    <div style="font-size:12px;color:{C.muted};line-height:1.5">{desc}</div>
  </div>
{/snippet}
