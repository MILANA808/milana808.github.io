const assert = require("node:assert/strict");
const { complex, mobius, invertCircle } = require("../aksi-geometric-knowledge-core.js");

// A small but nonzero denominator is finite, not the point at infinity.
const scaled = mobius(complex(1), {
  a: complex(1), b: complex(0), c: complex(0), d: complex(1e-8)
});
assert.ok(!scaled.infinity);
assert.ok(Math.abs(scaled.re - 1e8) / 1e8 < 1e-12);
assert.equal(scaled.im, 0);

// An exactly zero denominator is represented explicitly as infinity.
const pole = mobius(complex(1), {
  a: complex(1), b: complex(0), c: complex(1), d: complex(-1)
});
assert.deepEqual(pole, { infinity: true });

// Circle inversion has the same exact-zero rule for its center.
const nearCenter = invertCircle(complex(1e-8, 0), 1);
assert.ok(!nearCenter.infinity);
assert.ok(Math.abs(nearCenter.re - 1e8) / 1e8 < 1e-12);
assert.equal(nearCenter.im, 0);

// Extreme but finite result: avoid an overflowing squared scale intermediate.
const extremeFinite = invertCircle(complex(1e-200, 0), 1e50);
assert.ok(!extremeFinite.infinity);
assert.ok(Number.isFinite(extremeFinite.re));
assert.ok(Math.abs(extremeFinite.re - 1e300) / 1e300 < 1e-12);
assert.deepEqual(invertCircle(complex(0, 0), 1), { infinity: true });

console.log("AKSI numerical edge-case regression tests: all passed.");
