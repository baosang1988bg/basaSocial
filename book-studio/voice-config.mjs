// Quản lý cấu hình API key & tuỳ chọn giọng đọc cục bộ (books/voice-settings.local.json — bị gitignore).
import fs from 'node:fs';
import path from 'node:path';
import { getBooksDir } from '../books/store.mjs';

function settingsPath(baseDir = getBooksDir()) {
  return path.join(baseDir, 'voice-settings.local.json');
}

export function loadVoiceSettings(baseDir = getBooksDir()) {
  const f = settingsPath(baseDir);
  let raw = {};
  if (fs.existsSync(f)) {
    try {
      raw = JSON.parse(fs.readFileSync(f, 'utf8')) || {};
    } catch {
      raw = {};
    }
  }
  return {
    elevenlabsApiKey: raw.elevenlabsApiKey || process.env.ELEVENLABS_API_KEY || '',
    elevenlabsVoiceId: raw.elevenlabsVoiceId || '21m00Tcm4TlvDq8ikWAM', // Rachel (Multilingual v2)
    elevenlabsModelId: raw.elevenlabsModelId || 'eleven_multilingual_v2',
    geminiApiKey: raw.geminiApiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
    geminiVoiceName: raw.geminiVoiceName || 'Kore',
    geminiStylePrompt:
      raw.geminiStylePrompt || 'Đọc tiếng Việt trầm ấm, tự nhiên, ngắt nghỉ rõ ràng như người kể chuyện sách hay:',
    imageProvider: raw.imageProvider || 'pollinations',
    defaultVisualCombo: raw.defaultVisualCombo || 'auto-smart',
    defaultLayoutMode: raw.defaultLayoutMode || 'visual-focus',
    defaultVisualStyle: raw.defaultVisualStyle || 'ink-watercolor',
  };
}

export function getPublicVoiceSettings(baseDir = getBooksDir()) {
  const s = loadVoiceSettings(baseDir);
  return {
    hasElevenlabsKey: Boolean(s.elevenlabsApiKey),
    elevenlabsVoiceId: s.elevenlabsVoiceId,
    elevenlabsModelId: s.elevenlabsModelId,
    hasGeminiKey: Boolean(s.geminiApiKey),
    geminiVoiceName: s.geminiVoiceName,
    geminiStylePrompt: s.geminiStylePrompt,
    imageProvider: s.imageProvider,
    defaultVisualCombo: s.defaultVisualCombo,
    defaultLayoutMode: s.defaultLayoutMode,
    defaultVisualStyle: s.defaultVisualStyle,
  };
}

export function saveVoiceSettings(patch = {}, baseDir = getBooksDir()) {
  const f = settingsPath(baseDir);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  let cur = {};
  if (fs.existsSync(f)) {
    try {
      cur = JSON.parse(fs.readFileSync(f, 'utf8')) || {};
    } catch {
      cur = {};
    }
  }
  const next = { ...cur };
  if (typeof patch.elevenlabsApiKey === 'string' && patch.elevenlabsApiKey.trim()) {
    next.elevenlabsApiKey = patch.elevenlabsApiKey.trim();
  } else if (patch.clearElevenlabsKey) {
    delete next.elevenlabsApiKey;
  }
  if (typeof patch.elevenlabsVoiceId === 'string' && patch.elevenlabsVoiceId.trim()) {
    next.elevenlabsVoiceId = patch.elevenlabsVoiceId.trim();
  }
  if (typeof patch.elevenlabsModelId === 'string' && patch.elevenlabsModelId.trim()) {
    next.elevenlabsModelId = patch.elevenlabsModelId.trim();
  }
  if (typeof patch.geminiApiKey === 'string' && patch.geminiApiKey.trim()) {
    next.geminiApiKey = patch.geminiApiKey.trim();
  } else if (patch.clearGeminiKey) {
    delete next.geminiApiKey;
  }
  if (typeof patch.geminiVoiceName === 'string' && patch.geminiVoiceName.trim()) {
    next.geminiVoiceName = patch.geminiVoiceName.trim();
  }
  if (typeof patch.geminiStylePrompt === 'string') {
    next.geminiStylePrompt = patch.geminiStylePrompt.trim();
  }
  if (typeof patch.imageProvider === 'string' && ['pollinations', 'gemini'].includes(patch.imageProvider)) {
    next.imageProvider = patch.imageProvider;
  }
  if (typeof patch.defaultVisualCombo === 'string' && patch.defaultVisualCombo.trim()) {
    next.defaultVisualCombo = patch.defaultVisualCombo.trim();
  }
  if (typeof patch.defaultLayoutMode === 'string' && patch.defaultLayoutMode.trim()) {
    next.defaultLayoutMode = patch.defaultLayoutMode.trim();
  }
  if (typeof patch.defaultVisualStyle === 'string' && patch.defaultVisualStyle.trim()) {
    next.defaultVisualStyle = patch.defaultVisualStyle.trim();
  }

  fs.writeFileSync(f, JSON.stringify(next, null, 2) + '\n', 'utf8');
  return getPublicVoiceSettings(baseDir);
}
