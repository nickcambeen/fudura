// Tekening met kader als PDF. Alle maten in mm op papier; kaartdelen zijn schaalvast vectorwerk op RD.
const CDN = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
const lader = () => window.jspdf ? Promise.resolve() : new Promise((ok, f) => { const s = document.createElement('script'); s.src = CDN; s.onload = ok; s.onerror = () => f(Error('jspdf')); document.head.append(s); });
export const SCHALEN = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
export const FORMAAT = { A3: [420, 297], A4: [297, 210] };
const M = 8, KOL = f => f === 'A3' ? 92 : 78;
export const venster = f => { const [w, h] = FORMAAT[f]; return { x: M, y: M, w: w - 2 * M - KOL(f), h: h - 2 * M }; };
const tx = s => String(s ?? '').replace(/\u2212/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2026/g, '...').replace(/[^\x20-\x7e\xa0-\xff\u2013\u2014\u20ac]/g, '?');
const plaatje = (u, cors) => new Promise((ok, f) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = f; i.src = u; });

async function ondergrond(c, V, S, cx, cy) {
  const [u, ext, mz] = c.BASE[c.o.onder], bw = V.w * S / 1000, bh = V.h * S / 1000;
  let z = mz; while (z > 0 && Math.max(bw, bh) / (3440.64 / 2 ** z) > 3300) z--;
  const r = 3440.64 / 2 ** z, s = r * 256, x0 = c.P.ox + cx - bw / 2, y1 = c.P.oy + cy + bh / 2;
  const k = document.createElement('canvas'); k.width = Math.round(bw / r); k.height = Math.round(bh / r);
  const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, k.width, k.height); g.globalAlpha = c.o.licht ? .55 : 1;
  const werk = []; let mis = 0;
  for (let x = Math.floor((x0 + 285401.92) / s); x * s - 285401.92 < x0 + bw; x++) for (let y = Math.floor((903401.92 - y1) / s); 903401.92 - y * s > y1 - bh; y++) werk.push([x, y]);
  const n = werk.length; await Promise.all(Array.from({ length: 10 }, async () => { while (werk.length) { const [x, y] = werk.pop(); try { const i = await plaatje(`${u}${z}/${x}/${y}${ext}`, true); g.drawImage(i, (x * s - 285401.92 - x0) / r, (y1 - (903401.92 - y * s)) / r, 256.5, 256.5); } catch (e) { mis++; } } }));
  return { d: k.toDataURL('image/jpeg', .86), mis, n };
}

export async function maakPdf(c) {
  await lader();
  const { P, bag, per, bl, kl, klic, o, h } = c, [W, H] = FORMAAT[o.form], kol = KOL(o.form), klein = o.form === 'A4';
  const doc = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: [W, H], compress: true }), nl = h.nl;
  doc.setProperties({ title: tx(`${o.titel} - ${P.name}`), subject: tx(P.adres), creator: 'Tracétekenaar' });
  const kleur = (k, f) => { const v = [1, 3, 5].map(i => parseInt(k.slice(i, i + 2), 16)); f ? doc.setFillColor(...v) : doc.setDrawColor(...v); return v; };
  const lt = (s, x, y, g = 8, op = {}) => { doc.setFont('helvetica', op.vet ? 'bold' : 'normal'); doc.setFontSize(g); doc.setTextColor(op.kl || '#14212b'); doc.text(tx(s), x, y, { align: op.al || 'left', ...(op.max ? { maxWidth: op.max } : {}), ...(op.hoek ? { angle: op.hoek } : {}) }); };
  const past = (s, g, m, vet) => { s = tx(s); doc.setFont('helvetica', vet ? 'bold' : 'normal'); doc.setFontSize(g); if (doc.getTextWidth(s) <= m) return s; while (s.length > 1 && doc.getTextWidth(s + '..') > m) s = s.slice(0, -1); return s + '..'; };
  const lijn = (x1, y1, x2, y2, w = .2, k = '#14212b', d) => { kleur(k); doc.setLineWidth(w); doc.setLineDashPattern(d || [], 0); doc.line(x1, y1, x2, y2); doc.setLineDashPattern([], 0); };
  const pad = (ps, st, w, k, d, vul, dicht) => { if (ps.length < 2) return; if (k) kleur(k); if (vul) kleur(vul, 1); doc.setLineWidth(w); doc.setLineCap('round'); doc.setLineJoin('round'); doc.setLineDashPattern(d || [], 0); doc.lines(ps.slice(1).map((p, i) => [p[0] - ps[i][0], p[1] - ps[i][1]]), ps[0][0], ps[0][1], [1, 1], st, !!dicht); doc.setLineDashPattern([], 0); doc.setLineCap('butt'); };
  const dekking = v => doc.setGState(new doc.GState({ opacity: v, 'stroke-opacity': v }));
  const rev = P.rev.at(-1) || { r: '-', d: '', o: '', n: '' };
  let logo = null; try { logo = await plaatje('/icon-192.png'); } catch (e) { }

  /* genummerde kruisingen, gelijk op kaart, lijst en profiel */
  const KR = []; for (const k of P.cables) for (const x of h.prof(k).x) KR.push({ n: 'K' + (KR.length + 1), k, x, d: h.depAt(k, x.s) });
  const sneden = P.sneden.length ? P.sneden : h.autoSnede();

  /* ---------- titelblok ---------- */
  const blok = (x, y, w, blad, schaal) => {
    const rij = 8.2, r = [['Project', P.name], ['Projectnr. / klant', P.ref || '-'], ['Locatie', P.adres], ['Onderdeel', blad]];
    doc.setFillColor(255, 255, 255); const hh = 17 + r.length * rij + 3 * rij; doc.rect(x, y, w, hh, 'F');
    if (logo) doc.addImage(logo, 'PNG', x + 3, y + 3, 11, 11); lt(past(o.titel, 11.5, w - 22, 1), x + (logo ? 17 : 3), y + 7.5, 11.5, { vet: 1 }); lt(o.status, x + (logo ? 17 : 3), y + 12.8, 8.5, { kl: '#b03d00', vet: 1 });
    let q = y + 17; for (const [a, b] of r) { lijn(x, q, x + w, q); lt(a, x + 2, q + 2.9, 5.8, { kl: '#566570' }); lt(past(b, 8.6, w - 4), x + 2, q + 6.7, 8.6); q += rij; }
    const cel = (n, a) => { lijn(x, q, x + w, q); a.forEach(([t, v], i) => { const cx = x + w / n * i; if (i) lijn(cx, q, cx, q + rij); lt(t, cx + 2, q + 2.9, 5.8, { kl: '#566570' }); lt(past(v || '-', 8.6, w / n - 3), cx + 2, q + 6.7, 8.6); }); q += rij; };
    cel(3, [['Getekend', o.get], ['Gecontroleerd', o.con], ['Datum', h.datum(rev.d)]]); cel(3, [['Schaal', schaal], ['Formaat', o.form], ['Revisie', rev.r]]); cel(2, [['Tekeningnummer', o.nr], ['Blad', '@' + doc.getNumberOfPages()]]);
    kleur('#14212b'); doc.setLineWidth(.4); doc.rect(x, y, w, hh); return hh;
  };
  const blokH = 17 + 7 * 8.2;

  /* ---------- blad 1: situatie ---------- */
  const V = venster(o.form), S = o.schaal, [cx, cy] = o.mid, X = e => V.x + V.w / 2 + (e - cx) * 1000 / S, Y = n => V.y + V.h / 2 - (n - cy) * 1000 / S, XY = p => [X(p[0]), Y(p[1])];
  const bw = V.w * S / 2000, bh = V.h * S / 2000, zicht = b => b[2] > cx - bw && b[0] < cx + bw && b[3] > cy - bh && b[1] < cy + bh, bb = ps => { const x = ps.map(p => p[0]), y = ps.map(p => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  let mis = 0; doc.saveGraphicsState(); doc.rect(V.x, V.y, V.w, V.h, null); doc.clip(); doc.discardPath();
  if (o.onder !== 'geen') { const g = await ondergrond(c, V, S, cx, cy); mis = g.mis; doc.addImage(g.d, 'JPEG', V.x, V.y, V.w, V.h, undefined, 'FAST'); }
  const leg = [];
  if (o.per) { for (const p of per) if (zicht(p.bb)) { for (const r of p.rings) pad(r.map(XY), 'S', .18, '#a07800', [2.5, 1], null, 1); const q = p.p; if (q.perceelnummer_plaatscoordinaat_x) lt(`${q.sectie} ${q.perceelnummer}`, X(q.perceelnummer_plaatscoordinaat_x - P.ox), Y(q.perceelnummer_plaatscoordinaat_y - P.oy), 5.5, { al: 'center', kl: '#7a5c00' }); } leg.push(['lijn', '#a07800', 'Kadastrale grens', [2.5, 1], .3]); }
  for (const b of bag) if (zicht(b.bb)) { dekking(.45); pad(b.rings[0].map(XY), 'F', .1, null, null, '#d9dde0', 1); dekking(1); for (const r of b.rings) pad(r.map(XY), 'S', .28, '#3b4a54', null, null, 1); } leg.push(['vlak', '#d9dde0', 'Pand (BAG)']);
  if (o.bl && bl.length) { for (const b of bl) if (zicht(b.bb)) { dekking(.22); for (const r of b.rings) pad(r.map(XY), 'F', .1, null, null, b.k[1], 1); dekking(1); for (const r of b.rings) pad(r.map(XY), 'S', .3, b.k[1], [1, 1], null, 1); } for (const [n, k] of new Map(bl.map(b => b.k))) leg.push(['vlak', k, 'Bodemloket: ' + n.toLowerCase()]); }
  if (o.klic && klic) { const T = new Map(); for (const k of kl) { if (klic.weg?.has(k.t) || !zicht(k.bb)) continue; T.set(k.t, h.th(k.t)); pad(k.p.map(XY), 'S', .25, h.th(k.t)[1], k.uit ? [1.5, 1] : null); } for (const g of klic.L.graaf) pad(g.map(XY), 'S', .4, '#111111', [4, 2], null, 1); for (const g of klic.L.ev) { pad(g.map(XY), 'S', .5, '#c00020', [1.5, 1.5], null, 1); } for (const [, v] of T) leg.push(['lijn', v[1], 'KLIC: ' + v[0].toLowerCase(), null, .4]); if (klic.L.ev.length) leg.push(['lijn', '#c00020', 'Eis voorzorgsmaatregel', [1.5, 1.5], .5]); }
  const doos = [], label = (x, y, s, k, g = 7) => { doc.setFont('helvetica', 'bold'); doc.setFontSize(g); s = tx(s); const w = doc.getTextWidth(s) + 2.2, hh = g * .3528 + 1.8; for (const [a, b] of [[0, 0], [0, -hh - .6], [0, hh + .6], [w * .6, -hh], [-w * .6, hh], [0, -2.2 * hh], [0, 2.2 * hh], [w, 0], [-w, 0]]) { const r = [x + a - w / 2, y + b - hh / 2, w, hh]; if (r[0] < V.x + 1 || r[1] < V.y + 1 || r[0] + w > V.x + V.w - 1 || r[1] + hh > V.y + V.h - 1 || doos.some(d => r[0] < d[0] + d[2] && r[0] + w > d[0] && r[1] < d[1] + d[3] && r[1] + hh > d[1])) continue; doos.push(r); if (a || b) lijn(x, y, x + a, y + b, .15, k); kleur('#ffffff', 1); kleur(k); doc.setLineWidth(.2); doc.roundedRect(...r, .6, .6, 'FD'); lt(s, x + a, y + b + g * .125, g, { vet: 1, al: 'center', kl: k }); return; } };
  for (const a of P.assets) { for (const v of h.vluchtR(a)) { dekking(.35); pad(v.map(XY), 'F', .1, null, null, '#2f9e44', 1); dekking(1); } if (a.vrij.some(v => v)) pad(h.vrijR(a).map(XY), 'S', .3, '#e4570b', [1.6, 1], null, 1); for (const d of h.deurL(a)) pad(d.map(XY), 'S', .18, '#14212b'); }
  const soorten = new Set(); for (const k of P.cables) { const p = h.prof(k).K.pts, hh = h.hohK(k) * 1000 / S, los = k.par > 1 && hh > .4, dik = los ? Math.max(.15, h.breedK(k) * 1000 / S) : Math.max(.3, h.breedK(k) * 1000 / S); for (const u of los ? h.ketens(k, p) : [p]) pad(u.map(XY), 'S', dik + (los ? .3 : .55), '#ffffff'); for (const u of los ? h.ketens(k, p) : [p]) pad(u.map(XY), 'S', dik, h.KAB[k.kind][1], k.wijze === 'grond' ? null : [2.5, 1.5]); soorten.add(k.kind); }
  for (const a of P.assets) { const r = h.hoek(a).map(XY); pad(r, 'FD', .3, '#14212b', null, h.zones(a).length ? '#eceae4' : a.col, 1); for (const z of h.zones(a)) { dekking(.16); pad(z.r.map(XY), 'F', .1, null, null, z.k, 1); dekking(1); pad(z.r.map(XY), 'S', .18, '#14212b', null, null, 1); const g = Math.min(9, Math.min(z.h, z.b / z.t.length * 1.6) * 1000 / S * 1.7); if (g >= 3) { const [mx, my] = XY(z.m), w = h.leesH(a.rot) * Math.PI / 180, q = g * .125; doc.setFont('helvetica', 'bold'); doc.setFontSize(g); doc.setTextColor(z.k); const tw = doc.getTextWidth(z.t) / 2; doc.text(z.t, mx - tw * Math.cos(w) + q * Math.sin(w), my + tw * Math.sin(w) + q * Math.cos(w), { angle: h.leesH(a.rot) }); } } lijn(...r[0], ...r[1], .8); doos.push([Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])) - Math.min(...r.map(p => p[0])), Math.max(...r.map(p => p[1])) - Math.min(...r.map(p => p[1]))]); }
  KR.forEach(z => { const [x, y] = XY(z.x.s); kleur('#ffffff', 1); kleur('#14212b'); doc.setLineWidth(.35); doc.circle(x, y, 1, 'FD'); });
  sneden.forEach(s => { const a = XY(s.a), b = XY(s.b); pad([a, b], 'S', .45, '#14212b', [4, 1.2, .8, 1.2]); [a, b].forEach((p, i) => { kleur('#14212b', 1); doc.circle(...p, 2.3, 'F'); lt(s.n + (i ? "'" : ''), p[0], p[1] + .95, 7.5, { vet: 1, al: 'center', kl: '#ffffff' }); doos.push([p[0] - 2.4, p[1] - 2.4, 4.8, 4.8]); }); });
  for (const a of P.assets) { const r = h.hoek(a).map(XY); label(X(a.e), Math.min(...r.map(p => p[1])) - 3, a.name, '#14212b', klein ? 6 : 7); }
  for (const k of P.cables) { const q = h.prof(k).K.pts; let m = 1, L = 0; for (let i = 1; i < q.length; i++) { const d = h.afst(q[i - 1], q[i]); if (d > L) { L = d; m = i; } } const p = XY([(q[m - 1][0] + q[m][0]) / 2, (q[m - 1][1] + q[m][1]) / 2]); label(p[0], p[1], `${k.name}  ${k.par > 1 ? k.par + 'x ' : ''}${k.spec}`, h.KAB[k.kind][1], klein ? 6 : 7); }
  KR.forEach(z => { const [x, y] = XY(z.x.s); label(x, y - 3, z.n, '#14212b', 6); });
  doc.restoreGraphicsState();
  for (const k of soorten) leg.unshift(['lijn', h.KAB[k][1], h.KAB[k][0] + ' (nieuw)', null, .9]);
  leg.push(['asset', '#8893a0', 'Asset, dikke zijde is de deurzijde']); if (P.assets.some(a => a.vrij.some(v => v))) leg.push(['lijn', '#e4570b', 'Vrije ruimte', [1.6, 1], .3]); if (P.assets.some(a => h.vluchtR(a).length)) leg.push(['vlak', '#2f9e44', 'Vluchtruimte bij open deur']); if (KR.length) leg.push(['kr', '', 'Kruising, zie lijst']); leg.push(['lijn', '#14212b', 'Doorsnede', [4, 1.2, .8, 1.2], .45]);

  const kader = () => { kleur('#14212b'); doc.setLineWidth(.6); doc.rect(M, M, W - 2 * M, H - 2 * M); };
  kader(); const kx = V.x + V.w; lijn(kx, M, kx, H - M, .4);
  let y = M + 6; const by = H - M - blokH;
  /* noordpijl en schaalbalk */
  { const nx = W - M - 11, ny = M + 4; kleur('#14212b', 1); doc.triangle(nx, ny, nx - 3.6, ny + 13, nx, ny + 10, 'F'); kleur('#14212b'); doc.setLineWidth(.3); doc.triangle(nx, ny, nx + 3.6, ny + 13, nx, ny + 10, 'S'); lt('N', nx, ny + 17.5, 9, { vet: 1, al: 'center' });
    const st = [1, 2, 5, 10, 20, 25, 50, 100, 200].filter(v => v * 1000 / S * 2 <= kol - 36).at(-1) || 1, l = st * 1000 / S; lt(`Schaal 1:${S}`, kx + 4, y, 10, { vet: 1 }); for (let i = 0; i < 2; i++) { kleur(i ? '#ffffff' : '#14212b', 1); kleur('#14212b'); doc.setLineWidth(.2); doc.rect(kx + 4 + i * l, y + 3, l, 2, 'FD'); } [0, 1, 2].forEach(i => lt(String(i * st) + (i === 2 ? ' m' : ''), kx + 4 + i * l, y + 8.4, 6.5, { al: i ? 'center' : 'left' })); y += 14; lt('RD-coördinaten (EPSG:28992)', kx + 4, y, 6.2, { kl: '#566570' }); y += 7; }
  lijn(kx, y, W - M, y); y += 5; lt('Legenda', kx + 4, y, 9, { vet: 1 }); y += 5;
  const revH = 11 + Math.min(4, P.rev.length) * 4.6, notH = 25, legMax = by - revH - notH - 3, stap = Math.min(5, (legMax - y) / Math.max(1, leg.length));
  for (const [t, k, s, d, w] of leg) { if (t === 'lijn') lijn(kx + 4, y - .9, kx + 15, y - .9, w, k, d); else if (t === 'vlak') { dekking(.5); kleur(k, 1); doc.rect(kx + 4, y - 2.4, 11, 3, 'F'); dekking(1); kleur('#3b4a54'); doc.setLineWidth(.2); doc.rect(kx + 4, y - 2.4, 11, 3); } else if (t === 'asset') { kleur(k, 1); kleur('#14212b'); doc.setLineWidth(.25); doc.rect(kx + 6, y - 2.6, 7, 3.2, 'FD'); lijn(kx + 6, y + .6, kx + 13, y + .6, .8); } else { kleur('#ffffff', 1); kleur('#14212b'); doc.setLineWidth(.35); doc.circle(kx + 9.5, y - 1, 1, 'FD'); } lt(past(s, Math.min(7.2, stap * 1.5), kol - 21), kx + 18, y, Math.min(7.2, stap * 1.5)); y += stap; }
  y = by - revH - notH; lijn(kx, y, W - M, y); y += 4.2; const opm = [klic ? `KLIC ${klic.nr}${klic.dat ? ' van ' + h.datum(klic.dat) : ''} verwerkt. Ligging en diepte zijn niet exact.` : 'KLIC-gegevens zijn niet verwerkt.', 'Voor graven is een geldige graafmelding verplicht. Maak proefsleuven op kruisingen.', 'Diepten in m onder een vlak aangenomen maaiveld.', 'Bron: PDOK, Kadaster, BAG, Beeldmateriaal.nl (CC BY 4.0).']; lt('Opmerkingen', kx + 4, y, 7.5, { vet: 1 }); y += 3.6; for (const s of opm) { const r = doc.setFont('helvetica', 'normal').setFontSize(6.2).splitTextToSize(tx(s), kol - 8); for (const q of r) { lt(q, kx + 4, y, 6.2); y += 2.6; } }
  y = by - revH; lijn(kx, y, W - M, y); y += 4.2; lt('Revisie', kx + 4, y, 7, { vet: 1 }); lt('Datum', kx + 17, y, 6.5, { kl: '#566570' }); lt('Omschrijving', kx + 34, y, 6.5, { kl: '#566570' }); lt('Door', W - M - 12, y, 6.5, { kl: '#566570' }); y += 4.4; for (const r of P.rev.slice(-4)) { lt(r.r, kx + 4, y, 7, { vet: 1 }); lt(h.datum(r.d), kx + 17, y, 6.8); lt(past(r.o, 6.8, kol - 49), kx + 34, y, 6.8); lt(past(r.n, 6.8, 11), W - M - 12, y, 6.8); y += 4.6; }
  blok(kx, by, kol, 'Situatie', '1:' + S);

  /* ---------- vervolgbladen ---------- */
  const bw2 = klein ? 92 : 110; let yy = 0; const onder = H - M - 13;
  const strook = blad => { const y0 = H - M - 10; doc.setFillColor(255, 255, 255); lijn(M, y0, W - M, y0, .4); const v = [['Project', P.name, .26], ['Projectnr. / klant', P.ref || '-', .17], ['Tekening', o.titel + ', ' + blad, .25], ['Tekeningnr.', o.nr || '-', .12], ['Revisie', rev.r, .06], ['Datum', h.datum(rev.d), .08], ['Blad', '@' + doc.getNumberOfPages(), .06]]; let x = M; for (const [t, s, f] of v) { const w = (W - 2 * M) * f; if (x > M) lijn(x, y0, x, H - M); lt(t, x + 2, y0 + 3.2, 5.6, { kl: '#566570' }); lt(past(s, 7.8, w - 3), x + 2, y0 + 7.6, 7.8); x += w; } };
  let naam = ''; const nieuw = n => { naam = n; doc.addPage([W, H], 'landscape'); kader(); strook(n); yy = M + 9; };
  const kop = s => { if (yy > onder - 22) nieuw(naam); lt(s, M + 6, yy, 11, { vet: 1 }); yy += 4; };
  const tabel = (kk, rijen) => { const w = W - 2 * M - 12, tot = kk.reduce((s, k) => s + k[1], 0), xs = []; let x = M + 6; for (const k of kk) { xs.push([x, w * k[1] / tot]); x += w * k[1] / tot; } const g = klein ? 6.2 : 7.4, rh = klein ? 4.6 : 5.4, hd = () => { kleur('#0f4c5c', 1); doc.rect(M + 6, yy, w, rh + .6, 'F'); kk.forEach((k, i) => lt(past(k[0], g, xs[i][1] - 2, 1), k[2] ? xs[i][0] + xs[i][1] - 1.5 : xs[i][0] + 1.5, yy + rh - 1.3, g, { vet: 1, kl: '#ffffff', al: k[2] ? 'right' : 'left' })); yy += rh + .6; }; hd();
    rijen.forEach((r, j) => { if (yy + rh > onder) { nieuw(naam); hd(); } if (j % 2) { kleur('#eef2f4', 1); doc.rect(M + 6, yy, w, rh, 'F'); } r.forEach((s, i) => lt(past(s, g, xs[i][1] - 2), kk[i][2] ? xs[i][0] + xs[i][1] - 1.5 : xs[i][0] + 1.5, yy + rh - 1.5, g, { al: kk[i][2] ? 'right' : 'left' })); lijn(M + 6, yy + rh, M + 6 + w, yy + rh, .08, '#9aa6ad'); yy += rh; }); yy += 9; };
  const wie = p => p.a ? (P.assets.find(a => a.id === p.a)?.name || '-') + (p.p ? ` (${p.p}${p.v ? ', veld ' + p.v.join('+') : ''})` : '') : '-';
  if (P.cables.length || P.assets.length) {
    nieuw('Lijsten');
    if (P.cables.length) { kop('Kabellijst'); const rr = P.cables.map(k => { const m = h.meetK(k); return [k.name, h.KAB[k.kind][0], k.spec, wie(k.pts[0]), wie(k.pts.at(-1)), k.wijze === 'grond' ? 'In de grond' : 'Kabelgoot', nl(k.depth, 2), nl(m.F.max, 2), k.r ? nl(k.r, 2) : '-', String(k.par), h.afT(k), k.par > 1 ? nl(h.hohK(k) * 1000, 0) : '-', nl(m.h), nl(m.een, 2), nl(m.tot)]; }); tabel([['Kabel', 9], ['Soort', 12], ['Type', 20], ['Van', 15], ['Naar', 15], ['Aanleg', 9], ['Diepte', 6, 1], ['Diepst', 6, 1], ['Buigradius', 8, 1], ['Ketens', 6, 1], ['Tussenruimte', 11], ['H.o.h. mm', 8, 1], ['Tracé m', 8, 1], ['Per stuk m', 9, 1], ['Totaal m', 9, 1]], rr); lt('Per stuk is inclusief verticaal, aansluitlengte en overlengte.', M + 6, yy - 5.5, 6.4, { kl: '#566570' }); yy += 4; }
    if (P.assets.length) { kop('Assets'); tabel([['Asset', 21], ['Type', 22], ['L x B x H (m)', 14], ['Vrij voor/achter/links/rechts (m)', 20], ['Vluchtruimte', 9, 1], ['Rotatie', 7, 1], ['RD X', 11, 1], ['RD Y', 11, 1], ['Gewicht kg', 9, 1], ['Bron maten', 26]], P.assets.map(a => [a.name, a.v || 'Eigen maten', `${nl(a.l, 2)} x ${nl(a.b, 2)} x ${nl(a.h, 2)}`, a.vrij.some(v => v) ? a.vrij.map(v => nl(v, 2)).join(' / ') : '-', h.vluchtM(a) != null ? nl(Math.max(0, h.vluchtM(a)), 2) + ' m' : '-', nl(a.rot, 0) + '°', nl(P.ox + a.e, 2), nl(P.oy + a.n, 2), a.kg ? nl(a.kg, 0) : '-', h.bron(a) || '-'])); }
    if (KR.length) { kop('Kruisingen'); tabel([['Nr.', 5], ['Kabel', 10], ['Kruist', 24], ['Diepte kruisend object', 14, 1], ['Bron diepte', 24], ['Diepte kabel', 11, 1], ['Ruimte hart-op-hart', 14, 1], ['RD X', 11, 1], ['RD Y', 11, 1]], KR.map(z => [z.n, z.k.name, z.x.naam, nl(z.x.d, 2) + ' m', z.x.bron || 'ontwerp', nl(z.d, 2) + ' m', nl(Math.abs(z.d - z.x.d), 2) + ' m', nl(P.ox + z.x.s[0], 2), nl(P.oy + z.x.s[1], 2)])); }
  }
  /* profielen en doorsnedes */
  const kies = (l, b, a) => a.find(s => l * 1000 / s <= b) || a.at(-1);
  const grond = (x, y, w, m, sv, L, sh) => { const hh = m * 1000 / sv; kleur('#efe8dc', 1); doc.rect(x, y, w, hh, 'F'); lijn(x, y, x + w, y, .7, '#5b7f5b'); for (let d = .5; d <= m + 1e-6; d += .5) { lijn(x, y + d * 1000 / sv, x + w, y + d * 1000 / sv, .1, '#9aa6ad'); lt('-' + nl(d), x - 1.5, y + d * 1000 / sv + .9, 6.2, { al: 'right', kl: '#566570' }); } lt('mv', x - 1.5, y + .9, 6.2, { al: 'right', kl: '#566570' }); const st = [.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].find(s => s * 1000 / sh >= 14) || 500; for (let s = 0; s <= L + 1e-6; s += st) { const q = x + s * 1000 / sh; lijn(q, y + hh, q, y + hh + 1.2, .15); lt(nl(s, st < 1 ? 1 : 0), q, y + hh + 4, 6, { al: 'center', kl: '#566570' }); } return hh; };
  const bx = W - 2 * M - 32, G = P.cables.filter(k => k.wijze === 'grond' && h.prof(k).h > .5);
  if (G.length || sneden.length) {
    nieuw('Lengteprofielen en doorsnedes');
    for (const k of G) { const F = h.prof(k), m = Math.ceil(Math.max(1, F.max + .2, ...F.x.map(x => Math.min(x.d, 5) + .2)) * 2) / 2, sh = kies(F.h, bx, SCHALEN), sv = m > 3 ? 100 : 50, nodig = m * 1000 / sv + 22; if (yy + nodig > onder) nieuw(naam); lt(`Lengteprofiel ${k.name}`, M + 6, yy, 10, { vet: 1 }); lt(`H 1:${sh}, V 1:${sv}`, W - M - 6, yy, 7.5, { al: 'right', kl: '#566570' }); yy += 8; const x0 = M + 16, w = F.h * 1000 / sh; grond(x0, yy, w, m, sv, F.h, sh); pad([...(F.m0 ? [] : [[x0, yy]]), ...F.p3.map((p, i) => [x0 + F.S[i] * 1000 / sh, yy + p[2] * 1000 / sv]), ...(F.m1 ? [] : [[x0 + w, yy]])], 'S', .8, h.KAB[k.kind][1]); F.x.forEach((x, i) => { const q = x0 + x.st * 1000 / sh, u = yy + Math.min(x.d, m) * 1000 / sv; kleur(x.col, 1); kleur('#14212b'); doc.setLineWidth(.2); doc.circle(q, u, 1.1, 'FD'); lijn(q, yy - 1, q, u - 1.1, .1, '#566570', [.8, .8]); lt(KR.find(z => z.x === x)?.n || '', q, yy - 1.8 - (i % 2) * 2.5, 6.2, { al: 'center', vet: 1 }); }); lt('van ' + wie(k.pts[0]), x0, yy + m * 1000 / sv + 8, 6.4, { kl: '#566570' }); lt('naar ' + wie(k.pts.at(-1)), x0 + w, yy + m * 1000 / sv + 8, 6.4, { al: w > 60 ? 'right' : 'left', kl: '#566570' }); yy += m * 1000 / sv + 16; }
    for (const s of sneden) { const L = h.afst(s.a, s.b), Q = h.snijpunten(s.a, s.b).filter(q => q.d >= 0), m = Math.ceil(Math.max(1, ...Q.map(q => Math.min(q.d, 5) + .3)) * 2) / 2, tb = klein ? 105 : 150, sh = kies(L, W - 2 * M - 30 - tb, [20, 25, 50, 100, 200, 250, 500, 1000]), sv = Math.min(sh, m > 2 ? 50 : 25), nodig = Math.max(m * 1000 / sv + 14, Q.length * 4 + 10) + 12; if (yy + nodig > onder) nieuw(naam);
      lt(`Doorsnede ${s.n} - ${s.n}'${s.auto ? ' (automatisch gekozen)' : ''}`, M + 6, yy, 10, { vet: 1 }); lt(`H 1:${sh}, V 1:${sv}`, W - M - 6, yy, 7.5, { al: 'right', kl: '#566570' }); yy += 8; const x0 = M + 16, w = L * 1000 / sh; grond(x0, yy, w, m, sv, L, sh); Q.forEach((q, i) => { const a = x0 + q.s * 1000 / sh, u = yy + Math.min(q.d, m) * 1000 / sv; kleur(q.col, 1); kleur('#14212b'); doc.setLineWidth(q.eigen ? .4 : .15); doc.circle(a, u, q.eigen ? 1.7 : 1.2, 'FD'); lt(String(i + 1), a, u - 2.4, 6.2, { al: 'center', vet: 1 }); });
      const tx0 = W - M - tb; Q.forEach((q, i) => { const u = yy + 2 + i * 4; if (u > onder) return; lt(String(i + 1), tx0, u, 6.8, { vet: 1 }); kleur(q.col, 1); doc.circle(tx0 + 6, u - .9, 1, 'F'); lt(past(q.naam + (q.bron ? `, ${q.bron}` : ''), 6.8, tb - 52), tx0 + 9, u, 6.8); lt(`${nl(q.s, 2)} m`, W - M - 24, u, 6.8, { al: 'right' }); lt(`-${nl(q.d, 2)} m`, W - M - 6, u, 6.8, { al: 'right', vet: 1 }); }); if (!Q.length) lt('Geen kabels of leidingen op deze lijn.', tx0, yy + 2, 6.8); yy += nodig - 4; }
  }
  /* bladnummers n/m */
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); const p = doc.internal.pages[i]; for (let j = 0; j < p.length; j++) if (typeof p[j] === 'string') p[j] = p[j].replace(`(@${i})`, `(${i} / ${n})`); }
  return { blob: doc.output('blob'), bladen: n, mis };
}
