import React from 'react';
import {Composition} from 'remotion';
import {G_FPS, G_TOTAL, GloboPaises} from './GloboPaises';
import {MX_FPS, MX_TOTAL, MexicoChihuahua} from './MexicoChihuahua';
import {CH50_FPS, CH50_TOTAL, Chihuahua50} from './Chihuahua50';
import {CH20_FPS, CH20_TOTAL, Chihuahua20} from './Chihuahua20';
import {GUERRA_FPS, GUERRA_TOTAL, GuerraNLvsCDMX} from './GuerraNLvsCDMX';
import {DailyVideo} from './DailyVideo';
import {DAILY_SPEC} from './dailySpec';
import {JaliscoHorizontal} from './JaliscoHorizontal';
import {DAILY_SPEC_HORIZONTAL} from './dailySpecHorizontal';

// Una sola composición vertical 1080x1920. La duración se calcula sola
// según cuántos países haya en PAISES (src/GloboPaises.tsx).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="GloboPaises"
      component={GloboPaises}
      durationInFrames={G_TOTAL}
      fps={G_FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="MexicoChihuahua"
      component={MexicoChihuahua}
      durationInFrames={MX_TOTAL}
      fps={MX_FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="Chihuahua50"
      component={Chihuahua50}
      durationInFrames={CH50_TOTAL}
      fps={CH50_FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="Chihuahua20"
      component={Chihuahua20}
      durationInFrames={CH20_TOTAL}
      fps={CH20_FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="GuerraNLvsCDMX"
      component={GuerraNLvsCDMX}
      durationInFrames={GUERRA_TOTAL}
      fps={GUERRA_FPS}
      width={1080}
      height={1920}
    />
    <Composition
      id="DailyVideo"
      component={DailyVideo}
      durationInFrames={DAILY_SPEC.totalFrames}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{spec: DAILY_SPEC}}
    />
    <Composition
      id="JaliscoHorizontal"
      component={JaliscoHorizontal}
      durationInFrames={DAILY_SPEC_HORIZONTAL.totalFrames}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{spec: DAILY_SPEC_HORIZONTAL}}
    />
  </>
);
