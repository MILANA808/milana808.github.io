const assert = require("node:assert/strict");
const { complex, invertCircle } = require("../aksi-geometric-knowledge-core.js");

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `expected ${actual} to be close to ${expected}`);
}

function distance(a, b = complex(0, 0)) {
  return Math.hypot(a.re - b.re, a.im - b.im);
}

// Worked example: inversion in the circle |z| = 2 sends z = 1 to z' = 4.
const example = invertCircle(complex(1, 0), 2);
close(example.re, 4);
close(example.im, 0);

// The defining radial identity is |z-c| * |z'-c| = R^2.
const center = complex(-2, 3);
const point = complex(1, 7);
const radius = 2.5;
const image = invertCircle(point, radius, center);
close(distance(point, center) * distance(image, center), radius * radius);

// Inversion is an involution away from the center: I(I(z)) = z.
const restored = invertCircle(image, radius, center);
close(restored.re, point.re);
close(restored.im, point.im);

// Points on the inversion circle are fixed.
const onCircle = complex(0, 2);
const fixed = invertCircle(onCircle, 2);
close(fixed.re, onCircle.re);
close(fixed.im, onCircle.im);

// A translated center is handled without changing the radial rule.
const translated = invertCircle(complex(11, -3), 2, complex(10, -3));
close(translated.re, 14);
close(translated.im, -3);

// The center is the singular case and is represented explicitly as infinity.
assert.deepEqual(invertCircle(complex(0, 0), 2), { infinity: true });

// Invalid radius is rejected rather than silently producing a misleading point.
assert.throws(() => invertCircle(complex(1, 0), 0), /radius must be positive/);

console.log("AKSI hermeneutics circle-inversion case study: all deterministic checks passed.");
