import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BasaMascot } from '../../components/BasaMascot';
import { HeroModel3D } from '../../components/HeroModel3D';
import { HeroPhoto } from '../../components/HeroPhoto';
import { SubtitleBar } from '../../components/SubtitleBar';
import type { EpisodeProps, TimedVoiceLine, VoiceManifest } from '../../types';
import manifestData from './voice-manifest.json';

const manifest = manifestData as VoiceManifest;

function getSceneRange(sceneName: string): { from: number; end: number } {
  const matching = manifest.lines.filter((l) => l.scene === sceneName);
  if (matching.length === 0) return { from: 0, end: 1 };
  const from = matching[0].startFrame;
  const last = matching[matching.length - 1];
  const end = last.startFrame + last.durationInFrames + 8;
  return { from, end };
}

const HEADER_TITLES: Record<string, { label: string; bg: string }> = {
  hook: { label: 'ĐẶT IN 3D QUÀ TẶNG CẦN GÌ?', bg: '#E86A17' },
  'step1-stl': { label: 'BƯỚC 1 · GỬI FILE 3D HOẶC ẢNH MẪU', bg: '#1D4ED8' },
  'step2-size': { label: 'BƯỚC 2 · KÍCH THƯỚC & CHỌN NHỰA', bg: '#0F766E' },
  'step3-color': { label: 'BƯỚC 3 · MÀU SẮC & NGÀY NHẬN', bg: '#B45309' },
  summary: { label: 'TÓM TẮT 3 THỨ CẦN GỬI SHOP', bg: '#1E293B' },
  outro: { label: 'BASA IN3D · TƯ VẤN MIỄN PHÍ', bg: '#1374F6' },
};

export const Clip12QuaTang: React.FC<EpisodeProps> = ({ showSafeZone }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Find active voice line for subtitles & mascot expression
  let activeLine: TimedVoiceLine = manifest.lines[0];
  for (const line of manifest.lines) {
    if (frame >= line.startFrame - 4) {
      activeLine = line;
    }
  }

  const scene = activeLine.scene;
  const header = HEADER_TITLES[scene] || HEADER_TITLES.hook;
  const isOutro = scene === 'outro';

  const rHook = getSceneRange('hook');
  const rStep1 = getSceneRange('step1-stl');
  const rStep2 = getSceneRange('step2-size');
  const rStep3 = getSceneRange('step3-color');
  const rSummary = getSceneRange('summary');
  const rOutro = getSceneRange('outro');

  const outroPop = spring({
    frame: Math.max(0, frame - rOutro.from),
    fps,
    config: { damping: 12, stiffness: 120 },
  });

  return (
    <AbsoluteFill
      style={{
        background: '#F6F2EA',
        fontFamily: '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* Subtle architectural dot/grid background */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(15, 23, 42, 0.08) 2px, transparent 2px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Audio Tracks (auto-timed from VieNeu WAVs — 0 overlaps!) */}
      {manifest.lines.map((line) => (
        <Sequence
          key={line.id}
          from={line.startFrame}
          durationInFrames={line.durationInFrames + 6}
        >
          <Audio src={staticFile(line.audioSrc)} />
        </Sequence>
      ))}

      {/* Main Content Container (Hero-First: NO 0.81x shrink!) */}
      <div
        style={{
          position: 'absolute',
          top: 112,
          left: 60,
          width: 960,
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
        }}
      >
        {/* Top Header Pill */}
        <div
          style={{
            height: 92,
            borderRadius: 24,
            background: header.bg,
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: '0.01em',
            boxShadow: '0 12px 30px rgba(15, 23, 42, 0.18)',
          }}
        >
          {header.label}
        </div>

        {/* GIANT HERO VISUAL / 3D MODEL STAGE: 960 x 1040 px! */}
        <div style={{ width: 960, height: 1040, position: 'relative' }}>
          {/* SCENE 1: HOOK — Full-bleed Real Gift Photo */}
          {frame < rStep1.from && (
            <HeroPhoto
              src="media/clip12/gift-real.jpg"
              topTag="QUÀ IN 3D ĐỘC BẢN"
              topTagColor="#E86A17"
              bottomHeadline="Chưa có máy in 3D vẫn có quà xịn!"
              bottomSub="Chỉ cần gửi shop đúng 3 thông tin đơn giản"
              zoomFrom={1.03}
              zoomTo={1.14}
            />
          )}

          {/* SCENE 2: STEP 1 — LIVE 3D MODEL (STL / 3MF Wireframe <-> Solid in Three.js!) */}
          {frame >= rStep1.from && frame < rStep2.from && (
            <Sequence from={rStep1.from} layout="none">
              <HeroModel3D mode="stl-wireframe" color="#F97316" />
            </Sequence>
          )}

          {/* SCENE 3: STEP 2 — LIVE 3D MODEL + DIMENSIONS & PLA/PETG/TPU */}
          {frame >= rStep2.from && frame < rStep3.from && (
            <Sequence from={rStep2.from} layout="none">
              <HeroModel3D mode="dimension-solid" color="#0EA5E9" />
            </Sequence>
          )}

          {/* SCENE 4: STEP 3 — Full-bleed Custom Painted Gift Photo + Color Swatches */}
          {frame >= rStep3.from && frame < rSummary.from && (
            <Sequence from={rStep3.from} layout="none">
              <HeroPhoto
                src="media/clip12/custom-real.jpg"
                topTag="MÀU SẮC & NGÀY NHẬN"
                topTagColor="#0D9488"
                bottomHeadline="Tự chọn màu nhựa & hoàn thiện sơn mịn"
                bottomSub="Báo trước ngày tặng để BASA IN3D kịp giao đúng hẹn!"
                swatches={[
                  { name: 'Trắng sữa', hex: '#F8FAFC' },
                  { name: 'Cam Bambu', hex: '#F97316' },
                  { name: 'Xanh ngọc', hex: '#14B8A6' },
                  { name: 'Vàng Silk', hex: '#FBBF24' },
                ]}
              />
            </Sequence>
          )}

          {/* SCENE 5: SUMMARY — Giant 3-Row High-Contrast Cheat Sheet */}
          {frame >= rSummary.from && frame < rOutro.from && (
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 36,
                background: '#0F172A',
                padding: '44px 40px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 24px 64px rgba(15, 23, 42, 0.35)',
              }}
            >
              {[
                {
                  num: '01',
                  title: 'FILE 3D HOẶC ẢNH MẪU',
                  desc: 'File .STL / .3MF · link MakerWorld · hoặc ảnh ý tưởng',
                  accent: '#38BDF8',
                },
                {
                  num: '02',
                  title: 'KÍCH THƯỚC & CÔNG NĂNG',
                  desc: 'Trưng bày chọn PLA · ngoài nắng / chịu lực chọn PETG',
                  accent: '#22C55E',
                },
                {
                  num: '03',
                  title: 'MÀU SẮC & NGÀY CẦN NHẬN',
                  desc: 'Chốt màu nhựa yêu thích & hẹn ngày nhận quà đúng dịp',
                  accent: '#F97316',
                },
              ].map((item, idx) => {
                const delay = idx * 14;
                const p = interpolate(
                  frame - rSummary.from,
                  [delay, delay + 14],
                  [0, 1],
                  { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
                );
                return (
                  <div
                    key={item.num}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 28,
                      background: '#1E293B',
                      border: `4px solid ${item.accent}`,
                      borderRadius: 28,
                      padding: '32px 32px',
                      transform: `translateY(${(1 - p) * 32}px)`,
                      opacity: p,
                    }}
                  >
                    <div
                      style={{
                        width: 112,
                        height: 112,
                        borderRadius: 24,
                        background: item.accent,
                        color: '#0F172A',
                        fontSize: 48,
                        fontWeight: 900,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {item.num}
                    </div>
                    <div>
                      <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: 28, fontWeight: 600, color: '#CBD5E1', marginTop: 8 }}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* SCENE 6: OUTRO — Big Centered BASA Mascot + Call to Action */}
          {isOutro && (
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 36,
                background: 'radial-gradient(circle at 50% 48%, #EFF6FF 0%, #DBEAFE 100%)',
                border: '6px solid #38B6FF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 28,
                padding: 40,
                transform: `scale(${interpolate(outroPop, [0, 1], [0.85, 1])})`,
              }}
            >
              <div
                style={{
                  background: '#F59E0B',
                  color: '#0F172A',
                  padding: '16px 38px',
                  borderRadius: 20,
                  fontSize: 44,
                  fontWeight: 900,
                }}
              >
                Lưu lại khi cần đặt quà!
              </div>
              <BasaMascot emotion="wink" size={440} showSign />
              <div style={{ fontSize: 40, fontWeight: 900, color: '#0F172A', textAlign: 'center' }}>
                Nhắn <span style={{ color: '#1374F6' }}>BASA IN3D</span> tư vấn miễn phí nhé!
              </div>
            </div>
          )}
        </div>

        {/* Subtitle + Mini BASA Host Row (Hidden during big Outro) */}
        {!isOutro && (
          <SubtitleBar text={activeLine.subtitle} emotion={activeLine.emotion} />
        )}
      </div>

      {/* Optional TikTok / Reels Safe Zone Overlay (toggle right in Remotion Studio!) */}
      {showSafeZone && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 112, background: 'rgba(239,68,68,0.18)', borderBottom: '2px dashed #EF4444' }} />
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 350, background: 'rgba(239,68,68,0.18)', borderTop: '2px dashed #EF4444' }} />
          <div style={{ position: 'absolute', top: 112, bottom: 350, right: 0, width: 120, background: 'rgba(239,68,68,0.14)', borderLeft: '2px dashed #EF4444' }} />
        </div>
      )}
    </AbsoluteFill>
  );
};
