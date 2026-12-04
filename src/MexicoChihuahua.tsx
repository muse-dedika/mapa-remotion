import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import countries50 from 'world-atlas/countries-50m.json';
import mexicoEstados from './assets/mexico-estados.json';

// Prueba: globo -> México (con bandera) -> acercamiento a México ->
// Chihuahua marcado (SOLO COLOR, sin bandera) -> acercamiento al estado ->
// salida a México con el estado marcado. Los gatitos van en bucle todo el video.

// ---------- Tiempos (30 fps) ----------
// a) mapa abierto: 0-45 | b) viaje a México: 45-100 | c) México con bandera: 100-220
// acercamiento a México: 220-265 | d) se marca Chihuahua: 265-295
// e) acercamiento al estado: 295-350 | estado grande: 350-470 | salida: 470-515
export const MX_FPS = 30;
const INTRO = 45;
const TRAVEL_MX = 55;
const SHOT_MX = 120;
const ZOOM_MX = 45;
const REVEAL_ST = 30;
const TRAVEL_CH = 55;
const SHOT_CH = 120;
const OUTRO = 170; // salida larga para que quepa el diálogo (20.4 s)
const F_MX = INTRO + TRAVEL_MX; // 100: llegada a México
const F_ZOOM = F_MX + SHOT_MX; // 220: empieza el acercamiento a México
const F_STATE = F_ZOOM + ZOOM_MX; // 265: empieza a marcarse Chihuahua
const F_TRAVEL_CH = F_STATE + REVEAL_ST; // 295: viaje al estado
const F_CH = F_TRAVEL_CH + TRAVEL_CH; // 350: llegada al estado
const F_OUT = F_CH + SHOT_CH; // 470: salida
export const MX_TOTAL = F_OUT + OUTRO; // 515 frames = 17.2 s

const W = 1080;
const H = 1920;
const CX = 540;
const CY = 930;
const R0 = 680;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const PALETTE = ['#a8543f', '#a8842f', '#4a8a67', '#3d7ea6', '#7763a8', '#a84f78', '#4f8f84', '#966f3d', '#6d9248', '#4f5f9e'];
const CH_COLOR = '#ffc94d'; // Chihuahua: solo color, sin bandera

const FEATS: any[] = ((feature(countries50 as any, (countries50 as any).objects.countries) as any).features as any[]).filter(
  (f) => f.properties.name !== 'Antarctica'
);
const GRAT = geoGraticule10();
const INFO = FEATS.map((f, i) => ({
  f,
  centroid: geoCentroid(f) as [number, number],
  color: PALETTE[(Number(f.id) || i) % PALETTE.length],
}));
const mxInfo = INFO.find((x) => x.f.properties.name === 'Mexico')!;

// Estados de México (GeoJSON, 32 estados)
const STATES: any[] = (mexicoEstados as any).features;
const CHIHUAHUA = STATES.find((s) => s.properties.name === 'Chihuahua')!;
const CH_CENTER: [number, number] = [-106.21, 28.69];

// ---------- Cámara ----------
type Cam = {lon: number; lat: number; R: number};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = Easing.inOut(Easing.cubic);
const unwrap = (lon: number, ref: number) => {
  while (lon - ref > 180) lon -= 360;
  while (lon - ref < -180) lon += 360;
  return lon;
};

// R para que un objeto ocupe una fracción del cuadro
const fitR = (feat: any, center: [number, number], fillW: number, fillH: number, minK = 1.3, maxK = 12) => {
  const proj = geoOrthographic().rotate([-center[0], -center[1], 0]).scale(R0).translate([0, 0]).clipAngle(90);
  const [[x0, y0], [x1, y1]] = geoPath(proj).bounds(feat);
  const bw = Math.max(x1 - x0, 1);
  const bh = Math.max(y1 - y0, 1);
  return clamp(R0 * Math.min((W * fillW) / bw, (H * fillH) / bh), R0 * minK, R0 * maxK);
};

const CAM_OPEN: Cam = {lon: -150, lat: 12, R: R0};
const CAM_MX: Cam = {
  lon: mxInfo.centroid[0],
  lat: mxInfo.centroid[1],
  R: fitR(mxInfo.f, mxInfo.centroid, 0.95, 0.55),
};
const CAM_MX_CLOSE: Cam = {lon: CAM_MX.lon, lat: CAM_MX.lat, R: CAM_MX.R * 1.8};
const CAM_CH: Cam = {
  lon: CH_CENTER[0],
  lat: CH_CENTER[1],
  R: fitR(CHIHUAHUA, CH_CENTER, 0.95, 0.5),
};
const CAM_OUT: Cam = {lon: CAM_MX.lon, lat: CAM_MX.lat, R: CAM_MX.R * 1.15};

const getCam = (f: number): Cam => {
  // a) mapa abierto -> b) viaje a México
  if (f < F_MX) {
    const t = ease(clamp(f / F_MX, 0, 1));
    const dip = Math.sin(Math.PI * t) * 0.15;
    return {
      lon: lerp(CAM_OPEN.lon, CAM_MX.lon, t),
      lat: lerp(CAM_OPEN.lat, CAM_MX.lat, t),
      R: Math.max(R0 * 0.9, Math.exp(lerp(Math.log(CAM_OPEN.R), Math.log(CAM_MX.R), t) - dip)),
    };
  }
  // c) México quieto, deriva lenta + zoom suave
  if (f < F_ZOOM) {
    const h = clamp((f - F_MX) / SHOT_MX, 0, 1);
    return {lon: CAM_MX.lon + (f - F_MX) * 0.04, lat: CAM_MX.lat, R: CAM_MX.R * (1 + 0.06 * h)};
  }
  // acercamiento a México
  if (f < F_STATE) {
    const t = ease((f - F_ZOOM) / ZOOM_MX);
    return {
      lon: lerp(CAM_MX.lon + SHOT_MX * 0.04, CAM_MX_CLOSE.lon, t),
      lat: lerp(CAM_MX.lat, CAM_MX_CLOSE.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX.R * 1.06), Math.log(CAM_MX_CLOSE.R), t)),
    };
  }
  // d) Chihuahua se marca, cámara quieta
  if (f < F_TRAVEL_CH) {
    return CAM_MX_CLOSE;
  }
  // e) viaje al estado
  if (f < F_CH) {
    const t = ease((f - F_TRAVEL_CH) / TRAVEL_CH);
    const dip = Math.sin(Math.PI * t) * 0.1;
    return {
      lon: lerp(CAM_MX_CLOSE.lon, unwrap(CAM_CH.lon, CAM_MX_CLOSE.lon), t),
      lat: lerp(CAM_MX_CLOSE.lat, CAM_CH.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX_CLOSE.R), Math.log(CAM_CH.R), t) - dip),
    };
  }
  // estado grande, deriva lenta
  if (f < F_OUT) {
    const h = clamp((f - F_CH) / SHOT_CH, 0, 1);
    return {lon: CAM_CH.lon + (f - F_CH) * 0.02, lat: CAM_CH.lat, R: CAM_CH.R * (1 + 0.04 * h)};
  }
  // salida: de vuelta a México con el estado marcado
  const t = ease(clamp((f - F_OUT) / OUTRO, 0, 1));
  return {
    lon: lerp(CAM_CH.lon + SHOT_CH * 0.02, CAM_OUT.lon, t),
    lat: lerp(CAM_CH.lat, CAM_OUT.lat, t),
    R: Math.exp(lerp(Math.log(CAM_CH.R * 1.04), Math.log(CAM_OUT.R), t)),
  };
};

const STARS = Array.from({length: 90}, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return {x: r(1) * W, y: r(2) * H, s: 1 + r(3) * 2.2, p: r(4) * 6.28};
});

// Gatitos en bucle: secuencias WebP transparentes (24 fps) sobre la composición (30 fps)
const pad = (n: number) => String(n).padStart(4, '0');
const ABUELO_FRAMES = 240;
const NIETA_FRAMES = 190;
const ABUELO_LOOP = 300; // frames de composición por vuelta
const NIETA_LOOP = 238;

export const MexicoChihuahua: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cam = getCam(frame);

  const projection = useMemo(() => geoOrthographic().clipAngle(90).translate([CX, CY]), []);
  projection.scale(cam.R).rotate([-cam.lon, -cam.lat, 0]);
  const path = geoPath(projection).digits(1);
  const gratD = path(GRAT) ?? '';

  // Bandera de México: aparece poco antes de llegar y se queda en el resto
  // del país durante todo el video (también al acercar al estado y en la salida).
  // Chihuahua va encima en color dorado, sin bandera.
  const flagOpacity = Easing.out(Easing.cubic)(clamp((frame - (F_MX - 18)) / 28, 0, 1));

  // Estados: se insinúan al acercar a México, Chihuahua se marca en color al llegar F_STATE
  const statesOpacity = Easing.out(Easing.cubic)(clamp((frame - F_ZOOM) / 30, 0, 1));
  const chOpacity = Easing.out(Easing.cubic)(clamp((frame - F_STATE) / 28, 0, 1));

  const camPos: [number, number] = [cam.lon, cam.lat];
  const draw = INFO.map((o) => {
    const far = geoDistance(o.centroid, camPos) > Math.PI / 2 + 0.3;
    if (far) return null;
    const d = path(o.f);
    return d ? {o, d} : null;
  }).filter(Boolean) as {o: (typeof INFO)[number]; d: string}[];

  const mxD = path(mxInfo.f) ?? '';
  const chD = path(CHIHUAHUA) ?? '';
  const mxBounds = path.bounds(mxInfo.f);
  const fadeAll = interpolate(frame, [MX_TOTAL - 18, MX_TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // Fotogramas de los gatos (bucle infinito durante todo el video)
  const abueloIdx = Math.floor(((frame % ABUELO_LOOP) * 24) / 30) % ABUELO_FRAMES;
  const nietaIdx = Math.floor(((frame % NIETA_LOOP) * 24) / 30) % NIETA_FRAMES;

  return (
    <AbsoluteFill style={{background: '#02030c', fontFamily: FONT, opacity: fadeAll}}>
      {/* Fondo */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1a1260 0%, #070a2e 50%, #02030c 100%)'}} />
      <div style={{position: 'absolute', left: -450 + Math.sin(frame / 70) * 60, top: -150, width: 1100, height: 1100, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,60,170,0.22) 0%, rgba(255,60,170,0) 65%)'}} />
      <div style={{position: 'absolute', left: 450 + Math.cos(frame / 85) * 60, top: 1050, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,200,230,0.25) 0%, rgba(30,200,230,0) 65%)'}} />
      <div style={{position: 'absolute', left: 200, top: -300 + Math.sin(frame / 95) * 40, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,50,0.15) 0%, rgba(255,190,50,0) 65%)'}} />
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(frame / 25 + s.p))} />
        ))}
      </svg>

      {/* Globo */}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <radialGradient id="g-ocean" cx="36%" cy="28%" r="90%">
            <stop offset="0%" stopColor="#1d8fb5" />
            <stop offset="35%" stopColor="#24478f" />
            <stop offset="75%" stopColor="#1e1478" />
            <stop offset="100%" stopColor="#0b0a3d" />
          </radialGradient>
          <filter id="g-blur"><feGaussianBlur stdDeviation="18" /></filter>
        </defs>
        <circle cx={CX} cy={CY} r={cam.R + 10} fill="none" stroke="#5fb6ff" strokeWidth={26} opacity={0.6} filter="url(#g-blur)" />
        <circle cx={CX} cy={CY} r={cam.R} fill="url(#g-ocean)" />
        <path d={gratD} fill="none" stroke="rgba(170,220,255,0.3)" strokeWidth={1} />
        {draw.map(({o, d}) => (
          <path key={o.f.id ?? o.f.properties.name} d={d} fill={o.color} fillOpacity={0.78} stroke="rgba(255,255,255,0.85)" strokeWidth={1} strokeLinejoin="round" />
        ))}
      </svg>

      {/* Bandera de México dentro de su silueta (solo el país, no el estado) */}
      {flagOpacity > 0.01 && mxD && (
        <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `path('${mxD}')`, opacity: flagOpacity}}>
          <Img
            src={staticFile('flags/mx.png')}
            style={{position: 'absolute', left: mxBounds[0][0], top: mxBounds[0][1], width: mxBounds[1][0] - mxBounds[0][0], height: mxBounds[1][1] - mxBounds[0][1], objectFit: 'cover'}}
          />
        </div>
      )}

      {/* Estados de México + Chihuahua en color (sin bandera) */}
      {statesOpacity > 0.01 && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: statesOpacity}}>
          {STATES.map((s) => {
            const d = path(s);
            if (!d) return null;
            return <path key={s.properties.name} d={d} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.4)" strokeWidth={1} strokeLinejoin="round" />;
          })}
        </svg>
      )}
      {chOpacity > 0.01 && chD && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: chOpacity}}>
          <defs>
            <filter id="g-glow-ch"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>
          <path d={chD} fill={CH_COLOR} fillOpacity={0.92} />
          <path d={chD} fill="none" stroke="#ffe9a8" strokeWidth={clamp(cam.R / 250, 2, 6)} filter="url(#g-glow-ch)" opacity={0.9} />
          <path d={chD} fill="none" stroke="#ffffff" strokeWidth={clamp(cam.R / 300, 1.5, 4)} strokeLinejoin="round" />
        </svg>
      )}

      {/* Sombreado de esfera, aro y contorno brillante de México */}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <radialGradient id="g-shade" cx="38%" cy="30%" r="80%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(5,0,40,0.6)" />
          </radialGradient>
          <linearGradient id="g-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#4fe3ff" />
            <stop offset="50%" stopColor="#8a6bff" />
            <stop offset="100%" stopColor="#ff2e9a" />
          </linearGradient>
          <filter id="g-glow"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        {flagOpacity > 0.01 && mxD && (
          <g opacity={flagOpacity}>
            <path d={mxD} fill="none" stroke="#7ff3ff" strokeWidth={clamp(cam.R / 300, 1.5, 4) * 2.5} filter="url(#g-glow)" opacity={0.8} />
            <path d={mxD} fill="none" stroke="#fff" strokeWidth={clamp(cam.R / 300, 1.5, 4)} strokeLinejoin="round" />
          </g>
        )}
        <circle cx={CX} cy={CY} r={cam.R} fill="url(#g-shade)" />
        <circle cx={CX} cy={CY} r={cam.R} fill="none" stroke="url(#g-rim)" strokeWidth={4} />
      </svg>

      {/* Sonidos de transición */}
      <Sequence from={0} durationInFrames={30}>
        <Audio src={staticFile('assets/sfx/air-whoosh.wav')} volume={0.5} />
      </Sequence>
      <Sequence from={F_STATE} durationInFrames={20}>
        <Audio src={staticFile('assets/sfx/short-pop.wav')} volume={0.6} />
      </Sequence>
      <Sequence from={F_TRAVEL_CH} durationInFrames={30}>
        <Audio src={staticFile('assets/sfx/fast-ascend-riser.wav')} volume={0.5} />
      </Sequence>

      {/* Gatitos en bucle, delante del mapa */}
      <Img
        src={staticFile(`assets/frames/abuelo/${pad(abueloIdx)}.webp`)}
        style={{position: 'absolute', left: -150, top: 1040, width: 880, height: 880}}
      />
      <Img
        src={staticFile(`assets/frames/nieta/${pad(nietaIdx)}.webp`)}
        style={{position: 'absolute', left: 580, top: 1080, width: 560, height: 996}}
      />
    </AbsoluteFill>
  );
};
