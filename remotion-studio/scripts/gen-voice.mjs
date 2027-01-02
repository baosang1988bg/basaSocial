#!/usr/bin/env node
/**
 * Synthesizes all voice lines for a Remotion episode using the repo's local VieNeu (.venv-tts),
 * measures exact WAV duration with ffprobe, normalizes loudness (-14 LUFS), and writes
 * `src/episodes/<slug>/voice-manifest.json` with exact startFrame / durationInFrames (0 overlaps!).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STUDIO_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(STUDIO_ROOT, '..');
const PYTHON = path.join(REPO_ROOT, '.venv-tts', 'bin', 'python');
const VIENEU_SCRIPT = path.join(REPO_ROOT, 'book-studio', 'vieneu-batch.py');

const slug = process.argv[2] || 'clip-12-qua-tang';
const scriptPath = path.join(STUDIO_ROOT, 'src', 'episodes', slug, 'script.json');
const outAudioDir = path.join(STUDIO_ROOT, 'public', 'audio', slug);
const manifestPath = path.join(STUDIO_ROOT, 'src', 'episodes', slug, 'voice-manifest.json');

const FPS = 30;
const GAP_S = 0.28; // clean breathing gap between lines

const script = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
fs.mkdirSync(outAudioDir, { recursive: true });

const jobs = script.lines.map((line, idx) => {
  const rawPath = path.join(outAudioDir, `line-${String(idx).padStart(2, '0')}-raw.wav`);
  return {
    text: line.say || line.text,
    voice: script.speaker || 'Hải Đăng',
    out: rawPath,
  };
});

const tmpJobsPath = path.join(outAudioDir, '_vieneu_jobs.json');
fs.writeFileSync(tmpJobsPath, JSON.stringify(jobs, null, 2), 'utf8');

console.log(`Synthesizing ${jobs.length} lines with VieNeu (${script.speaker})...`);
execFileSync(PYTHON, [VIENEU_SCRIPT, tmpJobsPath], { stdio: 'inherit' });
fs.unlinkSync(tmpJobsPath);

let cursorS = 0.25;
const timedLines = [];

for (let idx = 0; idx < script.lines.length; idx++) {
  const line = script.lines[idx];
  const rawWav = path.join(outAudioDir, `line-${String(idx).padStart(2, '0')}-raw.wav`);
  const normMp3 = path.join(outAudioDir, `line-${String(idx).padStart(2, '0')}.mp3`);

  // Trim trailing silence gently & normalize to -14 LUFS
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i', rawWav,
      '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
      '-ar', '44100',
      '-b:a', '192k',
      normMp3,
    ],
    { stdio: 'pipe' }
  );
  fs.unlinkSync(rawWav);

  const durStr = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', normMp3],
    { encoding: 'utf8' }
  ).trim();
  const durationS = Math.max(0.5, Number(durStr) || 2.0);
  const startS = Number(cursorS.toFixed(3));
  const endS = Number((startS + durationS).toFixed(3));

  timedLines.push({
    id: line.id,
    scene: line.scene,
    emotion: line.emotion || 'happy',
    text: line.text,
    subtitle: line.subtitle || line.text,
    audioSrc: `audio/${slug}/line-${String(idx).padStart(2, '0')}.mp3`,
    startS,
    durationS: Number(durationS.toFixed(3)),
    endS,
    startFrame: Math.round(startS * FPS),
    durationInFrames: Math.ceil(durationS * FPS),
  });

  cursorS = endS + (line.gapAfterS ?? GAP_S);
}

const totalDurationS = Number((cursorS + 0.6).toFixed(2));
const totalFrames = Math.ceil(totalDurationS * FPS);

const manifest = {
  slug,
  speaker: script.speaker,
  fps: FPS,
  totalDurationS,
  totalFrames,
  lines: timedLines,
};

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
console.log(`Wrote ${manifestPath} (${timedLines.length} lines, ${totalDurationS}s / ${totalFrames} frames)`);
