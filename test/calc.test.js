import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  pad, getSubnetSize, getMaxSegs, boundaryBlocks, alignSubnet, vni, computeSchema,
} from '../src/calc.js';

const here = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// 1. Primitives - explicit expected values
// ---------------------------------------------------------------------------
describe('primitives', () => {
  it('pad', () => {
    expect(pad(50, 4)).toBe('0050');
    expect(pad(0, 4)).toBe('0000');
    expect(pad(1400, 4)).toBe('1400');
  });
  it('getSubnetSize', () => {
    expect(getSubnetSize(24)).toBe(256);
    expect(getSubnetSize(23)).toBe(256); // /24-or-larger clamps to 256
    expect(getSubnetSize(25)).toBe(128);
    expect(getSubnetSize(27)).toBe(32);
    expect(getSubnetSize(30)).toBe(4);
  });
  it('getMaxSegs', () => {
    expect(getMaxSegs(24)).toBe(1);
    expect(getMaxSegs(23)).toBe(1);
    expect(getMaxSegs(25)).toBe(2);
    expect(getMaxSegs(26)).toBe(4);
    expect(getMaxSegs(27)).toBe(8);
    expect(getMaxSegs(28)).toBe(9); // capped at 9
    expect(getMaxSegs(30)).toBe(9);
  });
  it('boundaryBlocks + alignSubnet', () => {
    expect(boundaryBlocks(24)).toBe(1);
    expect(boundaryBlocks(23)).toBe(2);
    expect(boundaryBlocks(22)).toBe(4);
    expect(boundaryBlocks(20)).toBe(16);
    expect(alignSubnet(50, 24)).toBe(50);
    expect(alignSubnet(27, 23)).toBe(26); // /23 snaps to even
    expect(alignSubnet(30, 22)).toBe(28); // /22 snaps to /4 boundary
    expect(alignSubnet(50, 20)).toBe(48); // /20 snaps to /16 boundary
  });
  it('vni', () => {
    expect(vni(50, 500, false)).toBe('00500500');
    expect(vni(50, 0, true)).toBe('00500000');
    expect(vni(0, 300, false)).toBe('00000300');
  });
});

// ---------------------------------------------------------------------------
// 2. Documented scenarios - independent, human-verified truth (Scenarios tab)
// ---------------------------------------------------------------------------
describe('documented scenarios', () => {
  it('new tenant, single /24 (SUBNET 50)', () => {
    const r = computeSchema({ subnet: 50, mask: 24, isNewVrf: true, isL2Only: false });
    expect(r.effVrf).toBe(50);
    expect(r.aligned).toBe(50);
    expect(r.maxSegs).toBe(1);
    expect(r.vrfScope.l3VniVlan).toBe(50);
    expect(r.vrfScope.fwTransitVlan).toBe('509');
    expect(r.vrfScope.l3Vni).toBe('00500000');
    expect(r.vrfScope.segFwSubnet).toBe('100.<DC_ID>.151.144/29');
    expect(r.vrfScope.perimFwSubnet).toBe('100.<DC_ID>.161.144/29');
    expect(r.segments[0]).toMatchObject({
      id: 0, vlan: 500, ip: '10.<DC_ID>.50.0/24', mcast: '239.0.0.50', workloadVni: '00500500',
    });
  });

  it('second workload in existing VRF 50 (SUBNET 87)', () => {
    const r = computeSchema({ subnet: 87, mask: 24, isNewVrf: false, vrfId: 50 });
    expect(r.effVrf).toBe(50);          // inherited
    expect(r.aligned).toBe(87);
    expect(r.vrfScope.l3VniVlan).toBe(50);
    expect(r.vrfScope.fwTransitVlan).toBe('509');
    expect(r.segments[0]).toMatchObject({
      vlan: 870, ip: '10.<DC_ID>.87.0/24', mcast: '239.0.0.87', workloadVni: '00500870',
    });
  });

  it('3x /27 segments (SUBNET 140)', () => {
    const r = computeSchema({ subnet: 140, mask: 27, isNewVrf: true, isL2Only: false });
    expect(r.effVrf).toBe(140);
    expect(r.aligned).toBe(140);
    expect(r.maxSegs).toBe(8);
    expect(r.vrfScope.fwTransitVlan).toBe('1409');
    expect(r.segments[0]).toMatchObject({ vlan: 1400, ip: '10.<DC_ID>.140.0/27', mcast: '239.0.0.140', workloadVni: '01401400' });
    expect(r.segments[1]).toMatchObject({ vlan: 1401, ip: '10.<DC_ID>.140.32/27', mcast: '239.0.1.140', workloadVni: '01401401' });
    expect(r.segments[2]).toMatchObject({ vlan: 1402, ip: '10.<DC_ID>.140.64/27', mcast: '239.0.2.140', workloadVni: '01401402' });
  });

  it('L2-only stretch (SUBNET 30)', () => {
    const r = computeSchema({ subnet: 30, mask: 24, isL2Only: true });
    expect(r.effVrf).toBe(0);
    expect(r.vrfScope).toBeNull();
    expect(r.segments[0]).toMatchObject({
      vlan: 300, ip: '10.<DC_ID>.30.0/24', mcast: '239.0.0.30', workloadVni: '00000300',
    });
  });
});

// ---------------------------------------------------------------------------
// 3. Oracle parity - calc.js vs the ORIGINAL expressions transcribed verbatim
//    from index.html renderCalc(), swept across the whole input space.
//    This proves the extraction is faithful (and that a future Svelte port
//    importing calc.js cannot diverge from the shipped behaviour).
// ---------------------------------------------------------------------------
function oracle(s, dc = '<DC_ID>') {
  // --- verbatim from the original getSubnetSize/getMaxSegs/renderCalc/buildVni ---
  const p = (n, l) => String(n).padStart(l, '0');
  const getSize = (m) => (m <= 24 ? 256 : Math.pow(2, 32 - m));
  const { subnet, mask, vrfId, isNewVrf, isL2Only } = s;
  const bSize = mask < 24 ? Math.pow(2, 24 - mask) : 1;
  const aligned = mask < 24 ? Math.floor(subnet / bSize) * bSize : subnet;
  const isAl = subnet === aligned;
  const effVrf = isL2Only ? 0 : isNewVrf ? aligned : vrfId;
  const maxS = mask <= 24 ? 1 : Math.min(Math.floor(256 / getSize(mask)), 9);
  const blk = getSize(mask);
  const segs = [];
  for (let i = 0; i < maxS; i++) {
    segs.push({
      id: i,
      vlan: aligned * 10 + i,
      ip: `10.${dc}.${aligned}.${i * blk}/${mask}`,
      mcast: `239.0.${i}.${aligned}`,
      workloadVni: p(effVrf, 4) + p(aligned * 10 + i, 4),
    });
  }
  let vrfScope = null;
  if (!isL2Only) {
    const vr = Math.floor(effVrf / 32);
    vrfScope = {
      vrfId: effVrf,
      l3VniVlan: effVrf,
      fwTransitVlan: effVrf + '9',
      l3Vni: p(effVrf, 4) + '0000',
      segFwSubnet: `100.${dc}.${150 + vr}.${(effVrf % 32) * 8}/29`,
      perimFwSubnet: `100.${dc}.${160 + vr}.${(effVrf % 32) * 8}/29`,
    };
  }
  return { aligned, isAligned: isAl, effVrf, maxSegs: maxS, block: blk, segments: segs, vrfScope };
}

// compare only the fields the oracle models (computeSchema also returns input/boundaryBlocks)
function pick(r) {
  return {
    aligned: r.aligned, isAligned: r.isAligned, effVrf: r.effVrf,
    maxSegs: r.maxSegs, block: r.block, segments: r.segments, vrfScope: r.vrfScope,
  };
}

describe('oracle parity (full input sweep)', () => {
  it('calc.js matches the original expressions for every input', () => {
    let checked = 0;
    for (let subnet = 26; subnet <= 255; subnet++) {
      for (let mask = 17; mask <= 30; mask++) {
        const cases = [
          { subnet, mask, isNewVrf: true, isL2Only: false, vrfId: subnet },
          { subnet, mask, isL2Only: true, isNewVrf: false, vrfId: subnet },
          ...[26, 50, 140, 255].map((vrfId) => ({ subnet, mask, isNewVrf: false, isL2Only: false, vrfId })),
        ];
        for (const c of cases) {
          expect(pick(computeSchema(c))).toEqual(oracle(c));
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(19000);
  });
});

// ---------------------------------------------------------------------------
// 4. Golden regression - calc.js still reproduces the committed baseline
// ---------------------------------------------------------------------------
describe('golden dataset', () => {
  const golden = JSON.parse(readFileSync(join(here, 'golden.json'), 'utf8'));
  it('has rows', () => expect(golden.length).toBeGreaterThan(0));
  it('reproduces every golden row exactly', () => {
    for (const { input, expected } of golden) {
      expect(computeSchema(input)).toEqual(expected);
    }
  });
});
