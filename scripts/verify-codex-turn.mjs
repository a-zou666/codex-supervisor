#!/usr/bin/env node
/**
 * Lightweight objective verification gate for Codex subagent turns.
 * Checks changed code vs. test file ratio, runs an optional exact acceptance
 * command, and tracks resume round counts for session circuit breaking.
 *
 * Exit codes:
 *   0 -> PASS
 *   2 -> REWORK (gate condition failed)
 *   3 -> FRESH_SESSION_REQUIRED (resume round limit exceeded)
 */

import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SESSION_STORE = path.join(os.tmpdir(), 'codex-supervisor-sessions.json');
const TEST_FILE_RE = /(?:^|\/)(?:__tests__|tests?|specs?)(?:\/|$)|\.(?:test|spec)\.[^/]+$|(?:Test|Tests|Spec)\.[^/]+$|_test\.[^/]+$/i;

function printHelp() {
  console.log(`Usage: node scripts/verify-codex-turn.mjs [options]

Options:
  --cwd <path>             Target repository directory (default: current directory)
  --mode <A|B>             A = implement/refactor (strict), B = debug/hotfix/audit (default: A)
  --cmd "<command>"        Optional exact acceptance command to execute and verify
  --max-test-ratio <0..1>  Max allowed ratio of test files among changed files (default: 0.5 in Mode A, off in Mode B)
  --min-code-files <n>     Minimum non-test files required in git status (default: 1 in Mode A, 0 in Mode B)
  --session <id>           Session ID to track rework rounds against --max-rounds
  --max-rounds <n>         Max rounds before requiring a fresh session (default: 3)
  --reset-session <id>     Clear stored round counter for a session ID and exit
  --help                   Show this help message

Exit codes:
  0  PASS
  2  REWORK (acceptance command failed, no non-test changes in Mode A, or test ratio exceeded)
  3  FRESH_SESSION_REQUIRED (session round exceeded --max-rounds; start a clean session)`);
}

function parseArgs(argv) {
  const opts = {
    cwd: process.cwd(),
    mode: 'A',
    cmd: null,
    maxTestRatio: undefined,
    minCodeFiles: undefined,
    session: null,
    maxRounds: 3,
    resetSession: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      return argv[i];
    };

    switch (arg) {
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--cwd':
        opts.cwd = path.resolve(next());
        break;
      case '--mode': {
        const m = next().toUpperCase();
        if (m !== 'A' && m !== 'B') {
          throw new Error(`Invalid --mode "${m}", expected A or B`);
        }
        opts.mode = m;
        break;
      }
      case '--cmd':
        opts.cmd = next();
        break;
      case '--max-test-ratio': {
        const val = Number(next());
        if (Number.isNaN(val) || val < 0 || val > 1) {
          throw new Error('--max-test-ratio must be a number between 0 and 1');
        }
        opts.maxTestRatio = val;
        break;
      }
      case '--min-code-files': {
        const val = Number(next());
        if (!Number.isInteger(val) || val < 0) {
          throw new Error('--min-code-files must be a non-negative integer');
        }
        opts.minCodeFiles = val;
        break;
      }
      case '--session':
        opts.session = next();
        break;
      case '--max-rounds': {
        const val = Number(next());
        if (!Number.isInteger(val) || val < 1) {
          throw new Error('--max-rounds must be a positive integer');
        }
        opts.maxRounds = val;
        break;
      }
      case '--reset-session':
        opts.resetSession = next();
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (opts.maxTestRatio === undefined) {
    opts.maxTestRatio = opts.mode === 'A' ? 0.5 : null;
  }
  if (opts.minCodeFiles === undefined) {
    opts.minCodeFiles = opts.mode === 'A' ? 1 : 0;
  }
  return opts;
}

function readSessions() {
  try {
    if (!fs.existsSync(SESSION_STORE)) return {};
    const raw = fs.readFileSync(SESSION_STORE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSessions(data) {
  fs.writeFileSync(SESSION_STORE, JSON.stringify(data, null, 2), 'utf8');
}

function bumpSessionRound(sessionId) {
  const sessions = readSessions();
  const prev = Number(sessions[sessionId]?.rounds || 0);
  const next = prev + 1;
  sessions[sessionId] = { rounds: next, updatedAt: new Date().toISOString() };
  writeSessions(sessions);
  return next;
}

function inspectGitChanges(cwd) {
  try {
    const raw = execSync('git status --porcelain=v1 -uall', {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const files = raw
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => {
        let p = line.slice(3).trim();
        const arrowIdx = p.indexOf(' -> ');
        if (arrowIdx !== -1) p = p.slice(arrowIdx + 4).trim();
        if (p.startsWith('"') && p.endsWith('"')) p = p.slice(1, -1);
        return p.replace(/\\/g, '/');
      });

    const unique = [...new Set(files)];
    const testFiles = unique.filter((f) => TEST_FILE_RE.test(f));
    const codeFiles = unique.filter((f) => !TEST_FILE_RE.test(f));
    return { gitAvailable: true, totalChanged: unique.length, codeFiles, testFiles };
  } catch (err) {
    return {
      gitAvailable: false,
      error: err instanceof Error ? err.message : String(err),
      totalChanged: 0,
      codeFiles: [],
      testFiles: [],
    };
  }
}

function runAcceptanceCommand(cmd, cwd) {
  const res = spawnSync(cmd, { cwd, shell: true, encoding: 'utf8' });
  return {
    command: cmd,
    exitCode: res.status ?? 1,
    passed: res.status === 0,
    stdoutTail: (res.stdout || '').trim().split(/\r?\n/).slice(-15).join('\n'),
    stderrTail: (res.stderr || '').trim().split(/\r?\n/).slice(-15).join('\n'),
  };
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (opts.resetSession) {
    const sessions = readSessions();
    delete sessions[opts.resetSession];
    writeSessions(sessions);
    console.log(JSON.stringify({ resetSession: opts.resetSession, status: 'CLEARED' }, null, 2));
    process.exit(0);
  }

  const reasons = [];
  let verdict = 'PASS';
  let exitCode = 0;

  let sessionInfo = null;
  if (opts.session) {
    const rounds = bumpSessionRound(opts.session);
    const circuitBreakerOpen = rounds > opts.maxRounds;
    sessionInfo = {
      sessionId: opts.session,
      rounds,
      maxRounds: opts.maxRounds,
      status: circuitBreakerOpen ? 'CIRCUIT_BREAKER_OPEN' : 'OK',
    };
    if (circuitBreakerOpen) {
      verdict = 'FRESH_SESSION_REQUIRED';
      exitCode = 3;
      reasons.push(`Session "${opts.session}" reached round ${rounds} (> max-rounds ${opts.maxRounds}); start a fresh session.`);
    }
  }

  const gitInfo = inspectGitChanges(opts.cwd);
  const testRatio = gitInfo.totalChanged > 0
    ? Number((gitInfo.testFiles.length / gitInfo.totalChanged).toFixed(3))
    : 0;

  if (gitInfo.gitAvailable) {
    if (gitInfo.codeFiles.length < opts.minCodeFiles) {
      reasons.push(`Non-test file count ${gitInfo.codeFiles.length} < min-code-files ${opts.minCodeFiles} (Mode ${opts.mode}).`);
    }
    if (opts.maxTestRatio !== null && gitInfo.totalChanged > 0 && testRatio > opts.maxTestRatio) {
      reasons.push(`Test file ratio ${testRatio} (${gitInfo.testFiles.length}/${gitInfo.totalChanged}) exceeds max-test-ratio ${opts.maxTestRatio}.`);
    }
  }

  let cmdResult = null;
  if (opts.cmd) {
    cmdResult = runAcceptanceCommand(opts.cmd, opts.cwd);
    if (!cmdResult.passed) {
      reasons.push(`Acceptance command exited with ${cmdResult.exitCode}: ${opts.cmd}`);
    }
  }

  if (verdict === 'PASS' && reasons.length > 0) {
    verdict = 'REWORK';
    exitCode = 2;
  }

  const report = {
    verdict,
    mode: opts.mode,
    cwd: opts.cwd,
    session: sessionInfo,
    changes: {
      ...gitInfo,
      testRatio,
      maxTestRatio: opts.maxTestRatio,
      minCodeFiles: opts.minCodeFiles,
    },
    acceptance: cmdResult,
    reasons,
  };

  console.log(JSON.stringify(report, null, 2));
  process.exit(exitCode);
}

main();
