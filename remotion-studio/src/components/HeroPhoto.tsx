import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';

interface HeroPhotoProps {
  src: string;
  topTag?: string;
  topTagColor?: string;
  bottomHeadline?: string;
  bottomSub?: string;
  swatches?: { name: string; hex: string }[];
  zoomFrom?: number;
  zoomTo?: number;
}

/**
 * Full-bleed 960x1040 Hero Photo stage with smooth Ken Burns motion and crisp floating callouts.
 */
export const HeroPhoto: React.FC<HeroPhotoProps> = ({
  src,
  topTag,
  topTagColor = '#F97316',
  bottomHeadline,
  bottomSub,
  swatches,
  zoomFrom = 1.02,
  zoomTo = 1.12,
}) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 150], [zoomFrom, zoomTo], {
    extrapolateRight: 'clamp',
  });
  const fade = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        borderRadius: 36,
        overflow: 'hidden',
        background: '#0F172A',
        boxShadow: '0 24px 64px rgba(15, 23, 42, 0.28)',
        opacity: fade,
      }}
    >
      <Img
        src={staticFile(src)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale})`,
        }}
      />

      {/* Crisp bottom scrim for readability */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0) 40%, rgba(15,23,42,0.86) 100%)',
        }}
      />

      {topTag && (
        <div
          style={{
            position: 'absolute',
            top: 32,
            left: 32,
            background: topTagColor,
            color: '#FFFFFF',
            padding: '12px 26px',
            borderRadius: 16,
            fontSize: 30,
            fontWeight: 900,
            boxShadow: '0 10px 24px rgba(0,0,0,0.28)',
          }}
        >
          {topTag}
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          bottom: 36,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {swatches && swatches.length > 0 && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {swatches.map((sw) => (
              <div
                key={sw.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: 'rgba(15, 23, 42, 0.86)',
                  border: '2px solid rgba(255,255,255,0.22)',
                  padding: '10px 18px',
                  borderRadius: 999,
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: sw.hex,
                    border: '2px solid #FFFFFF',
                  }}
                />
                <span style={{ color: '#FFFFFF', fontSize: 24, fontWeight: 800 }}>{sw.name}</span>
              </div>
            ))}
          </div>
        )}

        {bottomHeadline && (
          <div
            style={{
              color: '#FFFFFF',
              fontSize: 44,
              fontWeight: 900,
              lineHeight: 1.18,
              textShadow: '0 4px 18px rgba(0,0,0,0.5)',
            }}
          >
            {bottomHeadline}
          </div>
        )}
        {bottomSub && (
          <div
            style={{
              color: '#FDE68A',
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            {bottomSub}
          </div>
        )}
      </div>
    </div>
  );
};
