const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('bot page boots the autonomous runtime and routes user tasks through the agent', () => {
  const html = fs.readFileSync('bot.html', 'utf8');
  assert.match(html, /aksi-cortex-kernel\.js\?v=4/);
  assert.match(html, /aksi-bot\.js\?v=10/);
  assert.match(html, /aksi-math-intelligence\.js\?v=1/);
  assert.match(html, /aksi-polynomial-proof\.js\?v=1/);
  assert.match(html, /modules\/aksi-system-kernel\.js\?v=1/);
  assert.match(html, /modules\/aksi-agent-orchestrator\.js\?v=1/);
  assert.match(html, /modules\/aksi-agent-planner\.js\?v=1/);
  assert.match(html, /modules\/aksi-self-model\.js\?v=1/);
  assert.match(html, /modules\/aksi-autonomous-runtime\.js\?v=1/);
  assert.match(html, /AKSIAutonomousRuntime\.create/);
  assert.match(html, /AKSI_AUTONOMOUS_RUNTIME\.run\(q/);
  assert.match(html, /window\.confirm/);
  assert.match(html, /Точная дробь/);
  assert.match(html, /Доказать тождество/);
});
