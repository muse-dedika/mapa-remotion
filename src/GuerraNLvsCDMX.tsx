import React, {useMemo} from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Loop,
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

// Video de ~40 s: guerra hipotética Monterrey (Nuevo León) vs CDMX.
// Una sola voz (Dankev), Mapi grande a la izquierda (680 px), globo
// QUIETO al enfocar (sin deriva), solo pop al entrar cada imagen/video,
// memes a la izquierda encima de Mapi. Sin gatitos.
// Los dos bandos: Nuevo León en dorado, CDMX en rojo. La CDMX es tan
// pequeña que en el acercamiento se marca con un anillo pulsante.

// ---------- Tiempos (30 fps, 1560 frames = 52 s) ----------
// a) mapa abierto: 0-45 | b) viaje a México: 45-105 | c) México con bandera: 105-180
// acercamiento a México: 180-225 | d) los dos bandos marcados: 225-540
// e) viaje a NL: 540-600 | NL grande: 600-780 | f) viaje a CDMX: 780-840
// CDMX grande: 840-1020 | g) regreso a México: 1020-1080 | México, los dos bandos: 1080-1560
export const GUERRA_FPS = 30;
const INTRO = 45;
const TRAVEL_MX = 60;
const SHOT_MX = 75;
const ZOOM_MX = 45;
const F_MX = INTRO + TRAVEL_MX; // 105: llegada a México
const F_ZOOM = F_MX + SHOT_MX; // 180: empieza el acercamiento a México
const F_TEAMS = F_ZOOM + ZOOM_MX; // 225: México grande, los dos bandos marcados
const F_NL_T = 540; // viaje a Nuevo León
const F_NL = 600; // llegada a NL
const F_CDMX_T = 780; // viaje a CDMX
const F_CDMX = 840; // llegada a CDMX
const F_BACK_T = 1020; // regreso a México
const F_BACK = 1080; // México de nuevo, los dos bandos
export const GUERRA_TOTAL = 1560; // 52 s

// Ayudas visuales (fotogramas de inicio y fin)
const AID_TERRITORIO = {from: 600, to: 780}; // foto Monterrey + chip
const AID_GENTE = {from: 840, to: 1020}; // foto CDMX + chip
const AID_PIB = {from: 1080, to: 1260}; // tarjeta PIB (barras)
const AID_CIERRE = {from: 1350, to: 1560}; // pregunta al público

// Memes de reacción (estilo Dankev): GRANDES y CENTRADOS, 3 s cada uno,
// entran con pop, en silencio mientras narra la voz. Regla de la usuaria:
// no solo GIFs cortitos en la esquina, que se vean y duren un poquito más.
const MEME_QUESADILLA = {from: 180, to: 270}; // quesadilla (Giphy)
const MEME_ALI = {from: 380, to: 470}; // Muhammad Ali (Giphy)
const MEME_APLAUSOS = {from: 1000, to: 1090}; // ovación (Giphy)
const MEME_DINERO = {from: 1260, to: 1350}; // lluvia de dinero (Giphy)
const MEME_WILL = {from: 1420, to: 1510}; // Will Smith confundido (Giphy)

// Duración REAL de cada clip en fotogramas (30 fps). El Loop debe durar
// exactamente lo que dura el clip: si la ventana es más larga que el clip,
// el meme se queda congelado en su último fotograma hasta que termina la
// ventana. Medido con ffprobe 2026-11-30.
const LOOP_QUESADILLA = 126; // 4.2 s
const LOOP_ALI = 34; // 1.13 s
const LOOP_APLAUSOS = 36; // 1.2 s
const LOOP_DINERO = 28; // 0.93 s
const LOOP_WILL = 36; // 1.2 s

// Poses de Mapi (fondo transparente, esquina inferior izquierda, 680 px)
const POSE_SORPRENDIDA = {from: 0, to: 225};
const POSE_SENALANDO = {from: 225, to: 540};
const POSE_ASOMBRADA = {from: 540, to: 780};
const POSE_RIENDO = {from: 780, to: 1020};
const POSE_GUINO = {from: 1020, to: 1080};
const POSE_SENALANDO2 = {from: 1080, to: 1320};
const POSE_PULGAR = {from: 1320, to: 1560};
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
const NL_COLOR = '#ffc94d'; // Nuevo León: dorado
const CDMX_COLOR = '#ff5a5a'; // CDMX: rojo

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
const NL = STATES.find((s) => s.properties.name === 'Nuevo León')!;
const CDMX = STATES.find((s) => s.properties.name === 'Ciudad de México')!;
const NL_CENTER: [number, number] = [-99.84, 25.47];
const CDMX_CENTER: [number, number] = [-99.09, 19.28];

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
const CAM_NL: Cam = {
  lon: NL_CENTER[0],
  lat: NL_CENTER[1],
  R: fitR(NL, NL_CENTER, 0.9, 0.55, 1.3, 18),
};
// La CDMX es demasiado pequeña para un zoom a pantalla completa en el
// globo ortográfico: acercamiento moderado + anillo pulsante que la marca.
const CAM_CDMX: Cam = {lon: CDMX_CENTER[0], lat: CDMX_CENTER[1], R: CAM_MX.R * 2.2};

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
  if (f < F_TEAMS) {
    const t = ease((f - F_ZOOM) / ZOOM_MX);
    return {
      lon: lerp(CAM_MX.lon, CAM_MX_CLOSE.lon, t),
      lat: lerp(CAM_MX.lat, CAM_MX_CLOSE.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX.R), Math.log(CAM_MX_CLOSE.R), t)),
    };
  }
  if (f < F_NL_T) {
    return CAM_MX_CLOSE;
  }
  if (f < F_NL) {
    const t = ease((f - F_NL_T) / (F_NL - F_NL_T));
    const dip = Math.sin(Math.PI * t) * 0.1;
    return {
      lon: lerp(CAM_MX_CLOSE.lon, unwrap(CAM_NL.lon, CAM_MX_CLOSE.lon), t),
      lat: lerp(CAM_MX_CLOSE.lat, CAM_NL.lat, t),
      R: Math.exp(lerp(Math.log(CAM_MX_CLOSE.R), Math.log(CAM_NL.R), t) - dip),
    };
  }
  if (f < F_CDMX_T) {
    return {lon: CAM_NL.lon, lat: CAM_NL.lat, R: CAM_NL.R};
  }
  if (f < F_CDMX) {
    const t = ease((f - F_CDMX_T) / (F_CDMX - F_CDMX_T));
    const dip = Math.sin(Math.PI * t) * 0.1;
    return {
      lon: lerp(CAM_NL.lon, unwrap(CAM_CDMX.lon, CAM_NL.lon), t),
      lat: lerp(CAM_NL.lat, CAM_CDMX.lat, t),
      R: Math.exp(lerp(Math.log(CAM_NL.R), Math.log(CAM_CDMX.R), t) - dip),
    };
  }
  if (f < F_BACK_T) {
    return {lon: CAM_CDMX.lon, lat: CAM_CDMX.lat, R: CAM_CDMX.R};
  }
  if (f < F_BACK) {
    const t = ease((f - F_BACK_T) / (F_BACK - F_BACK_T));
    const dip = Math.sin(Math.PI * t) * 0.1;
    return {
      lon: lerp(CAM_CDMX.lon, unwrap(CAM_MX_CLOSE.lon, CAM_CDMX.lon), t),
      lat: lerp(CAM_CDMX.lat, CAM_MX_CLOSE.lat, t),
      R: Math.exp(lerp(Math.log(CAM_CDMX.R), Math.log(CAM_MX_CLOSE.R), t) - dip),
    };
  }
  return {lon: CAM_MX_CLOSE.lon, lat: CAM_MX_CLOSE.lat, R: CAM_MX_CLOSE.R};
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

export const GuerraNLvsCDMX: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cam = getCam(frame);

  const projection = useMemo(() => geoOrthographic().clipAngle(90).translate([CX, CY]), []);
  projection.scale(cam.R).rotate([-cam.lon, -cam.lat, 0]);
  const path = geoPath(projection).digits(1);
  const gratD = path(GRAT) ?? '';

  // Bandera de México: aparece poco antes de llegar y se queda en el resto
  // del país durante todo el video. Los estados van encima en color.
  const flagOpacity = Easing.out(Easing.cubic)(clamp((frame - (F_MX - 18)) / 28, 0, 1));
  const statesOpacity = Easing.out(Easing.cubic)(clamp((frame - F_ZOOM) / 30, 0, 1));
  const teamsOpacity = Easing.out(Easing.cubic)(clamp((frame - F_TEAMS) / 28, 0, 1));

  const camPos: [number, number] = [cam.lon, cam.lat];
  const draw = INFO.map((o) => {
    const far = geoDistance(o.centroid, camPos) > Math.PI / 2 + 0.3;
    if (far) return null;
    const d = path(o.f);
    return d ? {o, d} : null;
  }).filter(Boolean) as {o: (typeof INFO)[number]; d: string}[];

  const mxD = path(mxInfo.f) ?? '';
  const nlD = path(NL) ?? '';
  const cdmxD = path(CDMX) ?? '';
  const mxBounds = path.bounds(mxInfo.f);
  const fadeAll = interpolate(frame, [GUERRA_TOTAL - 18, GUERRA_TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // Posición en pantalla de la CDMX, para el anillo que la marca
  const cdmxXY = projection(CDMX_CENTER) as [number, number] | null;
  const ringOn = (frame >= F_CDMX_T && frame < F_BACK) || frame >= 1000;
  const ringR = 46 + Math.sin(frame / 8) * 9;

  // --- Entradas de las ayudas ---
  const inWindow = (w: {from: number; to: number}) => frame >= w.from && frame < w.to;
  const fadeOut = (w: {from: number; to: number}) =>
    1 - Easing.inOut(Easing.cubic)(clamp((frame - (w.to - 12)) / 12, 0, 1));
  // Tarjeta PIB: entra desde la derecha
  const pibX = interpolate(frame, [AID_PIB.from, AID_PIB.from + 25], [W, 90], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  // Fotos verticales: crecen de 0 a 100%
  const territorioScale = spring({frame: frame - AID_TERRITORIO.from, fps, config: {damping: 13, stiffness: 120}});
  const genteScale = spring({frame: frame - AID_GENTE.from, fps, config: {damping: 13, stiffness: 120}});
  // Cierre: crece de 0 a 100%
  const cierreScale = spring({frame: frame - AID_CIERRE.from, fps, config: {damping: 13, stiffness: 120}});
  // Memes de reacción: entran con pop
  const memeScale = (w: {from: number; to: number}) =>
    spring({frame: frame - w.from, fps, config: {damping: 13, stiffness: 120}});

  // Poses de Mapi: entran con un pop (escala rápida) al cambiar
  const poseScale = (w: {from: number; to: number}) =>
    spring({frame: frame - w.from, fps, config: {damping: 12, stiffness: 160}});

  const mapiPose =
    frame < POSE_SENALANDO.from
      ? {src: 'mapi/sorprendida.png', scale: poseScale(POSE_SORPRENDIDA)}
      : frame < POSE_ASOMBRADA.from
        ? {src: 'mapi/senalando.png', scale: poseScale(POSE_SENALANDO)}
        : frame < POSE_RIENDO.from
          ? {src: 'mapi/asombrada.png', scale: poseScale(POSE_ASOMBRADA)}
          : frame < POSE_GUINO.from
            ? {src: 'mapi/riendo.png', scale: poseScale(POSE_RIENDO)}
            : frame < POSE_SENALANDO2.from
              ? {src: 'mapi/guino.png', scale: poseScale(POSE_GUINO)}
              : frame < POSE_PULGAR.from
                ? {src: 'mapi/senalando.png', scale: poseScale(POSE_SENALANDO2)}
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

      {/* Estados de México */}
      {statesOpacity > 0.01 && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: statesOpacity}}>
          {STATES.map((s) => {
            const d = path(s);
            if (!d) return null;
            return <path key={s.properties.name} d={d} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.4)" strokeWidth={1} strokeLinejoin="round" />;
          })}
        </svg>
      )}
      {/* Los dos bandos: Nuevo León en dorado, CDMX en rojo */}
      {teamsOpacity > 0.01 && nlD && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: teamsOpacity}}>
          <defs>
            <filter id="g-glow-nl"><feGaussianBlur stdDeviation="6" /></filter>
          </defs>
          <path d={nlD} fill={NL_COLOR} fillOpacity={0.92} />
          <path d={nlD} fill="none" stroke="#ffe9a8" strokeWidth={clamp(cam.R / 250, 2, 6)} filter="url(#g-glow-nl)" opacity={0.9} />
          <path d={nlD} fill="none" stroke="#ffffff" strokeWidth={clamp(cam.R / 300, 1.5, 4)} strokeLinejoin="round" />
        </svg>
      )}
      {teamsOpacity > 0.01 && cdmxD && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: teamsOpacity}}>
          <path d={cdmxD} fill={CDMX_COLOR} fillOpacity={0.95} />
          <path d={cdmxD} fill="none" stroke="#ffffff" strokeWidth={2} strokeLinejoin="round" />
        </svg>
      )}
      {/* Anillo pulsante sobre la CDMX (es muy pequeña para verla sola) */}
      {ringOn && cdmxXY && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
          <defs>
            <filter id="g-glow-ring"><feGaussianBlur stdDeviation="5" /></filter>
          </defs>
          <circle cx={cdmxXY[0]} cy={cdmxXY[1]} r={ringR} fill="none" stroke="#ff5a5a" strokeWidth={10} opacity={0.35} filter="url(#g-glow-ring)" />
          <circle cx={cdmxXY[0]} cy={cdmxXY[1]} r={ringR} fill="none" stroke="#ff8a8a" strokeWidth={4} opacity={0.95} />
          <circle cx={cdmxXY[0]} cy={cdmxXY[1]} r={7} fill="#ff5a5a" stroke="#fff" strokeWidth={2} />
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

      {/* Gancho en texto grande arriba (cuando la narración dice "¿Qué pasaría si...?") */}
      {frame >= 363 && frame < 540 && (
        <div style={{position: 'absolute', left: 0, top: 110, width: W, textAlign: 'center', color: '#fff', fontSize: 72, fontWeight: 900, textShadow: '0 4px 24px rgba(0,0,0,0.8)'}}>
          ¿MONTERREY VS CDMX?
        </div>
      )}

      {/* --- AYUDAS VISUALES --- */}
      {/* 1. Round 1, territorio: foto de Monterrey en vertical + chip */}
      {inWindow(AID_TERRITORIO) && (
        <div style={{position: 'absolute', left: 0, top: 199, width: 1080, height: 1522, transform: `scale(${territorioScale})`, transformOrigin: '540px 960px', opacity: fadeOut(AID_TERRITORIO)}}>
          <Img src={staticFile('assets/ayudas/guerra-nl-cdmx/monterrey.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 800}}>Territorio: 64,156 km²</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>Nuevo León es 43 veces más grande que la CDMX</div>
          </div>
        </div>
      )}

      {/* 2. Round 2, gente: foto de la CDMX en vertical + chip */}
      {inWindow(AID_GENTE) && (
        <div style={{position: 'absolute', left: 0, top: 199, width: 1080, height: 1522, transform: `scale(${genteScale})`, transformOrigin: '540px 960px', opacity: fadeOut(AID_GENTE)}}>
          <Img src={staticFile('assets/ayudas/guerra-nl-cdmx/cdmx.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
          <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
            <div style={{fontSize: 38, fontWeight: 800}}>Población: 9.2 millones</div>
            <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>Zona metropolitana: 21 millones contra 5</div>
          </div>
        </div>
      )}

      {/* 3. Round 3, dinero: tarjeta PIB con barras, entra desde la derecha */}
      {inWindow(AID_PIB) && (
        <div style={{...CHIP, position: 'absolute', left: pibX, top: 380, width: 900, opacity: fadeOut(AID_PIB)}}>
          <div style={{fontSize: 40, fontWeight: 800}}>Dinero: ¿quién aporta más al PIB?</div>
          <div style={{fontSize: 34, fontWeight: 700, marginTop: 16, color: '#ffc94d'}}>Nuevo León — 8%</div>
          <div style={{marginTop: 8, height: 22, background: 'rgba(255,255,255,0.15)', borderRadius: 11, overflow: 'hidden'}}>
            <div style={{width: '53%', height: '100%', background: '#ffc94d', borderRadius: 11}} />
          </div>
          <div style={{fontSize: 34, fontWeight: 700, marginTop: 16, color: '#ff8a8a'}}>CDMX — casi 15%</div>
          <div style={{marginTop: 8, height: 22, background: 'rgba(255,255,255,0.15)', borderRadius: 11, overflow: 'hidden'}}>
            <div style={{width: '100%', height: '100%', background: '#ff5a5a', borderRadius: 11}} />
          </div>
          <div style={{fontSize: 30, fontWeight: 800, marginTop: 16, color: '#fff'}}>¡El doble!</div>
        </div>
      )}

      {/* 4. Cierre: pregunta al público (subido para dejarle espacio al meme grande) */}
      {inWindow(AID_CIERRE) && (
        <div style={{position: 'absolute', left: 0, top: 200, width: W, textAlign: 'center', transform: `scale(${cierreScale})`, transformOrigin: '540px 100px', opacity: fadeOut(AID_CIERRE)}}>
          <div style={{display: 'inline-block', ...CHIP, padding: '30px 48px'}}>
            <div style={{fontSize: 64, fontWeight: 900, color: '#ffc94d'}}>¿Tú de qué lado estás?</div>
            <div style={{fontSize: 30, marginTop: 8, opacity: 0.9}}>Cuéntame en los comentarios</div>
          </div>
        </div>
      )}

      {/* --- MEMES DE REACCIÓN (estilo Dankev): MUY GRANDES y CENTRADOS, 3 s --- */}
      {/* 0. Intro: quesadilla (Giphy), centrada, encima de Mapi */}
      {inWindow(MEME_QUESADILLA) && (
        <div style={{position: 'absolute', left: 90, top: 300, width: 900, transform: `scale(${memeScale(MEME_QUESADILLA)})`, transformOrigin: '450px 450px', opacity: fadeOut(MEME_QUESADILLA)}}>
          <Sequence from={MEME_QUESADILLA.from} durationInFrames={MEME_QUESADILLA.to - MEME_QUESADILLA.from}>
            <Loop durationInFrames={LOOP_QUESADILLA}>
              <OffthreadVideo
                src={staticFile('assets/ayudas/guerra-nl-cdmx/meme-quesadilla.mp4')}
                muted
                style={{width: 900, height: 900, objectFit: 'cover', borderRadius: 20, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
              />
            </Loop>
          </Sequence>
        </div>
      )}
      {/* 1. Gancho: Muhammad Ali (Giphy), centrado, encima de Mapi */}
      {inWindow(MEME_ALI) && (
        <div style={{position: 'absolute', left: 90, top: 480, width: 900, transform: `scale(${memeScale(MEME_ALI)})`, transformOrigin: '450px 340px', opacity: fadeOut(MEME_ALI)}}>
          <Sequence from={MEME_ALI.from} durationInFrames={MEME_ALI.to - MEME_ALI.from}>
            <Loop durationInFrames={LOOP_ALI}>
              <OffthreadVideo
                src={staticFile('assets/ayudas/guerra-nl-cdmx/meme-ali.mp4')}
                muted
                style={{width: 900, height: 679, objectFit: 'cover', borderRadius: 20, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
              />
            </Loop>
          </Sequence>
        </div>
      )}
      {/* 2. Round 2: ovación (Giphy), centrada, encima de Mapi */}
      {inWindow(MEME_APLAUSOS) && (
        <div style={{position: 'absolute', left: 90, top: 700, width: 900, transform: `scale(${memeScale(MEME_APLAUSOS)})`, transformOrigin: '450px 248px', opacity: fadeOut(MEME_APLAUSOS)}}>
          <Sequence from={MEME_APLAUSOS.from} durationInFrames={MEME_APLAUSOS.to - MEME_APLAUSOS.from}>
            <Loop durationInFrames={LOOP_APLAUSOS}>
              <OffthreadVideo
                src={staticFile('assets/ayudas/guerra-nl-cdmx/meme-aplausos.mp4')}
                muted
                style={{width: 900, height: 495, objectFit: 'cover', borderRadius: 20, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
              />
            </Loop>
          </Sequence>
        </div>
      )}
      {/* 3. Round 3: lluvia de dinero (Giphy), centrada, encima de Mapi */}
      {inWindow(MEME_DINERO) && (
        <div style={{position: 'absolute', left: 90, top: 700, width: 900, transform: `scale(${memeScale(MEME_DINERO)})`, transformOrigin: '450px 253px', opacity: fadeOut(MEME_DINERO)}}>
          <Sequence from={MEME_DINERO.from} durationInFrames={MEME_DINERO.to - MEME_DINERO.from}>
            <Loop durationInFrames={LOOP_DINERO}>
              <OffthreadVideo
                src={staticFile('assets/ayudas/guerra-nl-cdmx/meme-dinero.mp4')}
                muted
                style={{width: 900, height: 506, objectFit: 'cover', borderRadius: 20, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
              />
            </Loop>
          </Sequence>
        </div>
      )}
      {/* 4. Veredicto: Will Smith confundido (Giphy), centrado, encima de Mapi */}
      {inWindow(MEME_WILL) && (
        <div style={{position: 'absolute', left: 90, top: 450, width: 900, transform: `scale(${memeScale(MEME_WILL)})`, transformOrigin: '450px 358px', opacity: fadeOut(MEME_WILL)}}>
          <Sequence from={MEME_WILL.from} durationInFrames={MEME_WILL.to - MEME_WILL.from}>
            <Loop durationInFrames={LOOP_WILL}>
              <OffthreadVideo
                src={staticFile('assets/ayudas/guerra-nl-cdmx/meme-will-smith.mp4')}
                muted
                style={{width: 900, height: 716, objectFit: 'cover', borderRadius: 20, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
              />
            </Loop>
          </Sequence>
        </div>
      )}

      {/* Narración única (voz Dankev) */}
      <Sequence from={21} durationInFrames={GUERRA_TOTAL - 21}>
        <Audio src={staticFile('assets/narracion-guerra-nl-cdmx.mp3')} volume={1} />
      </Sequence>
      {/* Sonidos: SOLO pop al entrar cada imagen o video */}
      {[0, MEME_QUESADILLA.from, F_TEAMS, MEME_ALI.from, F_NL_T, AID_TERRITORIO.from, F_CDMX_T, AID_GENTE.from, MEME_APLAUSOS.from, F_BACK, AID_PIB.from, MEME_DINERO.from, AID_CIERRE.from, MEME_WILL.from].map((f) => (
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
