// Review Gate tự động: chạy typecheck / lint / test trong worktree.
import fs from 'node:fs';
import path from 'node:path';
import { run, readProjectConfig } from './git.mjs';
import { config } from './config.mjs';

export function detectChecks(dir, repoRoot = dir) {
  const pc = readProjectConfig(repoRoot);
  if (pc.checks && typeof pc.checks === 'object') return pc.checks;
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { return {}; }
  const pm = fs.existsSync(path.join(dir, 'pnpm-lock.yaml')) ? 'pnpm'
    : fs.existsSync(path.join(dir, 'yarn.lock')) ? 'yarn' : 'npm';
  const s = pkg.scripts || {};
  const out = {};
  for (const [name, cands] of Object.entries({ typecheck: ['typecheck', 'type-check', 'tsc'], lint: ['lint'], test: ['test'] })) {
    const hit = cands.find((c) => s[c] && !/no test specified/.test(s[c]));
    if (hit) out[name] = `${pm} run ${hit}`;
  }
  return out;
}

export async function runChecks(dir, repoRoot, onLog) {
  const checks = detectChecks(dir, repoRoot);
  const results = [];
  for (const [name, cmd] of Object.entries(checks)) {
    if (!cmd) continue;
    onLog?.(`▶ ${name}: ${cmd}`);
    const t0 = Date.now();
    const r = await run(cmd, [], { cwd: dir, shell: true, timeoutMs: (config.checks.timeoutSeconds || 600) * 1000 });
    const output = (r.stdout + '\n' + r.stderr).trim();
    results.push({ name, cmd, ok: r.code === 0, code: r.code, ms: Date.now() - t0, tail: output.slice(-4000) });
    onLog?.(`${r.code === 0 ? '✔' : '✘'} ${name} (exit ${r.code})`);
  }
  return { ranAt: new Date().toISOString(), allPassed: results.every((x) => x.ok), results };
}
