// Capture ViaItalia student dashboard textures (2x) + layout.json.
// Usage: VI_EMAIL=... VI_PASS=... node scripts/capture.js
// Credentials come from env only; never stored. Personal data is masked/replaced with fictional content.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = 'https://viaitaliaredesign.vercel.app';
const OUT = path.join(__dirname, '..', 'public', 'textures');

const sanitize = () => {
  // Hide email under sidebar user, and any other students' file cards.
  document.querySelectorAll('div.user *').forEach(el => {
    if (el.children.length === 0 && /@/.test(el.textContent)) el.textContent = 'Espace étudiant';
  });
  document.querySelectorAll('div.card').forEach(c => { if (/Dossier de /.test(c.innerText)) c.style.display = 'none'; });
  document.querySelectorAll('div.card').forEach(c => { if (/^\s*Contrat/.test(c.innerText)) c.style.display = 'none'; });
  // Fictional, cleaner demo content
  const repl = (re, s) => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) if (re.test(n.nodeValue.trim())) n.nodeValue = s;
  };
  const texts = () => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const a = []; let n; while ((n = w.nextNode())) a.push(n); return a; };
  const fromTeam = (n) => {
    const chat = n.parentElement.closest('div.chat');
    if (chat) { const c = chat.firstElementChild.getBoundingClientRect(); const r = n.parentElement.getBoundingClientRect(); return r.x + r.width / 2 < c.x + c.width / 2; }
    let e = n.parentElement;
    for (let i = 0; i < 6 && e; i++, e = e.parentElement) {
      const t = e.innerText.trim();
      if (/^Vous/.test(t)) return false;
      if (/^(L.équipe|Support)/.test(t)) return true;
      const m = getComputedStyle(e).backgroundColor.match(/\d+/g);
      if (m && (m.length < 4 || +m[3] !== 0) && +m[1] > +m[0] + 30 && +m[1] < 200) return false; // green student bubble
      if (m && (m.length < 4 || +m[3] !== 0) && +m[0] > 200) return true; // light team bubble
    }
    return false;
  };
  for (const n of texts()) {
    const v = n.nodeValue.trim();
    if (v === 'How do I start?') n.nodeValue = 'Parfait, merci beaucoup !';
    else if (v === 'Hello') n.nodeValue = fromTeam(n) ? 'Bienvenue Mohamed ! Pensez à envoyer votre relevé de notes.' : 'Bonjour, je viens de créer mon dossier.';
    else if (v === 'file.pdf') n.nodeValue = 'PDF';
  }
  const names = ['releve_de_notes.pdf', 'passeport.pdf', 'photo_identite.pdf']; let k = 0;
  for (const n of texts()) if (n.nodeValue.trim() === 'file') n.nodeValue = names[k++ % names.length];
};

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.setItem('viatalia-theme', 'dark'); } catch (e) {} });
  const p = await ctx.newPage();
  await p.goto(BASE + '/login', { waitUntil: 'networkidle' });
  await p.fill('input[type=email]', process.env.VI_EMAIL);
  await p.fill('input[type=password]', process.env.VI_PASS);
  await p.click('button[type=submit]');
  await p.waitForURL('**/user-dashboard', { timeout: 30000 });
  await p.waitForLoadState('networkidle');
  const layout = {};
  const box = (sel) => p.$$eval(sel, els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }));
  const shot = async (name) => {
    await p.evaluate(sanitize);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(800);
    await p.mouse.move(1919, 1079);
    await p.evaluate(sanitize);
    await p.screenshot({ path: `${OUT}/${name}.png` });
  };
  await p.waitForTimeout(1500);
  await shot('accueil');
  layout.accueil = {
    pageH: 1080,
    stats: await box('div.card.stat'),
    parcours: (await box('div.steps'))[0],
    stepDots: await p.$$eval('div.steps > *', els => els.map(e => { const c = e.firstElementChild || e; const r = c.getBoundingClientRect(); const t = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, cell: { x: t.x, y: t.y, w: t.width, h: t.height } }; })),
    pay: (await box('div.card.pay'))[0],
    hero: (await box('section.hero'))[0],
    sidebar: (await box('aside'))[0],
  };
  layout.accueil.messages = (await p.$$eval('div.grid.g2 > div.card', els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })))[1];
  for (const t of ['dossier', 'messagerie']) {
    await p.locator(`a[href="#${t}"]`).first().click();
    await p.waitForTimeout(2500);
    await p.waitForLoadState('networkidle');
    await shot(t);
  }
  // dossier boxes (need to re-open)
  await p.locator('a[href="#dossier"]').first().click(); await p.waitForTimeout(2000); await p.evaluate(sanitize);
  layout.dossier = { pageH: 1080, folders: await box('div.card.folder'), table: (await box('div.card'))[5] || null, warn: (await box('div.warn'))[0] };
  layout.dossier.allDocs = await p.$$eval('div.card', els => { const e = els.find(x => /Tous les documents/.test(x.innerText)); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await p.locator('a[href="#messagerie"]').first().click(); await p.waitForTimeout(2000); await p.evaluate(sanitize);
  layout.messagerie = { pageH: 1080, chat: (await box('div.chat > div.card'))[0], info: (await box('div.chat > div.card.info'))[0] };
  layout.messagerie.bubbles = await p.evaluate(() => {
    const out = [];
    for (const t of ['Bonjour, je viens', 'Bienvenue Mohamed', 'Parfait, merci']) {
      const w = document.createTreeWalker(document.querySelector('div.chat'), NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) if (n.nodeValue.includes(t)) break;
      let e = n.parentElement;
      while (e && !(getComputedStyle(e).borderRadius !== '0px' && parseFloat(getComputedStyle(e).borderRadius) >= 8 && e.getBoundingClientRect().height > 40)) e = e.parentElement;
      const r = e.getBoundingClientRect(); out.push({ t, x: r.x, y: r.y, w: r.width, h: r.height });
    }
    return out;
  });
  layout.tokens = await p.evaluate(() => { const cs = getComputedStyle(document.body); const h = getComputedStyle(document.querySelector('h2')); const a = getComputedStyle(document.querySelector('aside')); const btn = document.querySelector('button.btn, .btn'); return { bodyFont: cs.fontFamily, bodyBg: cs.backgroundColor, text: cs.color, h2Font: h.fontFamily, h2Weight: h.fontWeight, h2Size: h.fontSize, h2Color: h.color, h2Spacing: h.letterSpacing, asideBg: a.backgroundImage + ' | ' + a.backgroundColor, btnBg: btn ? getComputedStyle(btn).backgroundColor : null }; });
  // sidebar logo crop for brand shots
  await p.locator('aside div.logo').screenshot({ path: `${OUT}/logo.png`, omitBackground: true });
  layout.logo = (await box('aside div.logo'))[0];
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify(layout, null, 2));
  await b.close();
  console.log('ok');
})();
