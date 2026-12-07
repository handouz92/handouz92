// Capture the real ViaItalia student dashboard (night mode, 720 css wide = 1080 px at 1.5x)
// at 3x device pixel ratio, plus interaction states and a layout map of every animated element.
//
// Usage: VI_EMAIL=... VI_PASS=... node scripts/capture.js
// Credentials are read from the environment only and are never written to disk.
// Nothing is submitted to the site: the script only logs in, navigates, hovers, focuses and clicks a folder card.
// Redactions (privacy, not content changes): another person's dossier card is hidden, and the
// contract page's status-error banner is hidden (it is an error state, not a feature).
// Demo figures (requested by the client): the test account has no payments, so the dashboard API
// response is amended in this browser only -- 4 000 DT agreed fees, one recorded payment of 3 000 DT --
// and the site's own components render the card ("3 000 DT" / "Restant dû : 1 000 DT") and the
// Paiement section from it. Nothing is written to the backend. Amounts get the thousands space the
// site's own marketing copy uses ("2 400 DT").
// ONLY=accueil re-captures just the Accueil plates and merges them into the existing layout.json.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'https://viaitaliaredesign.vercel.app';
const OUT = path.join(__dirname, '..', 'assets');
const W = 720;
const DPR = 3;
fs.mkdirSync(OUT, { recursive: true });

const box = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) };
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: 1400 }, deviceScaleFactor: DPR });
  await ctx.addInitScript(() => { try { localStorage.setItem('viatalia-theme', 'dark'); } catch (e) {} });
  const DEMO = { agreedFees: 4000, paid: 3000 };
  await ctx.route('**/api/student/dashboard', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    const d = body && body.data;
    if (d) {
      d.dossier = Object.assign({}, d.dossier, { agreedFees: DEMO.agreedFees });
      d.payments = { items: [{ id: 1, status: 'PAID', amount: DEMO.paid, createdAt: (d.dossier && d.dossier.createdAt) || new Date().toISOString() }], totalPaid: DEMO.paid };
      d.remainingDue = DEMO.agreedFees - DEMO.paid;
    }
    await route.fulfill({ response: res, json: body });
  });
  const p = await ctx.newPage();
  // the backend can cold-start: wait for real content, never capture a loading state
  const settle = async (sel) => {
    await p.waitForSelector(sel, { timeout: 150000 });
    await p.waitForFunction(() => !/Chargement/.test(document.body.innerText), null, { timeout: 150000 });
    await p.waitForLoadState('networkidle');
    await p.waitForTimeout(1400);
  };
  const writes = [];
  p.on('request', (r) => { if (r.url().includes('/api/') && r.method() !== 'GET' && !r.url().includes('/auth/login')) writes.push(r.method() + ' ' + r.url()); });

  await p.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await p.fill('input[type=email]', process.env.VI_EMAIL);
  await p.fill('input[type=password]', process.env.VI_PASS);
  await p.click('button[type=submit]');
  await p.waitForURL('**/user-dashboard', { timeout: 170000 });
  await settle('text=Mon parcours');

  const layout = { W, DPR };
  const park = async () => { await p.mouse.move(430, 34); await p.waitForTimeout(250); };
  const redact = () => p.evaluate(() => {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let tn;
    while ((tn = tw.nextNode())) { if (/\d{4,} DT/.test(tn.nodeValue)) tn.nodeValue = tn.nodeValue.replace(/\d{4,}(?= DT)/g, (m) => m.replace(/\B(?=(\d{3})+$)/g, '\u00a0')); }
    document.querySelectorAll('div.card').forEach((c) => { if (/^\s*Dossier de /.test(c.innerText)) c.style.display = 'none'; });
    document.querySelectorAll('*').forEach((e) => {
      if (e.children.length === 0 && /Erreur lors de la récupération/.test(e.textContent || '')) {
        let n = e; for (let i = 0; i < 4 && n.parentElement; i++) { const s = getComputedStyle(n); if (parseFloat(s.borderRadius) > 4 || s.backgroundColor !== 'rgba(0, 0, 0, 0)') break; n = n.parentElement; }
        n.style.display = 'none';
      }
    });
  });
  // Fit the viewport to the page content so nothing scrolls internally (real layout, just a taller window).
  const fit = async () => {
    await redact();
    const h = await p.evaluate(() => Math.max(...[...document.querySelectorAll('main')].map((m) => m.scrollHeight), document.documentElement.scrollHeight));
    await p.setViewportSize({ width: W, height: Math.ceil(h) });
    await p.waitForTimeout(900);
    await redact();
    const h2 = await p.evaluate(() => Math.max(...[...document.querySelectorAll('main')].map((m) => m.scrollHeight), document.documentElement.scrollHeight));
    if (Math.abs(h2 - h) > 2) { await p.setViewportSize({ width: W, height: Math.ceil(h2) }); await p.waitForTimeout(700); }
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(600);
    return p.evaluate(() => innerHeight);
  };
  const shot = async (name) => { await p.screenshot({ path: path.join(OUT, name + '.png') }); console.log('captured', name); };
  const nav = async (hash, sel) => { await p.locator(`a[href="#${hash}"]:visible`).first().click(); await p.waitForTimeout(600); await settle(sel); };

  // ---------------- ACCUEIL ----------------
  layout.accueil = { H: await fit() };
  await park();
  await shot('accueil');
  Object.assign(layout.accueil, await p.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    const cards = [...document.querySelectorAll('div.card')];
    const byTitle = (t) => cards.find((c) => c.innerText.trim().startsWith(t));
    const steps = document.querySelector('div.steps');
    const cells = [...steps.children].map((c) => ({ cell: box(c), dot: box(c.firstElementChild), label: c.innerText.split('\n').slice(1).join(' ') }));
    const link = [...document.querySelectorAll('a,button')].find((e) => /Voir mon dossier/.test(e.innerText));
    const badge = [...steps.parentElement.querySelectorAll('*')].find((e) => e.children.length === 0 && /Étape 3 sur 7/.test(e.textContent));
    const header = document.querySelector('header');
    const tabbar = [...document.querySelectorAll('nav')].find((n) => n.getBoundingClientRect().y > innerHeight - 140);
    const hero = document.querySelector('section.hero') || [...document.querySelectorAll('h2')][0];
    const s = getComputedStyle(cards[0]);
    return {
      stats: ['ÉTAPE ACTUELLE', 'À FAIRE', 'PAYÉ / RESTANT', 'MESSAGES'].map((t) => box(byTitle(t))),
      parcours: box(byTitle('Mon parcours')), steps: box(steps), cells, link: box(link), badge: badge ? box(badge) : null,
      paiement: box(byTitle('Paiement')), messages: box(byTitle('Messages')), contrat: box(byTitle('Contrat')),
      header: header ? box(header) : null, tabbar: tabbar ? box(tabbar) : null, hero: hero ? box(hero) : null,
      cardRadius: s.borderRadius, cardShadow: s.boxShadow,
    };
  }));
  // stat-card backplate (cards hidden) for the cascade
  await p.evaluate(() => { const c = [...document.querySelectorAll('div.card')].slice(0, 4); c.forEach((e) => (e.style.visibility = 'hidden')); });
  await shot('accueil-bp');
  await p.evaluate(() => { [...document.querySelectorAll('div.card')].forEach((e) => (e.style.visibility = '')); });
  // hover state of "Voir mon dossier →"
  await p.hover('text=Voir mon dossier');
  await p.waitForTimeout(500);
  await shot('accueil-hover');
  await park();
  if (process.env.ONLY === 'accueil') {
    const prev = JSON.parse(fs.readFileSync(path.join(OUT, 'layout.json'), 'utf8'));
    fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify(Object.assign(prev, { accueil: layout.accueil }), null, 1));
    console.log('non-GET API calls during capture:', writes.length ? writes : 'none');
    await browser.close();
    return;
  }

  // ---------------- CONTRAT (via "Voir le contrat") ----------------
  await p.locator('text=Voir le contrat').first().click();
  await p.waitForTimeout(600);
  await settle('text=Télécharger le contrat');
  layout.contrat = { H: await fit() };
  await park();
  await shot('contrat');
  Object.assign(layout.contrat, await p.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    const cards = [...document.querySelectorAll('div.card')].filter((c) => c.offsetParent);
    const btn = (t) => [...document.querySelectorAll('a,button')].find((e) => e.innerText.trim() === t);
    const title = [...document.querySelectorAll('h1,h2')].find((e) => /contrat/i.test(e.innerText));
    return { cards: cards.map((c) => ({ t: c.innerText.split('\n')[0].slice(0, 40), b: box(c) })), voir: btn('Voir le contrat') ? box(btn('Voir le contrat')) : null, dl: btn('Télécharger le contrat') ? box(btn('Télécharger le contrat')) : null, pick: btn('Sélectionner un fichier') ? box(btn('Sélectionner un fichier')) : null, title: title ? box(title) : null };
  }));
  if (layout.contrat.dl) {
    await p.mouse.move(layout.contrat.dl.x + layout.contrat.dl.w / 2, layout.contrat.dl.y + layout.contrat.dl.h / 2);
    await p.waitForTimeout(500);
    await shot('contrat-hover');
    await park();
  }

  // ---------------- MON DOSSIER ----------------
  await nav('dossier', 'div.card.folder');
  layout.dossier = { H: await fit() };
  await park();
  await shot('dossier');
  Object.assign(layout.dossier, await p.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    const folders = [...document.querySelectorAll('div.card.folder')];
    const strip = folders[0].parentElement;
    const cs = getComputedStyle(strip);
    const bars = folders.map((f) => {
      const cand = [...f.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 2 && r.height <= 8 && r.width > 40; });
      const track = cand[0];
      const fill = track && track.firstElementChild ? track.firstElementChild : null;
      return { track: track ? box(track) : null, fill: fill ? box(fill) : null, trackBg: track ? getComputedStyle(track).backgroundColor : null, fillBg: fill ? getComputedStyle(fill).backgroundColor : null };
    });
    const all = [...document.querySelectorAll('div.card')].find((c) => /Tous les documents/.test(c.innerText));
    const rows = all ? [...all.querySelectorAll('tbody tr, .row, tr')].filter((r) => r.getBoundingClientRect().height > 30).map(box) : [];
    const pills = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'En attente').map(box);
    const warn = document.querySelector('div.warn');
    const envoyer = [...document.querySelectorAll('button')].find((b) => /Envoyer/.test(b.innerText));
    return { strip: box(strip), scrollW: strip.scrollWidth, clientW: strip.clientWidth, overflowX: cs.overflowX, folders: folders.map(box), names: folders.map((f) => f.innerText.split('\n').filter(Boolean).slice(0, 5).join(' | ')), bars, all: all ? box(all) : null, rows, pills, warn: warn ? box(warn) : null, envoyer: envoyer ? box(envoyer) : null };
  }));
  // full folder strip (scroll container) stitched from two scroll positions
  const stripShots = async (prefix) => {
    const s = layout.dossier.strip;
    const maxScroll = Math.max(0, layout.dossier.scrollW - layout.dossier.clientW);
    const clip = { x: s.x, y: s.y - 14, width: s.w, height: s.h + 28 };
    await p.evaluate(() => { const f = document.querySelector('div.card.folder').parentElement; f.scrollLeft = 0; });
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, prefix + '-0.png'), clip });
    await p.evaluate((m) => { const f = document.querySelector('div.card.folder').parentElement; f.scrollLeft = m; }, maxScroll);
    await p.waitForTimeout(400);
    const real = await p.evaluate(() => document.querySelector('div.card.folder').parentElement.scrollLeft);
    await p.screenshot({ path: path.join(OUT, prefix + '-1.png'), clip });
    await p.evaluate(() => { const f = document.querySelector('div.card.folder').parentElement; f.scrollLeft = 0; });
    await p.waitForTimeout(300);
    return { maxScroll: real, clip };
  };
  layout.dossier.stripShot = await stripShots('strip');
  // backplate: the page with the strip's cards hidden (strip is re-drawn as a scrolling layer)
  await p.evaluate(() => { document.querySelectorAll('div.card.folder').forEach((e) => (e.style.visibility = 'hidden')); });
  await shot('dossier-bp');
  await p.evaluate(() => { document.querySelectorAll('div.card.folder').forEach((e) => (e.style.visibility = '')); });
  // hover + click "Personnel" (real interaction: filters the table to that folder)
  const f0 = layout.dossier.folders[0];
  await p.mouse.move(f0.x + f0.w * 0.4, f0.y + f0.h * 0.45);
  await p.waitForTimeout(500);
  layout.dossier.stripShotHover = await stripShots('strip-hover');
  await p.mouse.click(f0.x + f0.w * 0.4, f0.y + f0.h * 0.45);
  await p.waitForTimeout(1800);
  await park();
  const hSel = await fit();
  layout.dossierSel = { H: hSel };
  await shot('dossier-sel');
  Object.assign(layout.dossierSel, await p.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    const card = [...document.querySelectorAll('div.card')].find((c) => /^\s*Dossier\s*:/.test(c.innerText));
    const pills = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'En attente').map(box);
    return { table: card ? box(card) : null, title: card ? card.innerText.split('\n')[0] : null, pills };
  }));
  layout.dossierSel.stripShot = await stripShots('strip-sel');

  // ---------------- MESSAGERIE ----------------
  await nav('messagerie', 'div.chat');
  layout.messagerie = { H: await fit() };
  await park();
  await shot('messagerie');
  Object.assign(layout.messagerie, await p.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2) }; };
    const chat = document.querySelector('div.chat');
    const cards = [...chat.querySelectorAll(':scope > div.card')];
    const bubbleOf = (n) => { let e = n.parentElement; while (e && !(parseFloat(getComputedStyle(e).borderRadius) >= 8 && e.getBoundingClientRect().height > 30)) e = e.parentElement; return e; };
    const texts = []; const w = document.createTreeWalker(cards[0], NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const v = n.nodeValue.trim(); if (v === 'Hello' || v === 'How do I start?') texts.push(n); }
    const bubbles = texts.map((t) => { const b = bubbleOf(t); return { t: t.nodeValue.trim(), b: box(b), right: b.getBoundingClientRect().x > 200 }; });
    const input = chat.querySelector('input, textarea');
    const send = input ? [...input.parentElement.parentElement.querySelectorAll('button')].pop() : null;
    const row = (re) => { const el = [...cards[1].querySelectorAll('*')].find((e) => e.children.length === 0 && re.test(e.textContent)); let r = el; for (let i = 0; i < 3 && r; i++) r = r.parentElement; return el ? { text: box(el), row: box(r) } : null; };
    return { card: box(cards[0]), info: cards[1] ? box(cards[1]) : null, bubbles, input: input ? box(input) : null, send: send ? box(send) : null, jours: row(/Lundi/), heures: row(/09:00/), reponse: row(/3 à 10 minutes/), total: row(/^3$/) };
  }));
  await p.evaluate(() => {
    const chat = document.querySelector('div.chat');
    const card = chat.querySelector(':scope > div.card');
    const w = document.createTreeWalker(card, NodeFilter.SHOW_TEXT); let n; const hide = [];
    while ((n = w.nextNode())) { const v = n.nodeValue.trim(); if (v === 'Hello' || v === 'How do I start?') { let e = n.parentElement; while (e && !(parseFloat(getComputedStyle(e).borderRadius) >= 8 && e.getBoundingClientRect().height > 30)) e = e.parentElement; hide.push(e); } }
    hide.forEach((e) => (e.style.visibility = 'hidden'));
  });
  await shot('messagerie-bp');
  await p.evaluate(() => { document.querySelectorAll('div.chat *').forEach((e) => (e.style.visibility = '')); });
  if (layout.messagerie.input) {
    const i = layout.messagerie.input;
    await p.mouse.click(i.x + 40, i.y + i.h / 2);
    await p.waitForTimeout(600);
    await p.mouse.move(430, 34);
    await p.waitForTimeout(300);
    await shot('messagerie-focus');
  }

  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify(layout, null, 1));
  console.log('non-GET API calls during capture:', writes.length ? writes : 'none');
  await browser.close();
})();
