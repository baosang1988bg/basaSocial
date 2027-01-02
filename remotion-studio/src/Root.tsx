import React from 'react';
import { Composition } from 'remotion';
import { Clip12QuaTang } from './episodes/clip-12-qua-tang/Clip12QuaTang';
import manifestData from './episodes/clip-12-qua-tang/voice-manifest.json';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Clip12QuaTang"
        component={Clip12QuaTang}
        durationInFrames={manifestData.totalFrames}
        fps={manifestData.fps}
        width={1080}
        height={1920}
        defaultProps={{
          showSafeZone: false,
        }}
      />
    </>
  );
};
