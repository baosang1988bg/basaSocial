import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { MascotEmotion } from '../types';

interface BasaMascotProps {
  emotion: MascotEmotion;
  size?: number;
  showSign?: boolean;
}

export const BasaMascot: React.FC<BasaMascotProps> = ({
  emotion,
  size = 150,
  showSign = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const bobY = Math.sin(t * 5.2) * (emotion === 'happy' || emotion === 'excited' ? 8 : 4);
  const tailRot = Math.sin(t * (emotion === 'surprised' ? 14 : 8)) * 12;
  const finRot = Math.sin(t * 6.5) * 14;

  return (
    <svg
      width={size}
      height={size}
      viewBox="320 1000 440 490"
      style={{ overflow: 'visible', display: 'block' }}
    >
      <g transform={`translate(0 ${bobY.toFixed(1)})`}>
        {/* Tail */}
        <g transform={`rotate(${tailRot.toFixed(1)} 664 1226)`}>
          <path
            d="M656 1204 L754 1148 L736 1218 L756 1274 L662 1252 Z"
            fill="#1374F6"
          />
          <path d="M672 1204 L738 1164 L724 1204 Z" fill="#38B6FF" opacity="0.78" />
        </g>

        {/* Dorsal fin */}
        <path
          d="M494 1122 L530 1050 L584 1014 L608 1046 L602 1126 Z"
          fill="#1374F6"
        />
        <path
          d="M512 1110 Q544 1050 584 1026 Q588 1058 568 1108 Z"
          fill="#38B6FF"
          opacity="0.86"
        />

        {/* Pectoral fins */}
        <g transform={`rotate(${finRot.toFixed(1)} 412 1296)`}>
          <ellipse cx="382" cy="1296" rx="44" ry="28" fill="#1374F6" />
          <ellipse cx="378" cy="1289" rx="20" ry="10" fill="#38B6FF" opacity="0.72" />
        </g>
        <g transform={`rotate(${(-finRot).toFixed(1)} 668 1296)`}>
          <ellipse cx="698" cy="1296" rx="44" ry="28" fill="#1374F6" />
          <ellipse cx="702" cy="1289" rx="20" ry="10" fill="#38B6FF" opacity="0.72" />
        </g>

        {/* Body */}
        <ellipse cx="540" cy="1248" rx="148" ry="140" fill="#1374F6" />
        <path
          d="M404 1204 C434 1098, 646 1098, 676 1204 C616 1152, 464 1152, 404 1204 Z"
          fill="#38B6FF"
        />
        <ellipse cx="540" cy="1262" rx="118" ry="110" fill="#FFFFFF" />
        <ellipse cx="436" cy="1258" rx="15" ry="9" fill="#1374F6" opacity="0.88" transform="rotate(-18 436 1258)" />
        <ellipse cx="644" cy="1258" rx="15" ry="9" fill="#1374F6" opacity="0.88" transform="rotate(18 644 1258)" />

        {/* Expressions */}
        {emotion === 'surprised' && (
          <g>
            <ellipse cx="484" cy="1214" rx="26" ry="31" fill="#0D2B6B" />
            <circle cx="474" cy="1202" r="10" fill="#FFFFFF" />
            <ellipse cx="596" cy="1214" rx="26" ry="31" fill="#0D2B6B" />
            <circle cx="586" cy="1202" r="10" fill="#FFFFFF" />
            <ellipse cx="540" cy="1264" rx="17" ry="21" fill="#B83430" stroke="#0D2B6B" strokeWidth="5" />
            <rect x="646" y="1028" width="16" height="48" rx="8" fill="#D9483B" transform="rotate(14 654 1052)" />
            <circle cx="644" cy="1090" r="9" fill="#E86A17" />
          </g>
        )}

        {emotion === 'thinking' && (
          <g>
            <ellipse cx="484" cy="1220" rx="23" ry="19" fill="#0D2B6B" />
            <circle cx="480" cy="1212" r="8" fill="#FFFFFF" />
            <ellipse cx="596" cy="1214" rx="24" ry="27" fill="#0D2B6B" />
            <circle cx="590" cy="1202" r="9" fill="#FFFFFF" />
            <path d="M518 1262 Q530 1252 542 1262 Q554 1272 566 1260" fill="none" stroke="#0D2B6B" strokeWidth="7" strokeLinecap="round" />
            <path d="M642 1036 C642 1014, 678 1014, 678 1036 C678 1052, 658 1054, 658 1070" fill="none" stroke="#1374F6" strokeWidth="13" strokeLinecap="round" />
            <circle cx="658" cy="1092" r="8.5" fill="#30B0FF" />
          </g>
        )}

        {emotion === 'genius' && (
          <g>
            <ellipse cx="484" cy="1218" rx="22" ry="25" fill="#0D2B6B" />
            <circle cx="476" cy="1208" r="8" fill="#FFFFFF" />
            <ellipse cx="596" cy="1218" rx="22" ry="25" fill="#0D2B6B" />
            <circle cx="588" cy="1208" r="8" fill="#FFFFFF" />
            <circle cx="484" cy="1218" r="36" fill="rgba(255,255,255,0.18)" stroke="#FFB830" strokeWidth="7" />
            <circle cx="596" cy="1218" r="36" fill="rgba(255,255,255,0.18)" stroke="#FFB830" strokeWidth="7" />
            <line x1="520" y1="1216" x2="560" y2="1216" stroke="#FFB830" strokeWidth="7" />
            <path d="M518 1258 Q540 1278 562 1258" fill="none" stroke="#0D2B6B" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}

        {(emotion === 'working' || emotion === 'happy') && (
          <g>
            <path d="M458 1220 Q484 1188 510 1220" fill="none" stroke="#0D2B6B" strokeWidth="10" strokeLinecap="round" />
            <path d="M570 1220 Q596 1188 622 1220" fill="none" stroke="#0D2B6B" strokeWidth="10" strokeLinecap="round" />
            <ellipse cx="456" cy="1244" rx="19" ry="11" fill="#F5A6BD" />
            <ellipse cx="624" cy="1244" rx="19" ry="11" fill="#F5A6BD" />
            <path d="M506 1240 Q540 1292 574 1240 Z" fill="#B83430" stroke="#0D2B6B" strokeWidth="4.5" strokeLinejoin="round" />
          </g>
        )}

        {emotion === 'excited' && (
          <g>
            <ellipse cx="484" cy="1218" rx="26" ry="29" fill="#0D2B6B" />
            <ellipse cx="596" cy="1218" rx="26" ry="29" fill="#0D2B6B" />
            <path d="M484 1196 L490 1212 L506 1218 L490 1224 L484 1240 L478 1224 L462 1218 L478 1212 Z" fill="#FFD54F" />
            <path d="M596 1196 L602 1212 L618 1218 L602 1224 L596 1240 L590 1224 L574 1218 L590 1212 Z" fill="#FFD54F" />
            <path d="M508 1244 Q540 1290 572 1244 Z" fill="#B83430" stroke="#0D2B6B" strokeWidth="4.5" />
          </g>
        )}

        {emotion === 'wink' && (
          <g>
            <ellipse cx="484" cy="1218" rx="24" ry="28" fill="#0D2B6B" />
            <circle cx="475" cy="1207" r="9" fill="#FFFFFF" />
            <path d="M614 1200 Q570 1218 614 1232" fill="none" stroke="#0D2B6B" strokeWidth="10" strokeLinecap="round" />
            <ellipse cx="456" cy="1248" rx="18" ry="10" fill="#F5A6BD" />
            <ellipse cx="624" cy="1248" rx="18" ry="10" fill="#F5A6BD" />
            <path d="M518 1248 Q540 1266 562 1248" fill="none" stroke="#0D2B6B" strokeWidth="6.5" strokeLinecap="round" />
          </g>
        )}

        {/* Holding Sign for Outro */}
        {showSign && (
          <g transform="rotate(-3 540 1378)">
            <rect x="358" y="1284" width="364" height="192" rx="34" fill="#FFFFFF" stroke="#9CC9FF" strokeWidth="10" />
            <text x="540" y="1382" textAnchor="middle" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="900" fontSize="56" fill="#1374F6">
              BASA
            </text>
            <text x="540" y="1442" textAnchor="middle" fontFamily="Be Vietnam Pro, sans-serif" fontWeight="900" fontSize="38" fill="#1374F6">
              IN3D
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};
