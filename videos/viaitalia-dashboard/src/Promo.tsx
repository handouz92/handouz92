// ViaItalia — student dashboard explainer (30s, 1920x1080, 30fps, dark mode)
// Shot recipes used (video-shotcraft): blur-slide (titles), PageCam 2.5D page camera,
// element-body-moves (card lift), transition-hidden-cut (shared-sidebar match cut),
// list-stack-press (chat bubbles land one by one), outro lockup adapted from logo-shrink-wordmark-lockup.
import React from 'react';
import {
  AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame,
} from 'remotion';
import { PageCam, CamKey } from './PageCam';
import layout from '../public/textures/layout.json';

// ---------- design tokens (pulled from the product's computed styles) ----------
export const T = {
  bg: '#0D1110', // body bg (dark)
  page: 'rgb(13,26,19)',
  card: 'rgb(21,37,28)',
  chat: 'rgb(26,46,34)',
  sideA: 'rgb(27,94,54)', // sidebar gradient top
  sideB: 'rgb(18,70,42)',
  ink: 'rgb(232,242,234)', // h2 color in dark mode
  ink2: 'rgba(232,242,234,0.68)',
  green: '#1DAA5C', // logo "IT" green
  red: '#A50A0A', // logo red
  head: '"Plus Jakarta Sans", system-ui, sans-serif',
  body: 'Poppins, Inter, sans-serif',
};

// ---------- easing (video-shotcraft Polish.tsx values; brand preset: friendly/calm education) ----------
const bz = (a: number, b: number, c: number, d: number) => Easing.bezier(a, b, c, d);
export const EASE = {
  out: bz(0.22, 1, 0.36, 1),
  snappy: bz(0.16, 1, 0.3, 1),
  smooth: bz(0.65, 0, 0.35, 1),
  overshoot: bz(0.34, 1.45, 0.64, 1),
};
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const ramp = (f: number, s: number, d: number, e: (t: number) => number = EASE.snappy) => e(clamp01((f - s) / d));

// ---------- single source of truth for timing ----------
export const FPS = 30;
export const SHOTS = {
  intro: { from: 0, dur: 120 },
  accueil: { from: 100, dur: 205 }, // overlaps intro by 20f (wipe)
  parcours: { from: 300, dur: 150 },
  dossier: { from: 450, dur: 190 },
  messagerie: { from: 640, dur: 160 },
  outro: { from: 790, dur: 110 },
};
export const TOTAL = 900;

// captions (absolute frames)
export const CAPTIONS = [
  { from: 150, to: 296, text: 'Tout votre dossier, en un coup d’œil' },
  { from: 318, to: 444, text: 'Suivez chaque étape, de l’invitation au visa' },
  { from: 486, to: 632, text: 'Envoyez vos documents, suivez leur validation' },
  { from: 670, to: 790, text: 'Échangez directement avec votre conseiller' },
];

// ---------- fonts ----------
const FontFaces: React.FC = () => (
  <style>{`
    @font-face{font-family:"Plus Jakarta Sans";font-weight:500;src:url(${staticFile('fonts/plus-jakarta-sans-latin-500-normal.woff2')}) format('woff2');}
    @font-face{font-family:"Plus Jakarta Sans";font-weight:700;src:url(${staticFile('fonts/plus-jakarta-sans-latin-700-normal.woff2')}) format('woff2');}
    @font-face{font-family:"Plus Jakarta Sans";font-weight:800;src:url(${staticFile('fonts/plus-jakarta-sans-latin-800-normal.woff2')}) format('woff2');}
    @font-face{font-family:Poppins;font-weight:400;src:url(${staticFile('fonts/poppins-latin-400-normal.woff2')}) format('woff2');}
    @font-face{font-family:Poppins;font-weight:500;src:url(${staticFile('fonts/poppins-latin-500-normal.woff2')}) format('woff2');}
  `}</style>
);

// ---------- helpers ----------
type Box = { x: number; y: number; w: number; h: number };

/** Element cutout taken straight from the 2x page texture (same coordinate system as layout.json). */
const Cut: React.FC<{ src: string; b: Box; pad?: number; radius?: number; style?: React.CSSProperties }> = ({ src, b, pad = 0, radius = 18, style }) => (
  <div
    style={{
      position: 'absolute', left: b.x - pad, top: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2,
      backgroundImage: `url(${staticFile(src)})`, backgroundSize: '1920px 1080px',
      backgroundPosition: `${-(b.x - pad)}px ${-(b.y - pad)}px`, borderRadius: radius, ...style,
    }}
  />
);

/** blur-slide words: y + blur + opacity share ONE progress p (card rule — never split the channels). */
const Words: React.FC<{ text: string; start: number; gap: number; dur: number; dy: number; blur: number; style: React.CSSProperties; accent?: string[] }> = ({ text, start, gap, dur, dy, blur, style, accent = [] }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: 'flex', gap: '0.26em', flexWrap: 'nowrap', justifyContent: 'center', ...style }}>
      {text.split(' ').map((w, i) => {
        const p = ramp(f, start + i * gap, dur, EASE.out);
        return (
          <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${((1 - p) * dy).toFixed(2)}px)`, filter: p > 0.999 ? undefined : `blur(${((1 - p) * blur).toFixed(2)}px)`, color: accent.includes(w) ? T.green : undefined }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

const GreenStage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 38%, ${T.sideA}, ${T.sideB} 60%, #0b2a19 100%)` }}>
    {children}
  </AbsoluteFill>
);

// ---------- S1 intro ----------
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const logo = ramp(f, 4, 30, EASE.out);
  const push = 1 + 0.025 * ramp(f, 0, 120, EASE.smooth);
  return (
    <GreenStage>
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        <Img src={staticFile('logo.svg')} style={{ position: 'absolute', left: 960 - 260, top: 210, width: 520, opacity: logo, transform: `translateY(${(1 - logo) * 30}px)`, filter: logo > 0.999 ? undefined : `blur(${(1 - logo) * 14}px)` }} />
        <Words text="ESPACE ÉTUDIANT" start={20} gap={3} dur={20} dy={16} blur={6} style={{ position: 'absolute', left: 0, right: 0, top: 488, fontFamily: T.head, fontWeight: 700, fontSize: 30, letterSpacing: '0.24em', color: T.green }} />
        <Words text="Votre dossier Italie," start={30} gap={4} dur={22} dy={56} blur={18} style={{ position: 'absolute', left: 0, right: 0, top: 560, fontFamily: T.head, fontWeight: 800, fontSize: 104, letterSpacing: '-0.03em', color: T.ink, lineHeight: 1.05 }} />
        <Words text="au même endroit." start={46} gap={4} dur={26} dy={56} blur={18} accent={['endroit.']} style={{ position: 'absolute', left: 0, right: 0, top: 682, fontFamily: T.head, fontWeight: 800, fontSize: 104, letterSpacing: '-0.03em', color: T.ink, lineHeight: 1.05 }} />
      </AbsoluteFill>
    </GreenStage>
  );
};

// ---------- caption (narrative subtitle ≥56px, brand pill) ----------
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {CAPTIONS.map((c, i) => {
        if (f < c.from - 2 || f > c.to + 2) return null;
        const pin = ramp(f, c.from, 14, EASE.out);
        const pout = 1 - ramp(f, c.to - 10, 10, EASE.smooth);
        const o = Math.min(pin, pout);
        return (
          <div key={i} style={{ position: 'absolute', left: 0, right: 0, bottom: 64, display: 'flex', justifyContent: 'center', opacity: o, transform: `translateY(${(1 - pin) * 18}px)`, filter: pin > 0.999 ? undefined : `blur(${(1 - pin) * 8}px)` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '20px 40px', borderRadius: 999, background: 'rgba(8,20,13,0.86)', border: '1.5px solid rgba(29,170,92,0.45)', boxShadow: '0 20px 60px rgba(0,0,0,0.45)', fontFamily: T.head, fontWeight: 700, fontSize: 56, letterSpacing: '-0.02em', color: T.ink }}>
              <span style={{ width: 16, height: 16, borderRadius: 99, background: T.green, display: 'inline-block', boxShadow: `0 0 18px ${T.green}` }} />
              {c.text}
            </div>
          </div>
        );
      })}
    </>
  );
};

// ---------- S2+S3 accueil (overview -> stat cards -> parcours) ----------
const A = layout.accueil;
const ACC_KEYS: CamKey[] = [
  { frame: 100, cx: 960, cy: 560, zoom: 0.84, rotX: 16, persp: 1800 },
  { frame: 150, cx: 960, cy: 540, zoom: 1, rotX: 0, persp: 1800 },
  { frame: 168, cx: 960, cy: 540, zoom: 1, rotX: 0, persp: 1800 },
  { frame: 210, cx: 1088, cy: 384, zoom: 1.42, rotX: 0, persp: 1800 },
  { frame: 290, cx: 1096, cy: 388, zoom: 1.46, rotX: 0, persp: 1800 },
  { frame: 326, cx: 1088, cy: 540, zoom: 1.26, rotX: 0, persp: 1800 },
  { frame: 420, cx: 1088, cy: 542, zoom: 1.3, rotX: 0, persp: 1800 },
  { frame: 446, cx: 960, cy: 540, zoom: 1, rotX: 0, persp: 1800 },
];

const Accueil: React.FC = () => {
  const lf = useCurrentFrame();
  const f = lf + SHOTS.accueil.from; // absolute
  // element-body-moves: stat cards lift one after another (single gentle motion, no glint spam)
  const lifts = A.stats.map((b, i) => {
    const up = ramp(f, 214 + i * 10, 22, EASE.overshoot) * (1 - ramp(f, 272, 20, EASE.smooth));
    return { b, up };
  });
  // parcours: cover steps 1-3 then reveal them left->right like a progress fill, step 3 lands last
  const cells = A.stepDots;
  const fill = ramp(f, 336, 54, EASE.smooth);
  const x0 = cells[0].cell.x;
  const x3 = cells[2].cell.x + cells[2].cell.w;
  const revealW = (x3 - x0) * fill;
  const ring = ramp(f, 388, 26, EASE.out);
  const d3 = cells[2];
  return (
    <PageCam src="textures/accueil.png" pageH={1080} keys={ACC_KEYS} frame={f}>
      {lifts.map(({ b, up }, i) => up > 0.001 ? (
        <Cut key={i} src="textures/accueil.png" b={b} radius={20} style={{ transform: `translateY(${-12 * up}px) scale(${1 + 0.035 * up})`, boxShadow: `0 ${24 * up}px ${60 * up}px rgba(0,0,0,${0.55 * up}), 0 0 0 ${2 * up}px rgba(29,170,92,${0.55 * up})` }} />
      ) : null)}
      {f >= 300 && f < 450 ? (
        <>
          <div style={{ position: 'absolute', left: x0, top: cells[0].cell.y - 4, width: x3 - x0, height: cells[0].cell.h + 10, background: T.card }} />
          <div style={{ position: 'absolute', left: x0, top: cells[0].cell.y - 4, width: revealW, height: cells[0].cell.h + 10, overflow: 'hidden' }}>
            <Cut src="textures/accueil.png" b={{ x: x0, y: cells[0].cell.y - 4, w: x3 - x0, h: cells[0].cell.h + 10 }} radius={0} style={{ left: 0, top: 0 }} />
          </div>
          <div style={{ position: 'absolute', left: d3.x + d3.w / 2 - 15, top: d3.y + d3.h / 2 - 15, width: 30, height: 30, borderRadius: 99, border: `2px solid ${T.green}`, opacity: ring > 0 ? 1 - ring : 0, transform: `scale(${1 + ring * 1.6})` }} />
        </>
      ) : null}
    </PageCam>
  );
};

// ---------- S4 dossier ----------
const D = layout.dossier;
const DOS_KEYS: CamKey[] = [
  { frame: 450, cx: 960, cy: 540, zoom: 1 },
  { frame: 470, cx: 960, cy: 540, zoom: 1 },
  { frame: 508, cx: 1088, cy: 486, zoom: 1.2 },
  { frame: 560, cx: 1092, cy: 488, zoom: 1.22 },
  { frame: 600, cx: 1088, cy: 612, zoom: 1.16 },
  { frame: 626, cx: 1088, cy: 614, zoom: 1.17 },
  { frame: 642, cx: 960, cy: 540, zoom: 1 },
];
const Dossier: React.FC = () => {
  const f = useCurrentFrame() + SHOTS.dossier.from;
  return (
    <PageCam src="textures/dossier.png" pageH={1080} keys={DOS_KEYS} frame={f}>
      {D.folders.slice(0, 2).map((b, i) => {
        const up = ramp(f, 514 + i * 14, 22, EASE.overshoot) * (1 - ramp(f, 568, 20, EASE.smooth));
        return up > 0.001 ? (
          <Cut key={i} src="textures/dossier.png" b={b} radius={18} style={{ transform: `translateY(${-12 * up}px) scale(${1 + 0.04 * up})`, boxShadow: `0 ${24 * up}px ${60 * up}px rgba(0,0,0,${0.6 * up}), 0 0 0 ${2 * up}px rgba(29,170,92,${0.55 * up})` }} />
        ) : null;
      })}
    </PageCam>
  );
};

// ---------- S5 messagerie (list-stack-press: bubbles land one by one) ----------
const M = layout.messagerie;
const MSG_KEYS: CamKey[] = [
  { frame: 640, cx: 960, cy: 540, zoom: 1 },
  { frame: 656, cx: 960, cy: 540, zoom: 1 },
  { frame: 694, cx: 941, cy: 470, zoom: 1.32 },
  { frame: 790, cx: 945, cy: 468, zoom: 1.36 },
];
const Messagerie: React.FC = () => {
  const f = useCurrentFrame() + SHOTS.messagerie.from;
  return (
    <PageCam src="textures/messagerie.png" pageH={1080} keys={MSG_KEYS} frame={f}>
      {M.bubbles.map((b, i) => (
        <div key={'c' + i} style={{ position: 'absolute', left: b.x - 8, top: b.y - 8, width: b.w + 16, height: b.h + 16, background: T.chat }} />
      ))}
      {M.bubbles.map((b, i) => {
        const p = ramp(f, 700 + i * 22, 20, EASE.overshoot);
        const right = b.x > 900;
        return p > 0.001 ? (
          <Cut key={i} src="textures/messagerie.png" b={b} radius={16} style={{ opacity: clamp01(p * 1.4), transform: `translateY(${(1 - p) * 26}px) scale(${0.94 + 0.06 * p})`, transformOrigin: right ? '100% 100%' : '0% 100%' }} />
        ) : null;
      })}
    </PageCam>
  );
};

// ---------- S6 outro lockup ----------
const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const wipe = ramp(f, 0, 22, EASE.smooth);
  const logo = ramp(f, 12, 28, EASE.overshoot);
  const url = ramp(f, 56, 18, EASE.out);
  return (
    <AbsoluteFill style={{ clipPath: `inset(${(1 - wipe) * 100}% 0 0 0)` }}>
      <GreenStage>
        <Img src={staticFile('logo.svg')} style={{ position: 'absolute', left: 960 - 330, top: 250, width: 660, opacity: clamp01(logo * 1.5), transform: `scale(${0.86 + 0.14 * logo})`, transformOrigin: '50% 60%' }} />
        <Words text="Étudiez en Italie, accompagné de A à Z." start={34} gap={3} dur={22} dy={40} blur={14} accent={['Italie,']} style={{ position: 'absolute', left: 0, right: 0, top: 640, fontFamily: T.head, fontWeight: 800, fontSize: 64, letterSpacing: '-0.025em', color: T.ink }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 756, textAlign: 'center', fontFamily: T.head, fontWeight: 700, fontSize: 34, letterSpacing: '0.12em', color: T.green, opacity: url, transform: `translateY(${(1 - url) * 12}px)` }}>
          VIAITALIA.AGENCY
        </div>
      </GreenStage>
    </AbsoluteFill>
  );
};

// ---------- main ----------
export const Promo: React.FC<{ bgm?: boolean }> = ({ bgm = true }) => {
  const f = useCurrentFrame();
  // intro -> dashboard: green stage wipes up and reveals the page underneath (wipe-transitions)
  const introWipe = ramp(f, 100, 24, EASE.smooth);
  // hidden cut between pages: identical sidebar, so a short content crossfade reads as navigation
  const toDossier = ramp(f, 446, 12, EASE.smooth);
  const toMsg = ramp(f, 640, 12, EASE.smooth);
  return (
    <AbsoluteFill style={{ background: T.bg }}>
      <FontFaces />
      <Sequence from={SHOTS.accueil.from} durationInFrames={360}><Accueil /></Sequence>
      <Sequence from={446} durationInFrames={210}><AbsoluteFill style={{ opacity: toDossier }}><Dossier /></AbsoluteFill></Sequence>
      <Sequence from={640} durationInFrames={170}><AbsoluteFill style={{ opacity: toMsg }}><Messagerie /></AbsoluteFill></Sequence>
      <Sequence from={0} durationInFrames={126}>
        <AbsoluteFill style={{ transform: `translateY(${-introWipe * 1080}px)` }}><Intro /></AbsoluteFill>
      </Sequence>
      <Captions />
      <Sequence from={SHOTS.outro.from} durationInFrames={SHOTS.outro.dur}><Outro /></Sequence>
      {bgm ? (
        <Audio src={staticFile('audio/house-vibez.mp3')} volume={(fr) => 0.55 * interpolate(fr, [0, 15, TOTAL - 45, TOTAL - 1], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })} />
      ) : null}
    </AbsoluteFill>
  );
};
