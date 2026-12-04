import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import countries50 from 'world-atlas/countries-50m.json';
import mexicoEstados from './assets/mexico-estados.json';

// Video de 50 s sobre Chihuahua: mapa (globo -> México con bandera ->
// Chihuahua en color -> acercamiento al estado) + ayudas visuales
// (tarjeta de datos, foto del perrito en vertical, foto de las Barrancas,
// video vertical del Chepe casi a pantalla completa) + diálogo completo
// + gatitos en bucle delante.
// Regla de la usuaria: si el video/imagen es vertical, va casi a
// pantalla completa detrás de los gatitos (1080x1522 en (0,199)),
// nunca en un marco chico.

// ---------- Tiempos (30 fps, 1500 frames = 50 s) ----------
// a) mapa abierto: 0-90 | b) viaje a México: 90-180 | c) México con bandera: 180-480
// acercamiento a México: 480-570 | d) se marca Chihuahua: 570-660
// e) viaje al estado: 660-750 | estado grande: 750-1260 | salida: 1260-1500
export const CH50_FPS = 30;
const INTRO = 90;
const TRAVEL_MX = 90;
const SHOT_MX = 300;
const ZOOM_MX = 90;
const REVEAL_ST = 90;
const TRAVEL_CH = 90;
const SHOT_CH = 510;
const OUTRO = 240;
const F_MX = INTRO + TRAVEL_MX; // 180: llegada a México
const F_ZOOM = F_MX + SHOT_MX; // 480: empieza el acercamiento a México
const F_STATE = F_ZOOM + ZOOM_MX; // 570: empieza a marcarse Chihuahua
const F_TRAVEL_CH = F_STATE + REVEAL_ST; // 660: viaje al estado
const F_CH = F_TRAVEL_CH + TRAVEL_CH; // 750: llegada al estado
const F_OUT = F_CH + SHOT_CH; // 1260: salida
export const CH50_TOTAL = F_OUT + OUTRO; // 1500 frames = 50 s

// Ayudas visuales (fotogramas de inicio y fin)
const AID_DATOS = {from: 240, to: 480};
const AID_PERRITO = {from: 570, to: 810};
const AID_BARRANCAS = {from: 870, to: 1110};
const AID_CHEPE = {from: 1140, to: 1380};

const W = 1080;
const H = 1920;
const CX = 540;
const CY = 930;
const R0 = 680;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const PALETTE = ['#a8543f', '#a8842f', '#4a8a67', '#3d7ea6', '#7763a8', '#a84f78', '#4f8f84', '#966f3d', '#6d9248', '#4f5f9e'];
const CH_COLOR = '#ffc94d'; // Chihuahua: solo color, sin bandera
const DRIFT_MX = 0.015; // deriva lenta del globo en México
const DRIFT_CH = 0.008; // deriva lenta en el estado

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

const STATES: any[] = (mexicoEstados as any).features;
const CHIHUAHUA = STATES.find((s) => s.properties.name === 'Chihuahua')!;
const CH_CENTER: [number, number] = [-106.21, 28.69];

type Cam = {lon: number; lat: number; R: number};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = Easing.inOut(Easing.cubic);
const unwrap = (lon: number, ref: number) => {
  while (lon - ref > 180) lon -= 360;
  while (lon - ref < -180) lon += 360;
  return lon;
};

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
  if (f < F_MX) {
    const t = ease(clamp(f / F_MX, 0, 1));
    const dip = Math.sin(Math.PI * t) * 0.15;
    return {
      lon: lerp(CAM_OPEN.lon, CAM_MX.lon, t),
      lat: lerp(CAM_OPEN.lat, CAM_MX.lat, t),
      R: Math.max(R0 * 0.9, Math.exp(lerp(Math.log(CAM_OPEN.R), Math.log(CAM_MX.R), t) - dip)),
    };
  }
  if (f < F_ZOOM) {
    const h = clamp((f - F_MX) / SHOT_MX, 0, 1);
    return {lon: CAM_MX.lon + (f - F_MX) * DRIFT_MX, lat: CAM_MX.lat, R: CAM_MX.R * (1 + 0.06 * h)};
  }
  if (f < F_STATE) {
    const t = ease((f - F_ZOOM) / ZOOM_MX);
    return {
      lon: lerp(CAM_MX.lon + SHOT_MX * DRIFT_MX, CAM_MX_CLOSE.lon, t),
      lat: lerp(CAM_MX.lat, CAM_MX_CLOSE.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX.R * 1.06), Math.log(CAM_MX_CLOSE.R), t)),
    };
  }
  if (f < F_TRAVEL_CH) {
    return CAM_MX_CLOSE;
  }
  if (f < F_CH) {
    const t = ease((f - F_TRAVEL_CH) / TRAVEL_CH);
    const dip = Math.sin(Math.PI * t) * 0.1;
    return {
      lon: lerp(CAM_MX_CLOSE.lon, unwrap(CAM_CH.lon, CAM_MX_CLOSE.lon), t),
      lat: lerp(CAM_MX_CLOSE.lat, CAM_CH.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX_CLOSE.R), Math.log(CAM_CH.R), t) - dip),
    };
  }
  if (f < F_OUT) {
    const h = clamp((f - F_CH) / SHOT_CH, 0, 1);
    return {lon: CAM_CH.lon + (f - F_CH) * DRIFT_CH, lat: CAM_CH.lat, R: CAM_CH.R * (1 + 0.04 * h)};
  }
  const t = ease(clamp((f - F_OUT) / OUTRO, 0, 1));
  return {
    lon: lerp(CAM_CH.lon + SHOT_CH * DRIFT_CH, CAM_OUT.lon, t),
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

const pad = (n: number) => String(n).padStart(4, '0');
const ABUELO_FRAMES = 240;
const NIETA_FRAMES = 190;
const ABUELO_LOOP = 300;
const NIETA_LOOP = 238;

const CHIP: React.CSSProperties = {
  background: 'rgba(2,3,12,0.78)',
  borderRadius: 18,
  border: '2px solid rgba(255,201,77,0.65)',
  color: '#fff',
  padding: '20px 28px',
  boxShadow: '0 8px 40px rgba(0,0,0,0.55)',
};

export const Chihuahua50: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cam = getCam(frame);

  const projection = useMemo(() => geoOrthographic().clipAngle(90).translate([CX, CY]), []);
  projection.scale(cam.R).rotate([-cam.lon, -cam.lat, 0]);
  const path = geoPath(projection).digits(1);
  const gratD = path(GRAT) ?? '';

  // Bandera de México: aparece poco antes de llegar y se queda en el resto
  // del país durante todo el video. Chihuahua va encima en color dorado.
  const flagOpacity = Easing.out(Easing.cubic)(clamp((frame - (F_MX - 18)) / 28, 0, 1));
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
  const fadeAll = interpolate(frame, [CH50_TOTAL - 18, CH50_TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  const abueloIdx = Math.floor(((frame % ABUELO_LOOP) * 24) / 30) % ABUELO_FRAMES;
  const nietaIdx = Math.floor(((frame % NIETA_LOOP) * 24) / 30) % NIETA_FRAMES;

  // --- Entradas de las ayudas ---
  const inWindow = (w: {from: number; to: number}) => frame >= w.from && frame < w.to;
  const fadeOut = (w: {from: number; to: number}) =>
    1 - Easing.inOut(Easing.cubic)(clamp((frame - (w.to - 15)) / 15, 0, 1));
  // Tarjeta de datos: entra desde la derecha
  const datosX = interpolate(frame, [AID_DATOS.from, AID_DATOS.from + 30], [W, 90], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  // Perrito vertical: crece de 0 a 100%
  const perritoScale = spring({frame: frame - AID_PERRITO.from, fps, config: {damping: 13, stiffness: 120}});
  // Barrancas: crece de 0 a 100%
  const barrancasScale = spring({frame: frame - AID_BARRANCAS.from, fps, config: {damping: 13, stiffness: 120}});
  // Chepe: video vertical, crece de 0 a 100% (igual que el perrito)
  const chepeScale = spring({frame: frame - AID_CHEPE.from, fps, config: {damping: 13, stiffness: 120}});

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

      {/* Bandera de México dentro de su silueta */}
      {flagOpacity > 0.01 && mxD && (
        <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `path('${mxD}')`, opacity: flagOpacity}}>
          <Img
            src={staticFile('flags/mx.png')}
            style={{position: 'absolute', left: mxBounds[0][0], top: mxBounds[0][1], width: mxBounds[1][0] - mxBounds[0][0], height: mxBounds[1][1] - mxBounds[0][1], objectFit: 'cover'}}
          />
        </div>
      )}

      {/* Estados de México + Chihuahua en color */}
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

      {/* --- AYUDAS VISUALES --- */}
      {/* 1. Tarjeta de datos: entra desde la derecha */}
      {inWindow(AID_DATOS) && (
        <div style={{...CHIP, position: 'absolute', left: datosX, top: 380, width: 900, opacity: fadeOut(AID_DATOS)}}>
          <div style={{fontSize: 76, fontWeight: 800, color: '#ffc94d', lineHeight: 1}}>247,455 km²</div>
          <div style={{fontSize: 34, fontWeight: 700, marginTop: 10}}>El estado más grande de México</div>
          <div style={{marginTop: 18, height: 22, background: 'rgba(255,255,255,0.15)', borderRadius: 11, overflow: 'hidden'}}>
            <div style={{width: '12.6%', height: '100%', background: '#ffc94d', borderRadius: 11}} />
          </div>
          <div style={{fontSize: 28, marginTop: 10, opacity: 0.9}}>12.6% de todo el país</div>
        </div>
      )}

      {/* 2. Perrito en vertical: detrás de los gatitos, crece de 0 a 100% */}
      {inWindow(AID_PERRITO) && (
        <div style={{position: 'absolute', left: 0, top: 199, width: 1080, height: 1522, transform: `scale(${perritoScale})`, transformOrigin: '540px 960px', opacity: fadeOut(AID_PERRITO)}}>
          <Img src={staticFile('assets/ayudas/chihuahua/perrito-vertical.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 800}}>La raza más pequeña del mundo</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>Viene de los antiguos toltecas</div>
          </div>
        </div>
      )}

      {/* 3. Barrancas del Cobre: crece de 0 a 100% */}
      {inWindow(AID_BARRANCAS) && (
        <div style={{position: 'absolute', left: 90, top: 200, width: 900, transform: `scale(${barrancasScale})`, transformOrigin: '450px 340px', opacity: fadeOut(AID_BARRANCAS)}}>
          <Img src={staticFile('assets/ayudas/chihuahua/barrancas.jpg')} style={{width: 900, height: 675, objectFit: 'cover', borderRadius: 24, border: '3px solid rgba(255,201,77,0.7)', boxShadow: '0 8px 40px rgba(0,0,0,0.55)'}} />
          <div style={{...CHIP, marginTop: 16, textAlign: 'center'}}>
            <div style={{fontSize: 36, fontWeight: 800}}>Barrancas del Cobre</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>4 veces más grande y 2 veces más profundo que el Gran Cañón</div>
          </div>
        </div>
      )}

      {/* 4. Tren Chepe: video vertical real, casi pantalla completa detrás
          de los gatitos (igual que el perrito), crece de 0 a 100%,
          texto encima del video. Sin audio, suena el diálogo. */}
      {inWindow(AID_CHEPE) && (
        <div style={{position: 'absolute', left: 0, top: 199, width: 1080, height: 1522, transform: `scale(${chepeScale})`, transformOrigin: '540px 960px', opacity: fadeOut(AID_CHEPE)}}>
          <Sequence from={AID_CHEPE.from} durationInFrames={AID_CHEPE.to - AID_CHEPE.from}>
            <OffthreadVideo
              src={staticFile('assets/ayudas/chihuahua/chepe-clip-vertical.mp4')}
              muted
              style={{width: '100%', height: '100%', objectFit: 'cover'}}
            />
          </Sequence>
          <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 800}}>El tren Chepe</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>86 túneles y 37 puentes por la sierra</div>
          </div>
        </div>
      )}

      {/* Diálogo completo */}
      <Sequence from={21} durationInFrames={CH50_TOTAL - 21}>
        <Audio src={staticFile('assets/dialogo-chihuahua-50.mp3')} volume={1} />
      </Sequence>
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

      {/* Gatitos en bucle, delante del mapa y de las ayudas */}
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
