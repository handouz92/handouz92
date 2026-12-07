# ViaItalia — student dashboard video (30s)

Remotion project (1920x1080, 30fps, dark mode) explaining the ViaItalia student dashboard.
Built with the `video-shotcraft` skill.

- Final videos: `out/viaitalia-dashboard.mp4` (with music) and `out/viaitalia-dashboard-nobgm.mp4` (no music).
- Re-capture page textures (dark mode, fictional demo content, email hidden):
  `VI_EMAIL=... VI_PASS=... node scripts/capture.js` — credentials are read from env only.
- Render: `npm ci && npx remotion render src/index.ts ViaItaliaDashboard out/viaitalia-dashboard.mp4`
  (add `--props=props-nobgm.json` for the version without music).
- Timing lives in `SHOTS` / `CAPTIONS` in `src/Promo.tsx`.

Music: "House Vibez" by Lily J — Mixkit Stock Music Free License (no attribution required).
