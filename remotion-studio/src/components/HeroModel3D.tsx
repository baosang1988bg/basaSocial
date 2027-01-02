import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

interface HeroModel3DProps {
  mode: 'stl-wireframe' | 'dimension-solid';
  color?: string;
}

/**
 * Giant real 3D printed gift model (customized 3D trophy / figurine on a Bambu PEI build plate)
 * rendered live with Three.js inside a full 960x1040 Hero viewport!
 */
const PrintedGiftMesh: React.FC<{ mode: 'stl-wireframe' | 'dimension-solid'; color: string }> = ({
  mode,
  color,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Smooth turntable rotation
  const rotY = t * 0.9;
  const floatY = Math.sin(t * 2.4) * 0.08;
  const isWireframe = mode === 'stl-wireframe' && t % 3.2 < 1.3;

  return (
    <group position={[0, -0.35 + floatY, 0]} rotation={[0.18, rotY, 0]}>
      {/* Textured PEI Build Plate */}
      <mesh position={[0, -1.55, 0]} receiveShadow>
        <boxGeometry args={[4.4, 0.16, 4.4]} />
        <meshStandardMaterial color="#1E293B" metalness={0.35} roughness={0.65} />
      </mesh>
      {/* Gold PEI grid rim */}
      <mesh position={[0, -1.46, 0]}>
        <boxGeometry args={[4.2, 0.03, 4.2]} />
        <meshStandardMaterial color="#D97706" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Pedestal Base of Custom 3D Printed Gift */}
      <mesh position={[0, -1.1, 0]} castShadow>
        <cylinderGeometry args={[1.32, 1.52, 0.72, 32]} />
        <meshStandardMaterial
          color={color}
          roughness={0.35}
          metalness={0.1}
          wireframe={isWireframe}
        />
      </mesh>
      {/* Chamfer Collar */}
      <mesh position={[0, -0.62, 0]} castShadow>
        <cylinderGeometry args={[0.92, 1.24, 0.3, 32]} />
        <meshStandardMaterial
          color="#F59E0B"
          roughness={0.3}
          metalness={0.25}
          wireframe={isWireframe}
        />
      </mesh>

      {/* Sculptural 3D-Printed Gift Centerpiece (Faceted Geometric Trophy / Crystal) */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <octahedronGeometry args={[1.35, 1]} />
        <meshStandardMaterial
          color={color}
          roughness={0.28}
          metalness={0.18}
          flatShading
          wireframe={isWireframe}
        />
      </mesh>

      {/* Orbiting Accent Ring */}
      <mesh position={[0, 0.48, 0]} rotation={[Math.PI / 3, 0, t * 0.5]} castShadow>
        <torusGeometry args={[1.75, 0.14, 20, 64]} />
        <meshStandardMaterial
          color="#38BDF8"
          roughness={0.25}
          metalness={0.35}
          wireframe={isWireframe}
        />
      </mesh>

      {/* Top Star Finial */}
      <mesh position={[0, 2.05, 0]} rotation={[0, t * 1.2, 0]} castShadow>
        <dodecahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial color="#FBBF24" roughness={0.2} metalness={0.5} />
      </mesh>
    </group>
  );
};

export const HeroModel3D: React.FC<HeroModel3DProps> = ({
  mode,
  color = '#F97316',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        borderRadius: 36,
        overflow: 'hidden',
        background:
          mode === 'stl-wireframe'
            ? 'radial-gradient(circle at 50% 42%, #1D4ED8 0%, #0F172A 100%)'
            : 'radial-gradient(circle at 50% 42%, #1E293B 0%, #0B1120 100%)',
        boxShadow: '0 24px 64px rgba(15, 23, 42, 0.35)',
        opacity: fade,
      }}
    >
      {/* Subtle Blueprint Grid */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(180deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          pointerEvents: 'none',
        }}
      />

      <ThreeCanvas
        width={960}
        height={1040}
        camera={{ position: [0, 1.4, 7.2], fov: 40 }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[5, 8, 6]} intensity={1.8} />
        <directionalLight position={[-6, 3, -4]} intensity={0.9} color="#38BDF8" />
        <pointLight position={[0, 4, 4]} intensity={1.0} color="#FDE68A" />
        <PrintedGiftMesh mode={mode} color={color} />
      </ThreeCanvas>

      {/* Dimension Callout Overlay in dimension-solid mode */}
      {mode === 'dimension-solid' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 36,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                border: '2px solid #38BDF8',
                color: '#E0F2FE',
                padding: '12px 24px',
                borderRadius: 16,
                fontSize: 30,
                fontWeight: 900,
              }}
            >
              CAO: 150 mm · RỘNG: 110 mm
            </div>
            <div
              style={{
                background: '#00AE42',
                color: '#FFFFFF',
                padding: '12px 24px',
                borderRadius: 16,
                fontSize: 28,
                fontWeight: 900,
              }}
            >
              3D PREVIEW
            </div>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            {[
              { label: 'PLA', desc: 'Trưng bày sắc nét', bg: '#F97316' },
              { label: 'PETG', desc: 'Bền · Chịu nắng', bg: '#0EA5E9' },
              { label: 'TPU', desc: 'Dẻo chống sốc', bg: '#10B981' },
            ].map((m, idx) => {
              const pop = interpolate(frame, [idx * 10, idx * 10 + 12], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <div
                  key={m.label}
                  style={{
                    flex: 1,
                    background: 'rgba(15, 23, 42, 0.88)',
                    border: `3px solid ${m.bg}`,
                    borderRadius: 20,
                    padding: '16px 18px',
                    transform: `translateY(${(1 - pop) * 24}px)`,
                    opacity: pop,
                  }}
                >
                  <div style={{ fontSize: 34, fontWeight: 900, color: m.bg }}>{m.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: '#F8FAFC', marginTop: 4 }}>
                    {m.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STL / 3MF Overlay in wireframe mode */}
      {mode === 'stl-wireframe' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 36,
          }}
        >
          <div style={{ display: 'flex', gap: 14 }}>
            {['.STL', '.3MF', 'LINK / ẢNH MẪU'].map((tag) => (
              <div
                key={tag}
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '2px solid #FBBF24',
                  color: '#FDE68A',
                  padding: '12px 22px',
                  borderRadius: 16,
                  fontSize: 28,
                  fontWeight: 900,
                }}
              >
                {tag}
              </div>
            ))}
          </div>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.88)',
              border: '2px solid rgba(255,255,255,0.2)',
              borderRadius: 22,
              padding: '20px 26px',
              color: '#FFFFFF',
              fontSize: 30,
              fontWeight: 800,
            }}
          >
            Gửi file 3D có sẵn · hoặc link MakerWorld / ảnh ý tưởng để shop hỗ trợ dựng!
          </div>
        </div>
      )}
    </div>
  );
};
