#!/usr/bin/env node
/**
 * Lightweight objective verification gate for Codex subagent turns (v2.2).
 * Checks changed code vs. test file ratio (preferring --touched-files over
 * full git status), enforces --read-only when requested, scans added lines for
 * --forbid-pattern violations (e.g. hidden try-catch wrappers), runs an
 * optional exact acceptance command, and trips session circuit breaker only on
 * failing rounds.
 *
 * Exit codes:
 *   0 -> PASS
 *   2 -> REWORK (gate condition failed, rounds < max-rounds)
 *   3 -> FRESH_SESSION_REQUIRED (gate failed and rounds >= max-rounds)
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
  --touched-files <csv>    Comma-separated files touched in THIS turn (skips full git status; pass "" for 0 files)
  --read-only              Fail if any file was touched/changed (ideal for read-only audits)
  --forbid-pattern <regex> Fail if added/new non-test code lines match <regex> (repeatable)
  --cmd "<command>"        Optional exact acceptance command to execute and verify
  --max-test-ratio <0..1>  Max allowed ratio of test files among changed files (default: 0.5 in Mode A, off in Mode B/--read-only)
  --min-code-files <n>     Minimum non-test files required (default: 1 in Mode A, 0 in Mode B/--read-only)
  --session <id>           Session ID to track rework rounds against --max-rounds
  --max-rounds <n>         Fail threshold for triggering FRESH_SESSION_REQUIRED (default: 3)
  --reset-session <id>     Clear stored round counter for a session ID and exit
  --help                   Show this help message

Exit codes:
  0  PASS (including passing on the final allowed round)
  2  REWORK (gate condition failed before reaching --max-rounds)
  3  FRESH_SESSION_REQUIRED (gate failed with rounds >= --max-rounds; start a clean session)`);
}

function parseArgs(argv) {
  const opts = {
    cwd: process.cwd(),
    mode: 'A',
    touchedFiles: null,
    readOnly: false,
    forbidPatterns: [],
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
      case '--touched-files': {
        const items = next()
          .split(',')
          .map((item) => item.trim().replace(/\\/g, '/'))
          .filter((item) => item.length > 0);
        opts.touchedFiles = [...new Set([...(opts.touchedFiles ?? []), ...items])];
        break;
      }
      case '--read-only':
        opts.readOnly = true;
        break;
      case '--forbid-pattern': {
        const raw = next();
        try {
          opts.forbidPatterns.push({ raw, regex: new RegExp(raw) });
        } catch (err) {
          throw new Error(`Invalid regex for --forbid-pattern "${raw}": ${err instanceof Error ? err.message : String(err)}`);
        }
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
    opts.maxTestRatio = opts.mode === 'A' && !opts.readOnly ? 0.5 : null;
  }
  if (opts.minCodeFiles === undefined) {
    opts.minCodeFiles = opts.mode === 'A' && !opts.readOnly ? 1 : 0;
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

function classifyFiles(files, source, extra = {}) {
  const unique = [...new Set(files)];
  const testFiles = unique.filter((f) => TEST_FILE_RE.test(f));
  const codeFiles = unique.filter((f) => !TEST_FILE_RE.test(f));
  return {
    source,
    ...extra,
    totalChanged: unique.length,
    codeFiles,
    testFiles,
  };
}

function inspectChanges(opts) {
  if (opts.touchedFiles !== null) {
    return classifyFiles(opts.touchedFiles, 'touched-files', { gitAvailable: true });
  }

  try {
    const raw = execSync('git status --porcelain=v1 -uall', {
      cwd: opts.cwd,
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

    return classifyFiles(files, 'git-status', { gitAvailable: true });
  } catch (err) {
    return {
      source: 'git-status',
      gitAvailable: false,
      error: err instanceof Error ? err.message : String(err),
      totalChanged: 0,
      codeFiles: [],
      testFiles: [],
    };
  }
}

function getAddedLinesForFile(cwd, relPath, gitAvailable) {
  const fullPath = path.resolve(cwd, relPath);
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    return [];
  }

  if (gitAvailable) {
    const trackedRes = spawnSync('git', ['ls-files', '--', relPath], {
      cwd,
      encoding: 'utf8',
    });
    const isTracked = trackedRes.status === 0 && trackedRes.stdout.trim().length > 0;
    if (isTracked) {
      const diffRes = spawnSync('git', ['diff', '--unified=0', 'HEAD', '--', relPath], {
        cwd,
        encoding: 'utf8',
      });
      if (diffRes.status === 0) {
        return diffRes.stdout
          .split(/\r?\n/)
          .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
          .map((line) => line.slice(1));
      }
    }
  }

  return fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
}

function scanForbiddenPatterns(cwd, codeFiles, patterns, gitAvailable) {
  if (patterns.length === 0 || codeFiles.length === 0) {
    return [];
  }

  const matches = [];
  for (const file of codeFiles) {
    const lines = getAddedLinesForFile(cwd, file, gitAvailable);
    for (const { raw, regex } of patterns) {
      const hit = lines.find((line) => regex.test(line));
      if (hit !== undefined) {
        matches.push({
          file,
          pattern: raw,
          sample: hit.trim().slice(0, 120),
        });
      }
    }
  }
  return matches;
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
  const changeInfo = inspectChanges(opts);
  const testRatio = changeInfo.totalChanged > 0
    ? Number((changeInfo.testFiles.length / changeInfo.totalChanged).toFixed(3))
    : 0;

  if (changeInfo.source === 'touched-files' || changeInfo.gitAvailable) {
    if (opts.readOnly && changeInfo.totalChanged > 0) {
      const allFiles = [...changeInfo.codeFiles, ...changeInfo.testFiles];
      reasons.push(`Read-only mode violated: ${changeInfo.totalChanged} file(s) changed (${allFiles.join(', ')}).`);
    }
    if (changeInfo.codeFiles.length < opts.minCodeFiles) {
      reasons.push(`Non-test file count ${changeInfo.codeFiles.length} < min-code-files ${opts.minCodeFiles} (Mode ${opts.mode}).`);
    }
    if (opts.maxTestRatio !== null && changeInfo.totalChanged > 0 && testRatio > opts.maxTestRatio) {
      reasons.push(`Test file ratio ${testRatio} (${changeInfo.testFiles.length}/${changeInfo.totalChanged}) exceeds max-test-ratio ${opts.maxTestRatio}.`);
    }
  }

  const forbiddenMatches = scanForbiddenPatterns(
    opts.cwd,
    changeInfo.codeFiles,
    opts.forbidPatterns,
    changeInfo.gitAvailable,
  );
  for (const m of forbiddenMatches) {
    reasons.push(`Forbidden pattern /${m.pattern}/ matched in ${m.file}: ${m.sample}`);
  }

  let cmdResult = null;
  if (opts.cmd) {
    cmdResult = runAcceptanceCommand(opts.cmd, opts.cwd);
    if (!cmdResult.passed) {
      reasons.push(`Acceptance command exited with ${cmdResult.exitCode}: ${opts.cmd}`);
    }
  }

  let sessionInfo = null;
  let verdict = 'PASS';
  let exitCode = 0;

  if (opts.session) {
    const rounds = bumpSessionRound(opts.session);
    sessionInfo = {
      sessionId: opts.session,
      rounds,
      maxRounds: opts.maxRounds,
      status: 'OK',
    };

    if (reasons.length > 0) {
      if (rounds >= opts.maxRounds) {
        sessionInfo.status = 'CIRCUIT_BREAKER_OPEN';
        verdict = 'FRESH_SESSION_REQUIRED';
        exitCode = 3;
        reasons.push(`Session "${opts.session}" failed on round ${rounds} (>= max-rounds ${opts.maxRounds}); start a fresh session.`);
      } else {
        verdict = 'REWORK';
        exitCode = 2;
      }
    }
  } else if (reasons.length > 0) {
    verdict = 'REWORK';
    exitCode = 2;
  }

  const report = {
    verdict,
    mode: opts.mode,
    readOnly: opts.readOnly,
    cwd: opts.cwd,
    session: sessionInfo,
    changes: {
      ...changeInfo,
      testRatio,
      maxTestRatio: opts.maxTestRatio,
      minCodeFiles: opts.minCodeFiles,
    },
    forbiddenMatches,
    acceptance: cmdResult,
    reasons,
  };

  console.log(JSON.stringify(report, null, 2));
  process.exit(exitCode);
}

main();
