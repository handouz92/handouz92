# ViaItalia — Student Dashboard Showreel (9:16)

A 30 s vertical product showreel of the **real** ViaItalia student dashboard, in night mode.
It is one self-contained HTML file driven by `window.seek(t)`, with an original Web Audio score that is
rendered from the same timeline. Playwright renders it frame by frame at 60 fps, and FFmpeg encodes the MP4.

**Deliverable:** `out/viaitalia-showreel.mp4` (1080×1920, 60 fps, H.264 High, yuv420p BT.709, AAC 48 kHz, exactly 30.000 s / 1800 frames, −14 LUFS).
**Source of the animation:** `dist/viaitalia-showreel.html` (open it in a browser and call `seek(t)`, or `renderAudio()`).

## Concept: *7 étapes. Un seul espace.*
The connecting element is the **journey track**, and in particular the **current-step node** (the green "3"
of *Mon parcours*). It carries the story from beginning to end:

| Time | Scene | What happens |
|---|---|---|
| 0–4 s | Hook | "Étudier en Italie," — the 7 real step names roll in as the camera travels the track; "7 étapes. / Un seul espace."; the nodes settle on the student's real state (✓ ✓ 3) |
| 4–6 s | Reveal | Impact: the real dashboard unfolds from the track line; the stat cards cascade in |
| 6–10 s | Overview | The dashboard settles into a screen; the camera pushes into *Étape actuelle* and *À faire*; the cursor clicks *Voir mon dossier →* |
| 10–15 s | Mon dossier | Node-bloom wipe; the folder progress bars fill to their real values; hover and click on *Personnel* (real states); the table filters and the camera dollies to *En attente* |
| 15–18 s | Contrat | *Gestion du contrat*: press on *Télécharger le contrat*, then the camera tilts down to *Téléverser le contrat signé* |
| 18–24 s | Messagerie | The real conversation lands, the composer gets focus, and the camera pushes in on *Temps de réponse moyen ~3 à 10 minutes* |
| 24–30 s | Final | The journey folds into the current node, which becomes *Commencez votre candidature →*; logo, *Votre moyen le plus simple d'étudier en Italie.*, viaitalia.agency; signature accent at 26.0 s |

Everything on screen comes from the live product: night-mode captures of the logged-in dashboard at 720 css px (its own tablet-portrait layout) and 3× DPR.
There is no invented UI. One exception on the data side, requested by the client: the test account has no payments, so the
capture amends the dashboard API response in the browser only (4 000 DT agreed fees, one recorded payment of 3 000 DT).
The site's own components then render *Payé / Restant* as 3 000 DT / 1 000 DT and the *Paiement* section (75 % réglé).
Nothing is written to the backend. Amounts use the thousands space of the site's own marketing copy ("2 400 DT").
Privacy: another student's dossier card and a transient API error banner were hidden at capture time.

## Brand (verified from the site and the dashboard)
- Stage charcoal `rgb(13,17,16)`; dashboard canvas `rgb(13,26,19)`; text `rgb(232,242,234)`.
- Accent `#57D53B`; step colors: current `rgb(31,122,67)` with halo `rgb(31,58,42)`, done `rgb(61,154,95)`, track `rgb(36,56,43)`.
- Type: Bricolage Grotesque 700 (display, −0.045em) and Plus Jakarta Sans 600/700 (UI and kickers).
- The CTA uses the site's button: `#57D53B` background with `rgb(10,44,26)` text.

## Sound
120 BPM in D major. The hook has a clock pulse and one pluck per journey step, then a IV–V lift into the 4.0 s impact (sub drop + Dmaj9).
The groove runs from 6 s, the drums thin out for messaging, and there is a build into the fold.
The signature is a three-note bell motif (A5–D6–F♯6) at 26.0 s. UI ticks, clicks, bubble pops and whooshes are scheduled from the same `T` constants as the picture.

## Rebuild
```bash
npm install                                    # fontsource fonts
VI_EMAIL=... VI_PASS=... node scripts/capture.js   # optional: re-capture the dashboard (read-only)
# ONLY=accueil VI_EMAIL=... VI_PASS=... node scripts/capture.js   # re-capture just the Accueil plates
python3 scripts/prep_assets.py                 # optional: PNG captures -> WebP plates
node scripts/build.mjs                         # -> dist/viaitalia-showreel.html (single file)
node scripts/stills.mjs 4.4 9.4 28             # review frames -> out/stills/
node scripts/render.mjs                        # -> out/viaitalia-showreel.mp4
```
