// Regenerate test/golden.json from calc.js.
// Run: npm run golden
// The committed golden.json is the regression baseline; calc.test.js asserts
// computeSchema() still reproduces it exactly. Regenerate ONLY when you have
// deliberately, knowingly changed the intended output (and review the diff).
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { computeSchema } from '../src/calc.js';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'test', 'golden.json');

const inputs = [];

// Curated grid across the calculator's input space (SUBNET 26-255, MASK 17-30).
const subnets = [26, 27, 28, 30, 50, 87, 140, 200, 255];
const masks = [17, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
for (const subnet of subnets) {
  for (const mask of masks) {
    inputs.push({ subnet, mask, isNewVrf: true, isL2Only: false });        // new tenant
    inputs.push({ subnet, mask, isL2Only: true });                         // L2-only
    inputs.push({ subnet, mask, isNewVrf: false, vrfId: 50 });             // existing VRF 50
  }
}

// The 4 documented scenarios (also asserted explicitly in calc.test.js).
inputs.push({ subnet: 50, mask: 24, isNewVrf: true, isL2Only: false });
inputs.push({ subnet: 87, mask: 24, isNewVrf: false, vrfId: 50 });
inputs.push({ subnet: 140, mask: 27, isNewVrf: true, isL2Only: false });
inputs.push({ subnet: 30, mask: 24, isL2Only: true });

const rows = inputs.map((input) => ({ input, expected: computeSchema(input) }));

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(rows, null, 2) + '\n');
console.log(`wrote ${rows.length} golden rows -> ${out}`);
