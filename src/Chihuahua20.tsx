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

// Video corto de 20 s sobre Chihuahua, formato nuevo estilo dankev:
// una sola voz narrando (voz Dankev), Mapi de mascota con poses que
// reaccionan a lo que se dice, globo QUIETO al enfocar (sin deriva),
// solo pop al entrar cada imagen/video, ayudas de Pixabay/Wikimedia
// y clip real del Chepe en 720p. Sin gatitos.
// Regla de la usuaria: vertical va casi a pantalla completa detrás
// de Mapi (1080x1522 en (0,199)); apaisado en marco ancho.

// ---------- Tiempos (30 fps, 600 frames = 20 s) ----------
// a) mapa abierto: 0-45 | b) viaje a México: 45-105 | c) México con bandera: 105-180
// acercamiento a México: 180-225 | d) se marca Chihuahua: 225-255
// e) viaje al estado: 255-300 | estado grande y QUIETO: 300-600
export const CH20_FPS = 30;
const INTRO = 45;
const TRAVEL_MX = 60;
const SHOT_MX = 75;
const ZOOM_MX = 45;
const REVEAL_ST = 30;
const TRAVEL_CH = 45;
const SHOT_CH = 300;
const F_MX = INTRO + TRAVEL_MX; // 105: llegada a México
const F_ZOOM = F_MX + SHOT_MX; // 180: empieza el acercamiento a México
const F_STATE = F_ZOOM + ZOOM_MX; // 225: empieza a marcarse Chihuahua
const F_TRAVEL_CH = F_STATE + REVEAL_ST; // 255: viaje al estado
const F_CH = F_TRAVEL_CH + TRAVEL_CH; // 300: llegada al estado
export const CH20_TOTAL = 600; // 20 s

// Ayudas visuales (fotogramas de inicio y fin)
const AID_DATOS = {from: 150, to: 255};
const AID_PERRITO = {from: 255, to: 345};
const AID_BARRANCAS = {from: 345, to: 435};
const AID_CHEPE = {from: 435, to: 555};
const AID_CIERRE = {from: 555, to: 600};

// Memes de reacción (estilo Dankev): esquina inferior izquierda,
// entran con pop, 1.5-2 s, en silencio mientras narra la voz.
const MEME_HOOK = {from: 75, to: 135}; // Kramer mind blown (Giphy)
const MEME_WOW = {from: 390, to: 435}; // Eddy Wally Wow (Vlipsy, muted)
const MEME_PULGAR = {from: 555, to: 600}; // pulgar cartoon (Giphy)
const POSE_SORPRENDIDA = {from: 0, to: 150};
const POSE_SENALANDO = {from: 150, to: 255};
const POSE_RIENDO = {from: 255, to: 345};
const POSE_ASOMBRADA = {from: 345, to: 435};
const POSE_GUINO = {from: 435, to: 555};
const POSE_PULGAR = {from: 555, to: 600};
const POSE_W = 680;
const POSE_X = 20;
const POSE_Y = 1220;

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

// SIN deriva: al enfocar, el globo se queda QUIETO (regla de la usuaria).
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
    return {lon: CAM_MX.lon, lat: CAM_MX.lat, R: CAM_MX.R};
  }
  if (f < F_STATE) {
    const t = ease((f - F_ZOOM) / ZOOM_MX);
    return {
      lon: lerp(CAM_MX.lon, CAM_MX_CLOSE.lon, t),
      lat: lerp(CAM_MX.lat, CAM_MX_CLOSE.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX.R), Math.log(CAM_MX_CLOSE.R), t)),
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
  return {lon: CAM_CH.lon, lat: CAM_CH.lat, R: CAM_CH.R};
};

const STARS = Array.from({length: 90}, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return {x: r(1) * W, y: r(2) * H, s: 1 + r(3) * 2.2, p: r(4) * 6.28};
});

const CHIP: React.CSSProperties = {
  background: 'rgba(2,3,12,0.78)',
  borderRadius: 18,
  border: '2px solid rgba(255,201,77,0.65)',
  color: '#fff',
  padding: '20px 28px',
  boxShadow: '0 8px 40px rgba(0,0,0,0.55)',
};

export const Chihuahua20: React.FC = () => {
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
  const fadeAll = interpolate(frame, [CH20_TOTAL - 18, CH20_TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // --- Entradas de las ayudas ---
  const inWindow = (w: {from: number; to: number}) => frame >= w.from && frame < w.to;
  const fadeOut = (w: {from: number; to: number}) =>
    1 - Easing.inOut(Easing.cubic)(clamp((frame - (w.to - 12)) / 12, 0, 1));
  // Tarjeta de datos: entra desde la derecha
  const datosX = interpolate(frame, [AID_DATOS.from, AID_DATOS.from + 25], [W, 90], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  // Perrito vertical: crece de 0 a 100%
  const perritoScale = spring({frame: frame - AID_PERRITO.from, fps, config: {damping: 13, stiffness: 120}});
  // Barrancas: crece de 0 a 100%
  const barrancasScale = spring({frame: frame - AID_BARRANCAS.from, fps, config: {damping: 13, stiffness: 120}});
  // Chepe: video apaisado 720p, crece de 0 a 100%
  const chepeScale = spring({frame: frame - AID_CHEPE.from, fps, config: {damping: 13, stiffness: 120}});
  // Cierre: crece de 0 a 100%
  const cierreScale = spring({frame: frame - AID_CIERRE.from, fps, config: {damping: 13, stiffness: 120}});
  // Memes de reacción: entran con pop
  const memeHookScale = spring({frame: frame - MEME_HOOK.from, fps, config: {damping: 13, stiffness: 120}});
  const memeWowScale = spring({frame: frame - MEME_WOW.from, fps, config: {damping: 13, stiffness: 120}});
  const memePulgarScale = spring({frame: frame - MEME_PULGAR.from, fps, config: {damping: 13, stiffness: 120}});

  // Poses de Mapi: entran con un pop (escala rápida) al cambiar
  const poseScale = (w: {from: number; to: number}) =>
    spring({frame: frame - w.from, fps, config: {damping: 12, stiffness: 160}});

  const mapiPose =
    frame < POSE_SENALANDO.from
      ? {src: 'mapi/sorprendida.png', scale: poseScale(POSE_SORPRENDIDA)}
      : frame < POSE_RIENDO.from
        ? {src: 'mapi/senalando.png', scale: poseScale(POSE_SENALANDO)}
        : frame < POSE_ASOMBRADA.from
          ? {src: 'mapi/riendo.png', scale: poseScale(POSE_RIENDO)}
          : frame < POSE_GUINO.from
            ? {src: 'mapi/asombrada.png', scale: poseScale(POSE_ASOMBRADA)}
            : frame < POSE_PULGAR.from
              ? {src: 'mapi/guino.png', scale: poseScale(POSE_GUINO)}
              : {src: 'mapi/pulgar.png', scale: poseScale(POSE_PULGAR)};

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

      {/* Gancho en texto grande arriba */}
      {frame >= 21 && frame < AID_DATOS.from && (
        <div style={{position: 'absolute', left: 0, top: 110, width: W, textAlign: 'center', color: '#fff', fontSize: 84, fontWeight: 900, textShadow: '0 4px 24px rgba(0,0,0,0.8)'}}>
          ¿SABÍAS QUE...?
        </div>
      )}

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

      {/* 2. Perrito en vertical: detrás de Mapi, crece de 0 a 100% */}
      {inWindow(AID_PERRITO) && (
        <div style={{position: 'absolute', left: 0, top: 199, width: 1080, height: 1522, transform: `scale(${perritoScale})`, transformOrigin: '540px 960px', opacity: fadeOut(AID_PERRITO)}}>
          <Img src={staticFile('assets/ayudas/chihuahua20/perrito.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 800}}>La raza más pequeña del mundo</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>El perrito chihuahua</div>
          </div>
        </div>
      )}

      {/* 3. Barrancas del Cobre (panorámica 2:1): crece de 0 a 100% */}
      {inWindow(AID_BARRANCAS) && (
        <div style={{position: 'absolute', left: 90, top: 260, width: 900, transform: `scale(${barrancasScale})`, transformOrigin: '450px 225px', opacity: fadeOut(AID_BARRANCAS)}}>
          <Img src={staticFile('assets/ayudas/chihuahua20/barrancas.jpg')} style={{width: 900, height: 450, objectFit: 'cover', borderRadius: 24, border: '3px solid rgba(255,201,77,0.7)', boxShadow: '0 8px 40px rgba(0,0,0,0.55)'}} />
          <div style={{...CHIP, marginTop: 16, textAlign: 'center'}}>
            <div style={{fontSize: 36, fontWeight: 800}}>Barrancas del Cobre</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>4 veces más grande que el Gran Cañón</div>
          </div>
        </div>
      )}

      {/* 4. Tren Chepe: corte rápido foto (tren real) -> video (cañón al atardecer),
          mismo chip, cada entrada con su pop */}
      {frame >= AID_CHEPE.from && frame < AID_CHEPE.to && (
        <div style={{position: 'absolute', left: 0, top: 480, width: 1080, opacity: fadeOut(AID_CHEPE)}}>
          <div style={{...CHIP, marginLeft: 90, marginRight: 90, textAlign: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 800}}>El tren Chepe</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>86 túneles y 37 puentes por la sierra</div>
          </div>
        </div>
      )}
      {frame >= AID_CHEPE.from && frame < AID_CHEPE.from + 60 && (
        <div style={{position: 'absolute', left: 0, top: 660, width: 1080, transform: `scale(${chepeScale})`, transformOrigin: '540px 405px', opacity: fadeOut(AID_CHEPE)}}>
          <Img src={staticFile('assets/ayudas/chihuahua20/tren.jpg')} style={{width: 1080, height: 810, objectFit: 'cover', border: '3px solid rgba(255,201,77,0.7)', boxSizing: 'border-box'}} />
        </div>
      )}
      {frame >= AID_CHEPE.from + 60 && frame < AID_CHEPE.to && (
        <div style={{position: 'absolute', left: 0, top: 660, width: 1080, transform: `scale(${chepeScale})`, transformOrigin: '540px 405px', opacity: fadeOut(AID_CHEPE)}}>
          <Sequence from={AID_CHEPE.from + 60} durationInFrames={AID_CHEPE.to - AID_CHEPE.from - 60}>
            <OffthreadVideo
              src={staticFile('assets/ayudas/chihuahua20/chepe-720.mp4')}
              muted
              style={{width: 1080, height: 810, objectFit: 'cover', border: '3px solid rgba(255,201,77,0.7)', boxSizing: 'border-box'}}
            />
          </Sequence>
        </div>
      )}

      {/* 5. Cierre: pregunta al público (subido para no taparlo con el meme) */}
      {inWindow(AID_CIERRE) && (
        <div style={{position: 'absolute', left: 0, top: 560, width: W, textAlign: 'center', transform: `scale(${cierreScale})`, transformOrigin: '540px 100px', opacity: fadeOut(AID_CIERRE)}}>
          <div style={{display: 'inline-block', ...CHIP, padding: '30px 48px'}}>
            <div style={{fontSize: 64, fontWeight: 900, color: '#ffc94d'}}>¿Te subirías?</div>
            <div style={{fontSize: 30, marginTop: 8, opacity: 0.9}}>Cuéntame en los comentarios</div>
          </div>
        </div>
      )}

      {/* --- MEMES DE REACCIÓN (estilo Dankev) --- */}
      {/* 1. Gancho: Kramer mind blown (Giphy), a la izquierda, encima de Mapi */}
      {inWindow(MEME_HOOK) && (
        <div style={{position: 'absolute', left: 60, top: 898, width: 400, transform: `scale(${memeHookScale})`, transformOrigin: '200px 141px', opacity: fadeOut(MEME_HOOK)}}>
          <Sequence from={MEME_HOOK.from} durationInFrames={MEME_HOOK.to - MEME_HOOK.from}>
            <OffthreadVideo
              src={staticFile('assets/ayudas/chihuahua20/meme-mindblown.mp4')}
              muted
              style={{width: 400, height: 282, objectFit: 'cover', borderRadius: 16, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
            />
          </Sequence>
        </div>
      )}
      {/* 2. Barrancas: Eddy Wally Wow (Vlipsy, en silencio), a la izquierda, encima de Mapi */}
      {inWindow(MEME_WOW) && (
        <div style={{position: 'absolute', left: 60, top: 955, width: 400, transform: `scale(${memeWowScale})`, transformOrigin: '200px 112px', opacity: fadeOut(MEME_WOW)}}>
          <Sequence from={MEME_WOW.from} durationInFrames={MEME_WOW.to - MEME_WOW.from}>
            <OffthreadVideo
              src={staticFile('assets/ayudas/chihuahua20/meme-wow-corto.mp4')}
              muted
              style={{width: 400, height: 225, objectFit: 'cover', borderRadius: 16, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
            />
          </Sequence>
        </div>
      )}
      {/* 3. Cierre: pulgar arriba (Giphy), a la izquierda, encima de Mapi */}
      {inWindow(MEME_PULGAR) && (
        <div style={{position: 'absolute', left: 60, top: 780, width: 400, transform: `scale(${memePulgarScale})`, transformOrigin: '200px 200px', opacity: fadeOut(MEME_PULGAR)}}>
          <Sequence from={MEME_PULGAR.from} durationInFrames={MEME_PULGAR.to - MEME_PULGAR.from}>
            <OffthreadVideo
              src={staticFile('assets/ayudas/chihuahua20/meme-pulgar.mp4')}
              muted
              style={{width: 400, height: 400, objectFit: 'cover', borderRadius: 16, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
            />
          </Sequence>
        </div>
      )}

      {/* Narración única (voz Dankev) */}
      <Sequence from={21} durationInFrames={CH20_TOTAL - 21}>
        <Audio src={staticFile('assets/narracion-chihuahua-20.mp3')} volume={1} />
      </Sequence>
      {/* Sonidos: SOLO pop al entrar cada imagen o video */}
      {[0, MEME_HOOK.from, AID_DATOS.from, AID_PERRITO.from, AID_BARRANCAS.from, MEME_WOW.from, AID_CHEPE.from, AID_CHEPE.from + 60, AID_CIERRE.from].map((f) => (
        <Sequence key={f} from={f} durationInFrames={15}>
          <Audio src={staticFile('assets/sfx/short-pop.wav')} volume={0.6} />
        </Sequence>
      ))}

      {/* Mapi de mascota, delante del mapa y de las ayudas, con la pose
          que le toca a lo que se está narrando */}
      <Img
        src={staticFile(`assets/${mapiPose.src}`)}
        style={{position: 'absolute', left: POSE_X, top: POSE_Y, width: POSE_W, height: POSE_W, transform: `scale(${mapiPose.scale})`, transformOrigin: '340px 340px'}}
      />
    </AbsoluteFill>
  );
};
