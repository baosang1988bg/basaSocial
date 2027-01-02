import React from 'react';
import { BasaMascot } from './BasaMascot';
import type { MascotEmotion } from '../types';

interface SubtitleBarProps {
  text: string;
  emotion: MascotEmotion;
  accentColor?: string;
}

export const SubtitleBar: React.FC<SubtitleBarProps> = ({
  text,
  emotion,
  accentColor = '#FDE68A',
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        width: 960,
        minHeight: 148,
      }}
    >
      {/* Compact Mini BASA Mascot Host on bottom-left */}
      <div
        style={{
          width: 144,
          height: 144,
          borderRadius: 28,
          background: '#FFFFFF',
          border: '4px solid #38B6FF',
          boxShadow: '0 12px 30px rgba(19, 116, 246, 0.22)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <BasaMascot emotion={emotion} size={136} />
      </div>

      {/* High-contrast Subtitle Pill */}
      <div
        style={{
          flex: 1,
          background: 'rgba(15, 23, 42, 0.94)',
          border: '3px solid rgba(255, 255, 255, 0.16)',
          borderRadius: 28,
          padding: '22px 30px',
          color: accentColor,
          fontSize: 36,
          fontWeight: 900,
          lineHeight: 1.28,
          boxShadow: '0 14px 32px rgba(15, 23, 42, 0.28)',
        }}
      >
        {text}
      </div>
    </div>
  );
};
