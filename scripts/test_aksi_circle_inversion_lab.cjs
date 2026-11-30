const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "../research/circle-inversion-lab.html"), "utf8");
const core = require("../aksi-geometric-knowledge-core.js");

for (const marker of [
  'id="plot"', 'id="drawing"', 'id="radius"', 'id="check"',
  'AKSIGeometricKnowledgeCore.invertCircle', 'd′ = R² / d',
  'd*dp-R*R', 'role="status"', 'aria-live="polite"',
  'href="./AKSI_HERMENEUTICS_CASE_STUDY_CIRCLE_INVERSION_0_1.md"'
]) assert.ok(html.includes(marker), "missing lab feature: " + marker);

assert.ok(!/\beval\s*\(|\bnew\s+Function\s*\(|innerHTML\s*=/.test(html),
  "lab must not use eval, Function, or innerHTML");

const c = core.complex(5, -2);
const z = core.complex(9, -2);
const image = core.invertCircle(z, 3, c);
assert.ok(Math.abs(image.re - 7.25) < 1e-12);
assert.ok(Math.abs(image.im + 2) < 1e-12);
assert.ok(Math.abs(Math.hypot(z.re-c.re,z.im-c.im)*Math.hypot(image.re-c.re,image.im-c.im)-9) < 1e-12);
assert.deepEqual(core.invertCircle(c, 3, c), { infinity: true });

console.log("AKSI interactive circle-inversion lab: static contract and mathematical smoke checks passed.");
