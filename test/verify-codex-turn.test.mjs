import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = path.resolve(__dirname, '..', 'scripts', 'verify-codex-turn.mjs');

function createTempRepo(initialFiles = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-sup-test-'));
  execFileSync('git', ['init', '-b', 'main'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'CI Tester'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'ci@example.com'], { cwd: dir, stdio: 'pipe' });

  for (const [relPath, content] of Object.entries(initialFiles)) {
    writeRepoFile(dir, relPath, content);
  }
  execFileSync('git', ['add', '.'], { cwd: dir, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'chore: initial baseline'], { cwd: dir, stdio: 'pipe' });
  return dir;
}

function writeRepoFile(dir, relPath, content) {
  const fullPath = path.join(dir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function runGate(args, cwd) {
  const res = spawnSync(process.execPath, [SCRIPT_PATH, '--cwd', cwd, ...args], {
    encoding: 'utf8',
    stdio: 'pipe',
  });
  const json = JSON.parse(res.stdout);
  return { exitCode: res.status, json, stderr: res.stderr };
}

function resetSession(sessionId, cwd) {
  spawnSync(process.execPath, [SCRIPT_PATH, '--cwd', cwd, '--reset-session', sessionId], {
    encoding: 'utf8',
    stdio: 'pipe',
  });
}

test('Mode A returns PASS (exit 0) for balanced code + test changes and passing cmd', () => {
  const repo = createTempRepo({
    'src/app.js': 'export const add = (a, b) => a + b;\n',
    'test/app.test.js': 'import assert from "node:assert/strict";\n',
  });
  try {
    writeRepoFile(repo, 'src/app.js', 'export const add = (a, b) => Number(a) + Number(b);\n');
    writeRepoFile(repo, 'test/app.test.js', 'import assert from "node:assert/strict";\nassert.ok(true);\n');

    const { exitCode, json } = runGate(
      ['--mode', 'A', '--touched-files', 'src/app.js,test/app.test.js', '--cmd', 'node -e "process.exit(0)"'],
      repo,
    );
    assert.equal(exitCode, 0);
    assert.equal(json.verdict, 'PASS');
    assert.equal(json.changes.testRatio, 0.5);
    assert.deepEqual(json.changes.codeFiles, ['src/app.js']);
    assert.equal(json.acceptance.passed, true);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('Mode A returns REWORK (exit 2) when only test files are changed', () => {
  const repo = createTempRepo({
    'src/app.js': 'export const ok = true;\n',
  });
  try {
    writeRepoFile(repo, 'test/only.test.js', 'export const t = 1;\n');

    const { exitCode, json } = runGate(['--mode', 'A'], repo);
    assert.equal(exitCode, 2);
    assert.equal(json.verdict, 'REWORK');
    assert.equal(json.changes.codeFiles.length, 0);
    assert.equal(json.changes.testRatio, 1);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('--touched-files isolates current turn from pre-existing dirty workspace files', () => {
  const repo = createTempRepo({
    'src/dirty-old.js': 'export const v = 1;\n',
    'test/only.test.js': 'export const t = 1;\n',
  });
  try {
    // Dirty uncommitted code change present BEFORE Codex ran
    writeRepoFile(repo, 'src/dirty-old.js', 'export const v = 2;\n');
    // Codex only touched a test file in this turn
    writeRepoFile(repo, 'test/only.test.js', 'export const t = 2;\n');

    const { exitCode, json } = runGate(
      ['--mode', 'A', '--touched-files', 'test/only.test.js'],
      repo,
    );
    assert.equal(exitCode, 2);
    assert.equal(json.verdict, 'REWORK');
    assert.equal(json.changes.source, 'touched-files');
    assert.deepEqual(json.changes.codeFiles, []);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('--forbid-pattern catches hidden try-catch in both modified diffs and new untracked files without matching untouched lines', () => {
  const repo = createTempRepo({
    'src/existing.js': 'export function untouched() { try { return 1; } catch { return 0; } }\nexport const x = 1;\n',
  });
  try {
    // Modify only line 2 (must NOT trigger on untouched line 1)
    writeRepoFile(
      repo,
      'src/existing.js',
      'export function untouched() { try { return 1; } catch { return 0; } }\nexport const x = 2;\n',
    );
    const cleanMod = runGate(
      ['--mode', 'A', '--touched-files', 'src/existing.js', '--forbid-pattern', 'try\\s*\\{'],
      repo,
    );
    assert.equal(cleanMod.exitCode, 0);
    assert.equal(cleanMod.json.forbiddenMatches.length, 0);

    // Add hidden try-catch wrapper in a brand-new untracked file
    writeRepoFile(
      repo,
      'src/pricing.js',
      'export function readSafe(fn) {\n  try {\n    return fn();\n  } catch {\n    return 0;\n  }\n}\n',
    );
    const caughtNew = runGate(
      ['--mode', 'A', '--touched-files', 'src/existing.js,src/pricing.js', '--forbid-pattern', 'try\\s*\\{'],
      repo,
    );
    assert.equal(caughtNew.exitCode, 2);
    assert.equal(caughtNew.json.verdict, 'REWORK');
    assert.equal(caughtNew.json.forbiddenMatches[0].file, 'src/pricing.js');
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('Mode B --read-only passes on 0 touched files and blocks any modified file', () => {
  const repo = createTempRepo({
    'src/audit.js': 'export const a = 1;\n',
  });
  try {
    const cleanAudit = runGate(['--mode', 'B', '--read-only', '--touched-files', ''], repo);
    assert.equal(cleanAudit.exitCode, 0);
    assert.equal(cleanAudit.json.verdict, 'PASS');
    assert.equal(cleanAudit.json.readOnly, true);

    writeRepoFile(repo, 'src/audit.js', 'export const a = 2;\n');
    const dirtyAudit = runGate(['--mode', 'B', '--read-only', '--touched-files', 'src/audit.js'], repo);
    assert.equal(dirtyAudit.exitCode, 2);
    assert.equal(dirtyAudit.json.verdict, 'REWORK');
    assert.match(dirtyAudit.json.reasons[0], /Read-only mode violated/);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('circuit breaker trips immediately on failing final round (exit 3) but allows passing final round (exit 0)', () => {
  const repo = createTempRepo({
    'src/app.js': 'export const ok = true;\n',
  });
  const failSess = `ci-fail-${Date.now()}`;
  const passSess = `ci-pass-${Date.now()}`;
  try {
    writeRepoFile(repo, 'test/a.test.js', 'export const t = 1;\n');

    // Failing on round 1 with max-rounds 2 -> REWORK (exit 2)
    const r1 = runGate(
      ['--mode', 'A', '--touched-files', 'test/a.test.js', '--session', failSess, '--max-rounds', '2'],
      repo,
    );
    assert.equal(r1.exitCode, 2);
    assert.equal(r1.json.verdict, 'REWORK');

    // Failing again on round 2 (>= max-rounds 2) -> FRESH_SESSION_REQUIRED (exit 3) without wasting round 3
    const r2 = runGate(
      ['--mode', 'A', '--touched-files', 'test/a.test.js', '--session', failSess, '--max-rounds', '2'],
      repo,
    );
    assert.equal(r2.exitCode, 3);
    assert.equal(r2.json.verdict, 'FRESH_SESSION_REQUIRED');
    assert.equal(r2.json.session.status, 'CIRCUIT_BREAKER_OPEN');

    // Passing on the final allowed round (round 2) -> PASS (exit 0)
    const p1 = runGate(
      ['--mode', 'A', '--touched-files', 'test/a.test.js', '--session', passSess, '--max-rounds', '2'],
      repo,
    );
    assert.equal(p1.exitCode, 2);

    writeRepoFile(repo, 'src/app.js', 'export const ok = false;\n');
    const p2 = runGate(
      ['--mode', 'A', '--touched-files', 'src/app.js,test/a.test.js', '--session', passSess, '--max-rounds', '2'],
      repo,
    );
    assert.equal(p2.exitCode, 0);
    assert.equal(p2.json.verdict, 'PASS');
    assert.equal(p2.json.session.status, 'OK');
  } finally {
    resetSession(failSess, repo);
    resetSession(passSess, repo);
    fs.rmSync(repo, { recursive: true, force: true });
  }
});

test('failing acceptance --cmd triggers REWORK (exit 2)', () => {
  const repo = createTempRepo({
    'src/app.js': 'export const ok = true;\n',
  });
  try {
    writeRepoFile(repo, 'src/app.js', 'export const ok = false;\n');
    const res = runGate(
      ['--mode', 'A', '--touched-files', 'src/app.js', '--cmd', 'node -e "process.exit(1)"'],
      repo,
    );
    assert.equal(res.exitCode, 2);
    assert.equal(res.json.verdict, 'REWORK');
    assert.equal(res.json.acceptance.passed, false);
    assert.equal(res.json.acceptance.exitCode, 1);
  } finally {
    fs.rmSync(repo, { recursive: true, force: true });
  }
});
