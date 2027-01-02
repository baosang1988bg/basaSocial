#!/usr/bin/env node
/**
 * BaSaSocial Hub — Single-command launcher for all local studios.
 * Starts:
 *   1. BaSaSocial Hub (book-studio + BASA3D + Real Video + Channels) -> http://127.0.0.1:7799
 *   2. Trend Radar                                                   -> http://127.0.0.1:7800 (embedded in Hub)
 *   3. Remotion 3D Code Studio                                       -> http://localhost:3100  (embedded in Hub)
 *
 * Usage: npm run hub
 */
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const HUB_PORT = Number(process.env.BOOK_STUDIO_PORT) || 7799;
const TREND_PORT = Number(process.env.TREND_RADAR_PORT) || 7800;
const REMOTION_PORT = Number(process.env.REMOTION_STUDIO_PORT) || 3100;

function isPortOpen(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const sock = net.createConnection({ port, host });
    const done = (ok) => {
      sock.destroy();
      resolve(ok);
    };
    sock.setTimeout(350);
    sock.once('connect', () => done(true));
    sock.once('timeout', () => done(false));
    sock.once('error', () => done(false));
  });
}

const children = [];
let shuttingDown = false;

function startService({ name, cmd, args, cwd, env = {} }) {
  const child = spawn(cmd, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.push(child);

  const prefix = `[${name}]`;
  child.stdout?.on('data', (d) => {
    const txt = String(d).trimEnd();
    if (txt) console.log(`${prefix} ${txt.replace(/\n/g, `\n${prefix} `)}`);
  });
  child.stderr?.on('data', (d) => {
    const txt = String(d).trimEnd();
    if (txt) console.error(`${prefix} ${txt.replace(/\n/g, `\n${prefix} `)}`);
  });
  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.log(`${prefix} exited (code=${code}, signal=${signal})`);
    }
  });
  return child;
}

function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nStopping BaSaSocial Hub services...');
  for (const child of children) {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
  setTimeout(() => process.exit(0), 600);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

async function main() {
  console.log('======================================================');
  console.log('  BaSaSocial Hub — All-in-One Local Studio Launcher');
  console.log('======================================================');

  if (await isPortOpen(HUB_PORT)) {
    console.log(`[hub] Port ${HUB_PORT} already running.`);
  } else {
    startService({
      name: 'hub',
      cmd: process.execPath,
      args: [path.join(ROOT, 'book-studio', 'server.mjs')],
      cwd: ROOT,
      env: {
        BOOK_STUDIO_PORT: String(HUB_PORT),
        TREND_RADAR_PORT: String(TREND_PORT),
        REMOTION_STUDIO_PORT: String(REMOTION_PORT),
      },
    });
  }

  if (await isPortOpen(TREND_PORT)) {
    console.log(`[trend] Port ${TREND_PORT} already running.`);
  } else {
    startService({
      name: 'trend',
      cmd: process.execPath,
      args: [path.join(ROOT, 'trend-radar', 'server.mjs')],
      cwd: ROOT,
      env: { TREND_RADAR_PORT: String(TREND_PORT) },
    });
  }

  const remotionDir = path.join(ROOT, 'remotion-studio');
  if (fs.existsSync(path.join(remotionDir, 'node_modules'))) {
    if (await isPortOpen(REMOTION_PORT)) {
      console.log(`[3d-studio] Port ${REMOTION_PORT} already running.`);
    } else {
      const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
      startService({
        name: '3d-studio',
        cmd: npmCmd,
        args: ['run', 'studio'],
        cwd: remotionDir,
      });
    }
  } else {
    console.log('[3d-studio] Skipped (run `cd remotion-studio && npm install` to enable).');
  }

  console.log('');
  console.log(`  👉 Mở 1 trang duy nhất: http://127.0.0.1:${HUB_PORT}`);
  console.log(`     • Tab Studio (150 Sách · BASA3D · Video Thật · Kênh khác)`);
  console.log(`     • Tab 3D Code Studio (nhúng http://localhost:${REMOTION_PORT})`);
  console.log(`     • Tab Trend Radar    (nhúng http://127.0.0.1:${TREND_PORT})`);
  console.log('======================================================');
}

main();
