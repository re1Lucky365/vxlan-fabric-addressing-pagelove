// planning.js — register-level helpers built on calc.js (pure, no DOM).
import { alignSubnet, boundaryBlocks } from '../calc.js';

/** Third-octet range [start, end] an allocation occupies. */
export function span(subnet, mask) {
  return [subnet, subnet + boundaryBlocks(mask) - 1];
}

/** The existing allocation whose /24-block range overlaps a proposed one, if any. */
export function overlapping(allocations, subnet, mask) {
  const [s0, s1] = span(subnet, mask);
  return allocations.find((a) => {
    const [a0, a1] = span(a.subnet, a.mask);
    return s0 <= a1 && a0 <= s1;
  }) || null;
}

/** Lowest SUBNET ≥ 26 that is aligned for `mask` and does not overlap any allocation. */
export function nextFree(allocations, mask, from = 26) {
  for (let s = Math.max(26, from); s <= 255; s++) {
    if (alignSubnet(s, mask) !== s) continue;
    if (span(s, mask)[1] > 255) break;
    if (!overlapping(allocations, s, mask)) return s;
  }
  return null;
}

/** Distinct VRF_IDs already in use (for the "existing VRF" picker). */
export function vrfsInUse(allocations) {
  const set = new Set();
  for (const a of allocations) {
    if (a.mode === 'l2') continue;
    set.add(a.mode === 'existing' ? a.vrfId : alignSubnet(a.subnet, a.mask));
  }
  return [...set].filter((v) => v != null).sort((a, b) => a - b);
}
