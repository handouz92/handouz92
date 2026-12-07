import React from 'react';
import { Composition } from 'remotion';
import { Promo, TOTAL, FPS } from './Promo';

export const Root: React.FC = () => (
  <Composition id="ViaItaliaDashboard" component={Promo} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ bgm: true }} />
);
