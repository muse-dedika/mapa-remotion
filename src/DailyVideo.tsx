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
import {DAILY_SPEC} from './dailySpec';

// Composición GENÉRICA para los videos diarios estilo Dankev.
// Todo lo que cambia de un video a otro viene en el spec (JSON):
// cámara, banderas, equipos, ayudas, memes, poses y narración.
// El spec lo genera daily/make_video.py y queda en src/dailySpec.ts
// (también se puede pasar por --props). Reglas del formato aprobado:
// - una sola voz narradora (Dankev), Mapi 680 px abajo a la izquierda
// - globo QUIETO al enfocar (sin deriva): dos paradas seguidas con el
//   mismo objetivo = el globo se queda quieto entre ellas
// - solo pop al entrar cada imagen/video
// - memes 900 px centrados, 3 s; el Loop dura EXACTAMENTE lo que dura
//   el clip real en fotogramas (si no, el meme se congela)

// dx/dy: desplazamiento opcional del centro del globo en pantalla, en
// fracción de R0 (+dx = centro a la derecha, +dy = centro hacia abajo).
// Sirve para que el área detrás de Mapi (abajo a la izquierda) quede en
// océano limpio: al mover el centro, el lugar enfocado se va arriba-derecha
// y el suroeste detrás de Mapi es océano (regla ZONA LIMPIA, 2026-12-04).
// hdx/hdy: lo mismo pero solo para la composición horizontal (los traduce
// build_horizontal.py); si no se ponen, vale dx/dy.
export type CamTarget =
  | {kind: 'globe'; dx?: number; dy?: number; hdx?: number; hdy?: number}
  | {kind: 'country'; name: string; center?: [number, number]; fillW?: number; fillH?: number; zoom?: number; dx?: number; dy?: number; hdx?: number; hdy?: number}
  | {kind: 'state'; name: string; center?: [number, number]; fillW?: number; fillH?: number; dx?: number; dy?: number; hdx?: number; hdy?: number}
  | {kind: 'point'; lon: number; lat: number; country: string; zoom?: number; dx?: number; dy?: number; hdx?: number; hdy?: number};

export type CamStop = {frame: number; target: CamTarget};
export type FlagSpec = {name: string; code: string; from: number};
export type HighlightSpec = {kind: 'state' | 'country'; name: string; color: string; from: number; to?: number};
export type RingSpec = {lon: number; lat: number; color: string; from: number; to: number};
export type ChipSpec = {title: string; sub?: string};
export type AidSpec =
  | {kind: 'photo-full'; from: number; to: number; src: string; chip: ChipSpec; hsrc?: string}
  | {kind: 'photo-box'; from: number; to: number; src: string; chip: ChipSpec; top?: number; hsrc?: string}
  | {kind: 'card-bars'; from: number; to: number; title: string; rows: {label: string; pct: number; color: string}[]}
  | {kind: 'card-big'; from: number; to: number; big: string; label: string; barPct: number; sub: string}
  | {kind: 'video-full'; from: number; to: number; src: string; chip: ChipSpec; hsrc?: string}
  | {kind: 'video-box'; from: number; to: number; src: string; chip: ChipSpec; top?: number; hsrc?: string}
  | {kind: 'photo-video'; from: number; to: number; photo: string; video: string; split: number; chip: ChipSpec}
  | {kind: 'chip'; from: number; to: number; title: string; sub?: string; top: number};
// hsrc: fuente propia para la composición horizontal (la traduce
// build_horizontal.py: sustituye a src). Sirve cuando una foto/clip
// necesita un recorte distinto en vertical y en horizontal (p. ej.
// che-balsa-v.jpg en vertical, che-balsa.jpg en horizontal).
export type MemeSpec = {from: number; to: number; src: string; loopFrames: number; top: number; height: number};
// x/y/scale: posición y tamaño de ESTA pose (px de la composición;
// por defecto x=20, y=1220, escala=1 → 680 px). Varían en cada cambio de
// pose (regla MAPI CAMBIA DE POSICIÓN, 2026-12-04). hx/hy/hscale: lo mismo
// para la composición horizontal (los traduce build_horizontal.py).
export type PoseSpec = {from: number; to: number; pose: string; x?: number; y?: number; scale?: number; hx?: number; hy?: number; hscale?: number};

export type DailySpec = {
  slug: string;
  title: string;
  narration: string; // ruta staticFile, p. ej. 'assets/daily/<slug>/narracion.mp3'
  totalFrames: number;
  hookText?: {text: string; from: number; to: number; size?: number; top?: number};
  camera: CamStop[];
  flags?: FlagSpec[];
  statesFrom?: number;
  highlights?: HighlightSpec[];
  rings?: RingSpec[];
  aids: AidSpec[];
  memes: MemeSpec[];
  memeWidth?: number; // ancho del meme en unidades de composición: ~900 px FÍSICOS (900/escala: 1080 -> 900, 2K -> 675, 4K -> 450). Lo pone el builder.
  poses: PoseSpec[];
  pops?: number[];
};

const W = 1080;
const H = 1920;
const CX = 540;
const CY = 930;
const R0 = 680;
const FONT = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const PALETTE = ['#a8543f', '#a8842f', '#4a8a67', '#3d7ea6', '#7763a8', '#a84f78', '#4f8f84', '#966f3d', '#6d9248', '#4f5f9e'];

const FEATS: any[] = ((feature(countries50 as any, (countries50 as any).objects.countries) as any).features as any[]).filter(
  (f) => f.properties.name !== 'Antarctica'
);
const GRAT = geoGraticule10();
const INFO = FEATS.map((f, i) => ({
  f,
  centroid: geoCentroid(f) as [number, number],
  color: PALETTE[(Number(f.id) || i) % PALETTE.length],
}));
const byCountry = (n: string) => {
  const o = INFO.find((x) => x.f.properties.name === n);
  if (!o) throw new Error(`No encontré el país "${n}" en world-atlas (revisa el nombre en inglés)`);
  return o;
};
const STATES: any[] = (mexicoEstados as any).features;
const byState = (n: string) => {
  const s = STATES.find((x) => x.properties.name === n);
  if (!s) throw new Error(`No encontré el estado "${n}" en mexico-estados.json (solo estados de México)`);
  return s;
};

type Cam = {lon: number; lat: number; R: number; ox: number; oy: number};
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

const CHIP: React.CSSProperties = {
  background: 'rgba(2,3,12,0.78)',
  borderRadius: 18,
  border: '2px solid rgba(255,201,77,0.65)',
  color: '#fff',
  padding: '20px 28px',
  boxShadow: '0 8px 40px rgba(0,0,0,0.55)',
};

const POSE_W = 680;
const POSE_X = 20;
const POSE_Y = 1220;

export const DailyVideo: React.FC<{spec?: DailySpec}> = ({spec}) => {
  const s = spec ?? DAILY_SPEC;
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const MW = s.memeWidth ?? 900; // ancho del meme: ~900 px físicos (900/escala)

  // --- Resolver la cámara de cada parada ---
  const cams: Cam[] = useMemo(() => {
    const resolve = (t: CamTarget): Cam => {
      // Desplazamiento del centro del globo (px): dx/dy en fracción de R0
      const ox = (t.dx ?? 0) * R0;
      const oy = (t.dy ?? 0) * R0;
      if (t.kind === 'globe') return {lon: -150, lat: 12, R: R0, ox, oy};
      if (t.kind === 'country') {
        const o = byCountry(t.name);
        const c = t.center ?? o.centroid;
        return {lon: c[0], lat: c[1], R: fitR(o.f, c, t.fillW ?? 0.95, t.fillH ?? 0.55) * (t.zoom ?? 1), ox, oy};
      }
      if (t.kind === 'state') {
        const st = byState(t.name);
        const c = t.center ?? (geoCentroid(st) as [number, number]);
        return {lon: c[0], lat: c[1], R: fitR(st, c, t.fillW ?? 0.9, t.fillH ?? 0.55, 1.3, 18), ox, oy};
      }
      // point: acercamiento moderado sobre un punto (p. ej. CDMX), con
      // anillo; el zoom multiplica el R del país que lo contiene
      const base = resolve({kind: 'country', name: t.country});
      return {lon: t.lon, lat: t.lat, R: base.R * (t.zoom ?? 2.2), ox, oy};
    };
    return s.camera.map((st) => resolve(st.target));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const getCam = (f: number): Cam => {
    const stops = s.camera;
    let i = 0;
    for (let k = 0; k < stops.length; k++) if (f >= stops[k].frame) i = k;
    if (i >= stops.length - 1) return cams[cams.length - 1];
    const from = cams[i];
    const to = cams[i + 1];
    const t = ease(clamp((f - stops[i].frame) / Math.max(stops[i + 1].frame - stops[i].frame, 1), 0, 1));
    const dip = i === 0 ? 0.15 : 0.12;
    return {
      lon: lerp(from.lon, unwrap(to.lon, from.lon), t),
      lat: lerp(from.lat, to.lat, t),
      R: Math.max(R0 * 0.9, Math.exp(lerp(Math.log(from.R), Math.log(to.R), t) - Math.sin(Math.PI * t) * dip)),
      ox: lerp(from.ox, to.ox, t),
      oy: lerp(from.oy, to.oy, t),
    };
  };
  const cam = getCam(frame);

  // Centro del globo en pantalla: CX/CY más el desplazamiento de la cámara
  // (dx/dy). Todo lo geográfico (proyección, anillos, banderas) sigue a la
  // proyección; los círculos del océano/sombra/aro se mueven a mano.
  const GCX = CX + cam.ox;
  const GCY = CY + cam.oy;
  const projection = useMemo(() => geoOrthographic().clipAngle(90), []);
  projection.translate([GCX, GCY]).scale(cam.R).rotate([-cam.lon, -cam.lat, 0]);
  const path = geoPath(projection).digits(1);
  const gratD = path(GRAT) ?? '';

  const camPos: [number, number] = [cam.lon, cam.lat];
  const draw = INFO.map((o) => {
    const far = geoDistance(o.centroid, camPos) > Math.PI / 2 + 0.3;
    if (far) return null;
    const d = path(o.f);
    return d ? {o, d} : null;
  }).filter(Boolean) as {o: (typeof INFO)[number]; d: string}[];

  const fadeAll = interpolate(frame, [s.totalFrames - 18, s.totalFrames], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const inWindow = (w: {from: number; to: number}) => frame >= w.from && frame < w.to;
  const fadeOut = (w: {from: number; to: number}) =>
    1 - Easing.inOut(Easing.cubic)(clamp((frame - (w.to - 12)) / 12, 0, 1));
  const fadeIn28 = (from: number) => Easing.out(Easing.cubic)(clamp((frame - from) / 28, 0, 1));
  const popScale = (from: number) => spring({frame: frame - from, fps, config: {damping: 13, stiffness: 120}});
  const poseScale = (from: number) => spring({frame: frame - from, fps, config: {damping: 12, stiffness: 160}});

  const statesOpacity = s.statesFrom !== undefined ? Easing.out(Easing.cubic)(clamp((frame - s.statesFrom) / 30, 0, 1)) : 0;

  // Poses de Mapi: la pose vigente según el fotograma, con SU posición y
  // tamaño propios (x/y/scale del spec; por defecto 20,1220, 680 px)
  let pose = s.poses[0];
  for (const p of s.poses) if (frame >= p.from) pose = p;
  const poseX = pose.x ?? POSE_X;
  const poseY = pose.y ?? POSE_Y;
  const poseW = POSE_W * (pose.scale ?? 1);

  // Pops: los del spec, o automáticos (0 + cada entrada de ayuda/meme + cada llegada de cámara)
  const pops = s.pops ?? Array.from(new Set([0, ...s.aids.map((a) => a.from), ...s.memes.map((m) => m.from), ...s.camera.map((c) => c.frame)])).sort((a, b) => a - b);

  const STARS = useMemo(
    () =>
      Array.from({length: 90}, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
          return x - Math.floor(x);
        };
        return {x: r(1) * W, y: r(2) * H, s: 1 + r(3) * 2.2, p: r(4) * 6.28};
      }),
    []
  );

  const renderAid = (a: AidSpec, key: number) => {
    if (!inWindow(a)) return null;
    const fo = fadeOut(a);
    switch (a.kind) {
      case 'photo-full':
        return (
          <div key={key} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${popScale(a.from)})`, transformOrigin: '540px 960px', opacity: fo}}>
            <Img src={staticFile(a.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
              <div style={{fontSize: 38, fontWeight: 800}}>{a.chip.title}</div>
              {a.chip.sub && <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>{a.chip.sub}</div>}
            </div>
          </div>
        );
      case 'photo-box':
        return (
          <div key={key} style={{position: 'absolute', left: 90, top: a.top ?? 260, width: 900, transform: `scale(${popScale(a.from)})`, transformOrigin: '450px 225px', opacity: fo}}>
            <Img src={staticFile(a.src)} style={{width: 900, height: 450, objectFit: 'cover', borderRadius: 24, border: '3px solid rgba(255,201,77,0.7)', boxShadow: '0 8px 40px rgba(0,0,0,0.55)'}} />
            <div style={{...CHIP, marginTop: 16, textAlign: 'center'}}>
              <div style={{fontSize: 36, fontWeight: 800}}>{a.chip.title}</div>
              {a.chip.sub && <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>{a.chip.sub}</div>}
            </div>
          </div>
        );
      case 'card-bars': {
        const x = interpolate(frame, [a.from, a.from + 25], [W, 90], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
        return (
          <div key={key} style={{...CHIP, position: 'absolute', left: x, top: 380, width: 900, opacity: fo}}>
            <div style={{fontSize: 40, fontWeight: 800}}>{a.title}</div>
            {a.rows.map((r, i) => (
              <div key={i}>
                <div style={{fontSize: 34, fontWeight: 700, marginTop: 16, color: r.color}}>{r.label}</div>
                <div style={{marginTop: 8, height: 22, background: 'rgba(255,255,255,0.15)', borderRadius: 11, overflow: 'hidden'}}>
                  <div style={{width: `${r.pct}%`, height: '100%', background: r.color, borderRadius: 11}} />
                </div>
              </div>
            ))}
          </div>
        );
      }
      case 'card-big': {
        const x = interpolate(frame, [a.from, a.from + 25], [W, 90], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
        return (
          <div key={key} style={{...CHIP, position: 'absolute', left: x, top: 380, width: 900, opacity: fo}}>
            <div style={{fontSize: 76, fontWeight: 800, color: '#ffc94d', lineHeight: 1}}>{a.big}</div>
            <div style={{fontSize: 34, fontWeight: 700, marginTop: 10}}>{a.label}</div>
            <div style={{marginTop: 18, height: 22, background: 'rgba(255,255,255,0.15)', borderRadius: 11, overflow: 'hidden'}}>
              <div style={{width: `${a.barPct}%`, height: '100%', background: '#ffc94d', borderRadius: 11}} />
            </div>
            <div style={{fontSize: 28, marginTop: 10, opacity: 0.9}}>{a.sub}</div>
          </div>
        );
      }
      case 'video-full':
        return (
          <div key={key} style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${popScale(a.from)})`, transformOrigin: '540px 960px', opacity: fo}}>
            <Sequence from={a.from} durationInFrames={a.to - a.from}>
              <OffthreadVideo src={staticFile(a.src)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </Sequence>
            <div style={{...CHIP, position: 'absolute', left: 90, top: 60, width: 900, textAlign: 'center'}}>
              <div style={{fontSize: 38, fontWeight: 800}}>{a.chip.title}</div>
              {a.chip.sub && <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>{a.chip.sub}</div>}
            </div>
          </div>
        );
      case 'video-box':
        return (
          <div key={key}>
            <div style={{position: 'absolute', left: 0, top: 480, width: 1080, opacity: fo}}>
              <div style={{...CHIP, marginLeft: 90, marginRight: 90, textAlign: 'center'}}>
                <div style={{fontSize: 38, fontWeight: 800}}>{a.chip.title}</div>
                {a.chip.sub && <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>{a.chip.sub}</div>}
              </div>
            </div>
            <div style={{position: 'absolute', left: 0, top: a.top ?? 660, width: 1080, transform: `scale(${popScale(a.from)})`, transformOrigin: '540px 405px', opacity: fo}}>
              <Sequence from={a.from} durationInFrames={a.to - a.from}>
                <OffthreadVideo src={staticFile(a.src)} muted style={{width: 1080, height: 810, objectFit: 'cover', border: '3px solid rgba(255,201,77,0.7)', boxSizing: 'border-box'}} />
              </Sequence>
            </div>
          </div>
        );
      case 'photo-video': {
        const splitAt = a.from + a.split;
        return (
          <div key={key}>
            <div style={{position: 'absolute', left: 0, top: 480, width: 1080, opacity: fo}}>
              <div style={{...CHIP, marginLeft: 90, marginRight: 90, textAlign: 'center'}}>
                <div style={{fontSize: 38, fontWeight: 800}}>{a.chip.title}</div>
                {a.chip.sub && <div style={{fontSize: 28, marginTop: 6, opacity: 0.9}}>{a.chip.sub}</div>}
              </div>
            </div>
            {frame < splitAt && (
              <div style={{position: 'absolute', left: 0, top: 660, width: 1080, transform: `scale(${popScale(a.from)})`, transformOrigin: '540px 405px', opacity: fo}}>
                <Img src={staticFile(a.photo)} style={{width: 1080, height: 810, objectFit: 'cover', border: '3px solid rgba(255,201,77,0.7)', boxSizing: 'border-box'}} />
              </div>
            )}
            {frame >= splitAt && (
              <div style={{position: 'absolute', left: 0, top: 660, width: 1080, transform: `scale(${popScale(a.from)})`, transformOrigin: '540px 405px', opacity: fo}}>
                <Sequence from={splitAt} durationInFrames={a.to - splitAt}>
                  <OffthreadVideo src={staticFile(a.video)} muted style={{width: 1080, height: 810, objectFit: 'cover', border: '3px solid rgba(255,201,77,0.7)', boxSizing: 'border-box'}} />
                </Sequence>
              </div>
            )}
          </div>
        );
      }
      case 'chip':
        return (
          <div key={key} style={{position: 'absolute', left: 0, top: a.top, width: W, textAlign: 'center', transform: `scale(${popScale(a.from)})`, transformOrigin: '540px 100px', opacity: fo}}>
            <div style={{display: 'inline-block', ...CHIP, padding: '30px 48px'}}>
              <div style={{fontSize: 64, fontWeight: 900, color: '#ffc94d'}}>{a.title}</div>
              {a.sub && <div style={{fontSize: 30, marginTop: 8, opacity: 0.9}}>{a.sub}</div>}
            </div>
          </div>
        );
    }
  };

  return (
    <AbsoluteFill style={{background: '#02030c', fontFamily: FONT, opacity: fadeAll}}>
      {/* Fondo */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #1a1260 0%, #070a2e 50%, #02030c 100%)'}} />
      <div style={{position: 'absolute', left: -450 + Math.sin(frame / 70) * 60, top: -150, width: 1100, height: 1100, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,60,170,0.22) 0%, rgba(255,60,170,0) 65%)'}} />
      <div style={{position: 'absolute', left: 450 + Math.cos(frame / 85) * 60, top: 1050, width: 1000, height: 1000, borderRadius: '50%', background: 'radial-gradient(circle, rgba(30,200,230,0.25) 0%, rgba(30,200,230,0) 65%)'}} />
      <div style={{position: 'absolute', left: 200, top: -300 + Math.sin(frame / 95) * 40, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,190,50,0.15) 0%, rgba(255,190,50,0) 65%)'}} />
      <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
        {STARS.map((st, i) => (
          <circle key={i} cx={st.x} cy={st.y} r={st.s} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(frame / 25 + st.p))} />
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
        <circle cx={GCX} cy={GCY} r={cam.R + 10} fill="none" stroke="#5fb6ff" strokeWidth={26} opacity={0.6} filter="url(#g-blur)" />
        <circle cx={GCX} cy={GCY} r={cam.R} fill="url(#g-ocean)" />
        <path d={gratD} fill="none" stroke="rgba(170,220,255,0.3)" strokeWidth={1} />
        {draw.map(({o, d}) => (
          <path key={o.f.id ?? o.f.properties.name} d={d} fill={o.color} fillOpacity={0.78} stroke="rgba(255,255,255,0.85)" strokeWidth={1} strokeLinejoin="round" />
        ))}
      </svg>

      {/* Banderas dentro de su silueta (el país mantiene su bandera; los
          estados/equipos van encima solo en color) */}
      {(s.flags ?? []).map((fl) => {
        const op = fadeIn28(fl.from);
        if (op <= 0.01) return null;
        const o = byCountry(fl.name);
        const d = path(o.f);
        if (!d) return null;
        const [[x0, y0], [x1, y1]] = path.bounds(o.f);
        return (
          <div key={fl.code} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `path('${d}')`, opacity: op}}>
            <Img
              src={staticFile(`flags/${fl.code}.png`)}
              style={{position: 'absolute', left: x0, top: y0, width: x1 - x0, height: y1 - y0, objectFit: 'cover'}}
            />
          </div>
        );
      })}

      {/* Capa de estados de México (tenue) */}
      {statesOpacity > 0.01 && (
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: statesOpacity}}>
          {STATES.map((st) => {
            const d = path(st);
            if (!d) return null;
            return <path key={st.properties.name} d={d} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.4)" strokeWidth={1} strokeLinejoin="round" />;
          })}
        </svg>
      )}

      {/* Equipos/estados destacados en color */}
      {(s.highlights ?? []).map((hl, i) => {
        const op = fadeIn28(hl.from);
        if (op <= 0.01) return null;
        const feat = hl.kind === 'state' ? byState(hl.name) : byCountry(hl.name).f;
        const d = path(feat);
        if (!d) return null;
        const fadeTo = hl.to !== undefined ? 1 - Easing.inOut(Easing.cubic)(clamp((frame - (hl.to - 12)) / 12, 0, 1)) : 1;
        return (
          <svg key={i} width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: op * fadeTo}}>
            <defs>
              <filter id={`g-glow-hl-${i}`}><feGaussianBlur stdDeviation="6" /></filter>
            </defs>
            <path d={d} fill={hl.color} fillOpacity={0.92} />
            <path d={d} fill="none" stroke="#ffe9a8" strokeWidth={clamp(cam.R / 250, 2, 6)} filter={`url(#g-glow-hl-${i})`} opacity={0.9} />
            <path d={d} fill="none" stroke="#ffffff" strokeWidth={clamp(cam.R / 300, 1.5, 4)} strokeLinejoin="round" />
          </svg>
        );
      })}

      {/* Anillos pulsantes sobre puntos pequeños */}
      {(s.rings ?? []).map((rg, i) => {
        if (!inWindow(rg)) return null;
        const xy = projection([rg.lon, rg.lat]) as [number, number] | null;
        if (!xy) return null;
        const ringR = 46 + Math.sin(frame / 8) * 9;
        return (
          <svg key={i} width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
            <defs>
              <filter id={`g-glow-ring-${i}`}><feGaussianBlur stdDeviation="5" /></filter>
            </defs>
            <circle cx={xy[0]} cy={xy[1]} r={ringR} fill="none" stroke={rg.color} strokeWidth={10} opacity={0.35} filter={`url(#g-glow-ring-${i})`} />
            <circle cx={xy[0]} cy={xy[1]} r={ringR} fill="none" stroke={rg.color} strokeWidth={4} opacity={0.95} />
            <circle cx={xy[0]} cy={xy[1]} r={7} fill={rg.color} stroke="#fff" strokeWidth={2} />
          </svg>
        );
      })}

      {/* Sombreado de esfera, aro y contornos brillantes de las banderas */}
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
        {(s.flags ?? []).map((fl) => {
          const op = fadeIn28(fl.from);
          if (op <= 0.01) return null;
          const d = path(byCountry(fl.name).f);
          if (!d) return null;
          return (
            <g key={fl.code} opacity={op}>
              <path d={d} fill="none" stroke="#7ff3ff" strokeWidth={clamp(cam.R / 300, 1.5, 4) * 2.5} filter="url(#g-glow)" opacity={0.8} />
              <path d={d} fill="none" stroke="#fff" strokeWidth={clamp(cam.R / 300, 1.5, 4)} strokeLinejoin="round" />
            </g>
          );
        })}
        <circle cx={GCX} cy={GCY} r={cam.R} fill="url(#g-shade)" />
        <circle cx={GCX} cy={GCY} r={cam.R} fill="none" stroke="url(#g-rim)" strokeWidth={4} />
      </svg>

      {/* Gancho en texto grande arriba */}
      {s.hookText && frame >= s.hookText.from && frame < s.hookText.to && (
        <div style={{position: 'absolute', left: 0, top: s.hookText.top ?? 110, width: W, textAlign: 'center', color: '#fff', fontSize: s.hookText.size ?? 72, fontWeight: 900, textShadow: '0 4px 24px rgba(0,0,0,0.8)'}}>
          {s.hookText.text}
        </div>
      )}

      {/* Ayudas visuales */}
      {s.aids.map((a, i) => renderAid(a, i))}

      {/* Memes de reacción: MUY grandes y centrados, 3 s, con Loop igual
          a la duración real del clip (regla crítica, ver README) */}
      {s.memes.map((m, i) => {
        if (!inWindow(m)) return null;
        return (
          <div key={i} style={{position: 'absolute', left: (W - MW) / 2, top: m.top, width: MW, transform: `scale(${popScale(m.from)})`, transformOrigin: `${MW / 2}px 350px`, opacity: fadeOut(m)}}>
            <Sequence from={m.from} durationInFrames={m.to - m.from}>
              <Loop durationInFrames={m.loopFrames}>
                <OffthreadVideo
                  src={staticFile(m.src)}
                  muted
                  style={{width: MW, height: m.height, objectFit: 'cover', borderRadius: 20, border: '3px solid rgba(255,201,77,0.8)', boxShadow: '0 8px 40px rgba(0,0,0,0.6)'}}
                />
              </Loop>
            </Sequence>
          </div>
        );
      })}

      {/* Narración única (voz Dankev) */}
      <Sequence from={21} durationInFrames={s.totalFrames - 21}>
        <Audio src={staticFile(s.narration)} volume={1} />
      </Sequence>
      {/* Sonidos: SOLO pop al entrar cada imagen o video */}
      {pops.map((f) => (
        <Sequence key={f} from={f} durationInFrames={15}>
          <Audio src={staticFile('assets/sfx/short-pop.wav')} volume={0.6} />
        </Sequence>
      ))}

      {/* Mapi de mascota, delante del mapa y de las ayudas, con la pose
          que le toca a lo que se está narrando */}
      <Img
        src={staticFile(`assets/mapi/${pose.pose}.png`)}
        style={{position: 'absolute', left: poseX, top: poseY, width: poseW, height: poseW, transform: `scale(${poseScale(pose.from)})`, transformOrigin: `${poseW / 2}px ${poseW / 2}px`}}
      />
    </AbsoluteFill>
  );
};
