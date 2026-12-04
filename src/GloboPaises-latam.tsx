import React, {useMemo} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {geoArea, geoCentroid, geoDistance, geoGraticule10, geoOrthographic, geoPath} from 'd3-geo';
import {feature} from 'topojson-client';
import countries50 from 'world-atlas/countries-50m.json';

// =================== EDITA AQUÍ ===================
export type Pais = {
  name: string; // nombre en inglés tal como está en world-atlas
  code: string; // archivo de bandera: public/flags/<code>.png
  label: string; // (sin uso visual, solo referencia)
  sub: string; // (sin uso visual, solo referencia)
  zoom?: number; // multiplicador de zoom solo para este país (1 = normal, 1.3 = más cerca, 0.8 = más lejos)
  center?: [number, number]; // [longitud, latitud] para enfocar otro punto del país (por defecto su centro)
};
// name = nombre en inglés (world-atlas) · code = bandera en public/flags/<code>.png
export const PAISES: Pais[] = [
  {name: 'Mexico', code: 'mx', label: 'MÉXICO', sub: 'Ciudad de México'},
  {name: 'Guatemala', code: 'gt', label: 'GUATEMALA', sub: 'Ciudad de Guatemala'},
  {name: 'Colombia', code: 'co', label: 'COLOMBIA', sub: 'Bogotá'},
  {name: 'Venezuela', code: 've', label: 'VENEZUELA', sub: 'Caracas'},
  {name: 'Ecuador', code: 'ec', label: 'ECUADOR', sub: 'Quito'},
  {name: 'Brazil', code: 'br', label: 'BRASIL', sub: 'Brasilia'},
  {name: 'Paraguay', code: 'py', label: 'PARAGUAY', sub: 'Asunción'},
  {name: 'Argentina', code: 'ar', label: 'ARGENTINA', sub: 'Buenos Aires'},
];
export const G_FPS = 30;
const INTRO = 45; // frames antes de empezar el primer país
const SHOT = 120; // duración por país
const TRAVEL = 55; // viaje de cámara entre países
const OUTRO = 90; // zoom out final
const DRIFT = 0.04; // giro lento del globo (grados por frame) mientras se queda en un país
const DIP = 0.9; // cuánto se aleja la cámara a mitad del viaje entre países (más = más zoom out)
const FILL_W = 0.88; // fracción del ancho de pantalla que debe ocupar el país al enfocarlo
const FILL_H = 0.5; // fracción del alto de pantalla máxima que puede ocupar el país
export const G_TOTAL = INTRO + PAISES.length * SHOT + OUTRO;
// ==================================================

const W = 1080;
const H = 1920;
const CX = 540;
const CY = 930;
const R0 = 680; // globo casi a pantalla completa (diámetro 1360 en 1080 de ancho)
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const PALETTE = ['#ff7a59', '#ffc145', '#5fd38d', '#4fc3f7', '#b388ff', '#ff6fae', '#7ee0d1', '#f2a65a', '#9be564', '#6c8cff'];

const FEATS: any[] = ((feature(countries50 as any, (countries50 as any).objects.countries) as any).features as any[]).filter(
  (f) => f.properties.name !== 'Antarctica'
);
const GRAT = geoGraticule10();
const INFO = FEATS.map((f, i) => ({
  f,
  centroid: geoCentroid(f) as [number, number],
  area: geoArea(f),
  color: PALETTE[(Number(f.id) || i) % PALETTE.length],
}));
const byName = (n: string) => {
  const o = INFO.find((x) => x.f.properties.name === n);
  if (!o) throw new Error(`No encontré el país "${n}" en world-atlas`);
  return o;
};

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

const TARGETS: Cam[] = PAISES.map((p) => {
  const o = byName(p.name);
  const c = p.center ?? o.centroid;
  const proj = geoOrthographic().rotate([-c[0], -c[1], 0]).scale(R0).translate([0, 0]).clipAngle(90);
  const [[x0, y0], [x1, y1]] = geoPath(proj).bounds(o.f);
  const bw = Math.max(x1 - x0, 1);
  const bh = Math.max(y1 - y0, 1);
  return {lon: c[0], lat: c[1], R: clamp(R0 * Math.min((W * FILL_W) / bw, (H * FILL_H) / bh), R0 * 1.3, R0 * 6) * (p.zoom ?? 1)};
});

const SEGS: {from: Cam; to: Cam}[] = [];
let prevCam: Cam = {lon: TARGETS[0].lon - 110, lat: 12, R: R0};
TARGETS.forEach((t) => {
  const to = {...t, lon: unwrap(t.lon, prevCam.lon)};
  SEGS.push({from: prevCam, to});
  prevCam = {lon: to.lon + (SHOT - TRAVEL) * DRIFT, lat: to.lat, R: to.R * 1.06};
});
const END_CAM: Cam = {lon: unwrap(-68, prevCam.lon), lat: -5, R: R0 * 0.95};
const LAST_CAM = prevCam;

const startT = (i: number) => (i === 0 ? 0 : INTRO + i * SHOT);
const arriveT = (i: number) => INTRO + i * SHOT + TRAVEL;
const outroT = INTRO + PAISES.length * SHOT;

const getCam = (f: number): Cam => {
  if (f >= outroT) {
    const t = ease(clamp((f - outroT) / OUTRO, 0, 1));
    return {
      lon: lerp(LAST_CAM.lon, END_CAM.lon, t) + (f - outroT) * 0.03,
      lat: lerp(LAST_CAM.lat, END_CAM.lat, t),
      R: Math.exp(lerp(Math.log(LAST_CAM.R), Math.log(END_CAM.R), t)),
    };
  }
  let i = 0;
  for (let k = 0; k < SEGS.length; k++) if (f >= startT(k)) i = k;
  const {from, to} = SEGS[i];
  const s0 = startT(i);
  const a = arriveT(i);
  if (f < a) {
    const t = ease((f - s0) / (a - s0));
    const dip = i === 0 ? 0.15 : DIP;
    return {
      lon: lerp(from.lon, to.lon, t),
      lat: lerp(from.lat, to.lat, t),
      R: Math.max(R0 * 0.9, Math.exp(lerp(Math.log(from.R), Math.log(to.R), t) - Math.sin(Math.PI * t) * dip)),
    };
  }
  const h = clamp((f - a) / (SHOT - TRAVEL), 0, 1);
  return {lon: to.lon + (f - a) * DRIFT, lat: to.lat, R: to.R * (1 + 0.06 * h)};
};

// estrellas fijas
const STARS = Array.from({length: 90}, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return {x: r(1) * W, y: r(2) * H, s: 1 + r(3) * 2.2, p: r(4) * 6.28};
});

export const GloboPaises: React.FC<{soloGlobo?: boolean}> = ({soloGlobo = false}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cam = getCam(frame);

  const projection = useMemo(() => geoOrthographic().clipAngle(90).translate([CX, CY]), []);
  projection.scale(cam.R).rotate([-cam.lon, -cam.lat, 0]);
  const path = geoPath(projection).digits(1);
  const gratD = path(GRAT) ?? '';

  // país activo
  const idx = frame >= INTRO ? Math.min(PAISES.length - 1, Math.floor((frame - INTRO) / SHOT)) : -1;
  const inShots = frame >= INTRO && frame < outroT;
  const local = frame - (INTRO + Math.max(idx, 0) * SHOT);
  const revealStart = (i: number) => INTRO + i * SHOT + TRAVEL - 18;
  const revealed = (i: number) => frame >= revealStart(i);
  const reveal = (i: number) => Easing.out(Easing.cubic)(clamp((frame - revealStart(i)) / 28, 0, 1));

  // qué países dibujar
  const hl = new Set(PAISES.map((p) => p.name));
  const camPos: [number, number] = [cam.lon, cam.lat];
  const draw = INFO.map((o) => {
    const far = geoDistance(o.centroid, camPos) > Math.PI / 2 + 0.3;
    if (far && o.area < 0.15) return null;
    const d = path(o.f);
    return d ? {o, d} : null;
  }).filter(Boolean) as {o: (typeof INFO)[number]; d: string}[];

  const fadeAll = interpolate(frame, [G_TOTAL - 18, G_TOTAL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{background: '#02030c', fontFamily: FONT, opacity: fadeAll}}>
      {/* Fondo colorido */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1a1260 0%, #070a2e 50%, #02030c 100%)'}} />
      <div style={{position: 'absolute', left: -450 + Math.sin(frame / 70) * 60, top: -150, width: 1100, height: 1100, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,60,170,0.45) 0%, rgba(255,60,170,0) 65%)'}} />
      <div style={{position: 'absolute', left: 450 + Math.cos(frame / 85) * 60, top: 1050, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,200,230,0.5) 0%, rgba(30,200,230,0) 65%)'}} />
      <div style={{position: 'absolute', left: 200, top: -300 + Math.sin(frame / 95) * 40, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,50,0.28) 0%, rgba(255,190,50,0) 65%)'}} />
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(frame / 25 + s.p))} />
        ))}
      </svg>

      {/* Globo: océano + tierra */}
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        <defs>
          <radialGradient id="g-ocean" cx="36%" cy="28%" r="90%">
            <stop offset="0%" stopColor="#2fd4ff" />
            <stop offset="35%" stopColor="#2f6bff" />
            <stop offset="75%" stopColor="#2a1aa8" />
            <stop offset="100%" stopColor="#0b0a3d" />
          </radialGradient>
          <filter id="g-blur"><feGaussianBlur stdDeviation="18" /></filter>
        </defs>
        <circle cx={CX} cy={CY} r={cam.R + 10} fill="none" stroke="#5fb6ff" strokeWidth={26} opacity={0.6} filter="url(#g-blur)" />
        <circle cx={CX} cy={CY} r={cam.R} fill="url(#g-ocean)" />
        <path d={gratD} fill="none" stroke="rgba(170,220,255,0.3)" strokeWidth={1} />
        {draw.map(({o, d}) => (
          <path key={o.f.id ?? o.f.properties.name} d={d} fill={o.color} fillOpacity={0.92} stroke="rgba(255,255,255,0.85)" strokeWidth={1} strokeLinejoin="round" />
        ))}
      </svg>

      {/* Banderas dentro de cada país */}
      {PAISES.map((p, i) => {
        if (!revealed(i)) return null;
        const o = byName(p.name);
        const d = path(o.f);
        if (!d) return null;
        const [[x0, y0], [x1, y1]] = path.bounds(o.f);
        const rv = reveal(i);
        return (
          <div key={p.code} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `path('${d}')`, opacity: rv}}>
            <Img
              src={staticFile(`flags/${p.code}.png`)}
              style={{position: 'absolute', left: x0, top: y0, width: x1 - x0, height: y1 - y0, objectFit: 'cover', transform: `scale(${1 + (1 - rv) * 0.2})`}}
            />
          </div>
        );
      })}

      {/* Sombreado de esfera, aro y contornos brillantes */}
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
        {PAISES.map((p, i) => {
          if (!revealed(i)) return null;
          const d = path(byName(p.name).f);
          if (!d) return null;
          const rv = reveal(i);
          const sw = clamp(cam.R / 300, 1.5, 4);
          return (
            <g key={p.code} opacity={rv}>
              <path d={d} fill="none" stroke="#7ff3ff" strokeWidth={sw * 2.5} filter="url(#g-glow)" opacity={0.8} />
              <path d={d} fill="none" stroke="#fff" strokeWidth={sw} strokeLinejoin="round" />
            </g>
          );
        })}
        <circle cx={CX} cy={CY} r={cam.R} fill="url(#g-shade)" />
        <circle cx={CX} cy={CY} r={cam.R} fill="none" stroke="url(#g-rim)" strokeWidth={4} />
      </svg>

    </AbsoluteFill>
  );
};
