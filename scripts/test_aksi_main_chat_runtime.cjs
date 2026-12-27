const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const core = fs.readFileSync('aksi-unified-adaptive-core.js', 'utf8');
const bridge = fs.readFileSync('aksi-backend-bridge.js', 'utf8');

assert.ok(core.includes('const neuralRequest = String(query == null ? "" : query).match(/^\\s*'), 'neural command must use a real whitespace regex in the unified core');
assert.ok(!html.includes('const neuralMatch=String(q).match('), 'main page must not bypass the unified core for neural requests');
assert.ok(core.includes('const command = original.match(/^(?:вычисли|посчитай|реши|сколько будет|calculate|compute|evaluate)\\s+(.+)$/i)'), 'calculator command prefix must accept whitespace in the unified core');
assert.ok(core.includes('root.AKSICalculator.evaluate(math.expression)'), 'arithmetic must call the existing safe calculator');
assert.ok(core.includes('generated.text + "\\n\\n["'), 'neural model caveat must render on separate lines');
assert.ok(html.includes(".join('\\n')"), 'lists must join with actual newline escape sequences');
assert.ok(html.includes(".join('\\n\\n')"), 'paragraphs must join with blank lines');
assert.ok(html.includes('id="aksiUseBackend"'), 'server model must be opt-in');
assert.ok(html.includes('window.AKSIBackendBridge.chat(q,serverSystem)'), 'explicit opt-in must call the safe backend bridge');
assert.ok(html.includes('window.AKSIBackendBridge.status()'), 'diagnostics must query the real backend status');
assert.ok(bridge.includes('generation.paid_api_providers_enabled === true'), 'bridge must reject paid auto mode');
assert.ok(bridge.includes('credentials: "omit"'), 'bridge must not send browser credentials');
assert.ok(bridge.includes('redirect: "error"'), 'bridge must reject backend redirects');
assert.ok(html.includes('lastEvidenceSources.push({title:"Backend DID'), 'backend DID must be captured in the Evidence Passport source list');
assert.ok(html.includes('lastEvidenceSources.push({title:"Backend signature returned'), 'returned signature must be recorded with an explicit unverified label');
assert.ok(html.includes('использую локальное ядро'), 'backend failure must preserve the local fallback');

const command = /^\s*(?:нейросеть|нейронная модель|генерация)\s*[:：]\s*([\s\S]+)$/i;
assert.equal(command.exec('нейросеть: проверь модель')[1], 'проверь модель');
assert.equal(command.exec('  генерация：пример')[1], 'пример');

console.log('AKSI main chat runtime escape checks passed.');
