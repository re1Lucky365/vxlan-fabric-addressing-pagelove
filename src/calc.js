// calc.js - pure VXLAN fabric addressing schema logic (no DOM).
//
// Extracted verbatim from the original index.html renderCalc()/buildVni() so the
// numbers are identical to the shipped calculator. Any UI (the current HTML, a
// Svelte port, an API) should import THIS and only do presentation. The parity
// and golden tests in test/ lock these outputs so a rewrite cannot change a
// result silently.

// ---- primitives (identical to the original helpers) ----
export function pad(n, l) { return String(n).padStart(l, '0'); }

// Address count of the subnet block used for the 4th-octet segment offset.
// (Original: getSubnetSize) /24-or-larger -> 256; smaller -> 2^(32-mask).
export function getSubnetSize(mask) { return mask <= 24 ? 256 : Math.pow(2, 32 - mask); }

// Number of segments (SEGMENT_IDs 0..N-1) that fit in a /24, capped at 9.
// (Original: getMaxSegs) /24-or-larger -> 1.
export function getMaxSegs(mask) {
  return mask <= 24 ? 1 : Math.min(Math.floor(256 / getSubnetSize(mask)), 9);
}

// How many /24 blocks a mask larger than /24 spans (for boundary alignment).
// (Original inline: bSize) mask<24 -> 2^(24-mask); else 1.
export function boundaryBlocks(mask) { return mask < 24 ? Math.pow(2, 24 - mask) : 1; }

// Snap SUBNET (third octet) to a valid network boundary for masks larger
// than /24. (Original inline: aligned)
export function alignSubnet(subnet, mask) {
  const b = boundaryBlocks(mask);
  return mask < 24 ? Math.floor(subnet / b) * b : subnet;
}

// 8-digit VNI string: 4-digit VRF + (L3 ? 0000 : 4-digit workload VLAN).
// (Original: buildVni, value form)
export function vni(vrfId, vlan, isL3) {
  return pad(vrfId, 4) + (isL3 ? '0000' : pad(vlan, 4));
}

// ---- full schema derivation ----
// input: { subnet, mask, vrfId?, isNewVrf?, isL2Only? }
// dcId : substituted into 10.<dc>/100.<dc> addresses; defaults to the literal
//        "<DC_ID>" placeholder the original UI shows.
export function computeSchema(input, dcId = '<DC_ID>') {
  const {
    subnet,
    mask,
    vrfId = subnet,
    isNewVrf = true,
    isL2Only = false,
  } = input;

  const boundary = boundaryBlocks(mask);
  const aligned = alignSubnet(subnet, mask);
  const isAligned = subnet === aligned;
  const effVrf = isL2Only ? 0 : (isNewVrf ? aligned : vrfId);
  const maxSegs = getMaxSegs(mask);
  const block = getSubnetSize(mask);

  const segments = [];
  for (let i = 0; i < maxSegs; i++) {
    const vlan = aligned * 10 + i;
    segments.push({
      id: i,
      vlan,
      ip: `10.${dcId}.${aligned}.${i * block}/${mask}`,
      mcast: `239.0.${i}.${aligned}`,
      workloadVni: vni(effVrf, vlan, false),
    });
  }

  let vrfScope = null;
  if (!isL2Only) {
    const vr = Math.floor(effVrf / 32);
    vrfScope = {
      vrfId: effVrf,
      l3VniVlan: effVrf,
      fwTransitVlan: `${effVrf}9`,               // original: effVrf + '9' (string)
      l3Vni: vni(effVrf, 0, true),
      segFwSubnet: `100.${dcId}.${150 + vr}.${(effVrf % 32) * 8}/29`,
      perimFwSubnet: `100.${dcId}.${160 + vr}.${(effVrf % 32) * 8}/29`,
    };
  }

  return {
    input: { subnet, mask, vrfId, isNewVrf, isL2Only },
    aligned,
    isAligned,
    effVrf,
    maxSegs,
    block,
    boundaryBlocks: boundary,
    segments,
    vrfScope,
  };
}
