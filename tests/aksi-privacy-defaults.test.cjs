const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ADIA = require('../adia-ref.js');

const read = (path) => fs.readFileSync(path, 'utf8');

test('ADIA uses a neutral age factor unless the caller explicitly supplies one', async () => {
  assert.equal(ADIA.ageFactor(), 0.5);
  assert.equal(ADIA.eqs('AKSI evidence check'), ADIA.eqs('AKSI evidence check', 0.85, 0.82, 0.5));
  const passport = await ADIA.createPassport('AKSI evidence check');
  assert.equal(passport.age_factor, 0.5);
});

test('training and simulation defaults use a neutral reproducible seed', () => {
  assert.match(read('scripts/train_aksi_archive_model.cjs'), /seed=314159265/);
  assert.match(read('scripts/test_aksi_archive_theorem_corpus.cjs'), /splitLines\(corpus,314159265/);
  assert.match(read('aksi-visible-neural-lab.js'), /Number\(opts\.seed\)\|\|314159265/);
  assert.match(read('aksi-open-training-lab.js'), /Number\(opts\.seed\)\|\|314159265/);
  for (const path of ['counterfactual-lab/index.html', 'neural-lab/index.html', 'quantum-lab/index.html']) {
    assert.match(read(path), /314159265/, path);
  }
});

test('backend identity and prompt defaults do not fabricate a personal identity', () => {
  const profiles = read('backend/user_profiles.py');
  assert.match(profiles, /персональный ИИ-помощник пользователя/);
  assert.doesNotMatch(profiles, /ходом мыслей/);
  assert.match(read('backend/node_registry.py'), /public_key=""/);
  assert.match(read('backend/origin_api.py'), /"identity": None/);
  assert.match(read('backend/origin_api.py'), /result\["did"\] = None/);
  assert.match(read('backend/agent_self_mod.py'), /AKSI_RESONANCE_DEFAULT_V1/);
  assert.doesNotMatch(read('backend/core/memory.py'), /\b[A-Z][a-z]+\s·\s\d{4}\b/);
});

test('shared resonance seed defaults are project-neutral', () => {
  assert.match(read('frontend/script.js'), /AKSI_RESONANCE_DEFAULT_V1/);
  assert.match(read('aksi-quantum.js'), /AKSI_RESONANCE_DEFAULT_V1/);
  assert.match(read('.env.example'), /RESONANCE_SEED=AKSI_RESONANCE_DEFAULT_V1/);
});

test('historical training report preserves metrics while clearly redacting its seed', () => {
  const report = JSON.parse(read('training-results/latest-report.json'));
  assert.equal(report.parameters.seed, null);
  assert.equal(report.split.seed, null);
  assert.equal(report.metrics.split.seed, null);
  assert.match(report.redaction.reason, /historical run seed/);
  assert.match(report.model.sha256, /^[a-f0-9]{64}$/);
});

test('tracked public defaults contain no owner-specific identity, birth-date, or derived-seed patterns', () => {
  const files = [
    'adia-ref.js',
    'backend/core/memory.py',
    'backend/user_profiles.py',
    'backend/node_registry.py',
    'backend/origin_api.py',
    'backend/agent_self_mod.py',
    'scripts/train_aksi_archive_model.cjs',
    'scripts/test_aksi_archive_theorem_corpus.cjs',
    'training-results/latest-report.json',
    'counterfactual-lab/index.html',
    'neural-lab/index.html',
    'quantum-lab/index.html',
    'aksi-open-training-lab.js',
    'aksi-visible-neural-lab.js',
    'frontend/script.js',
    'aksi-quantum.js',
    '.env.example'
  ];
  const patterns = [
    /\\bBIRTH\\s*=\\s*new Date/i,
    /\\bdateOfBirth\\b|\\bbirth_(?:date|time|place)\\b/i,
    /\\bsovereign-\\d{4}-[a-z]+\\b/i,
    /\\bseed\\s*=\\s*14\\d{6}\\b/i,
    /\\b[A-Z][a-z]+_AKSI_DIMAX_v3_\\d{4}\\b/,
    /\\b[A-Z][a-z]+\\s*[·—]\\s*\\d{4}\\b/
  ];
  for (const path of files) {
    const source = read(path);
    for (const pattern of patterns) assert.doesNotMatch(source, pattern, path + ' must not embed owner-specific defaults');
  }
});
