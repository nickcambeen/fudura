/* Fudura tekenkader, gelijk aan de SLD's (eendraadsschema's BioVerbeek, dec 2026):
   A3 liggend, één kaderlijn op 10 mm, titel linksboven (vet 14 pt + grijze subregel),
   titelblok rechtsonder 180 mm breed: kop met Fudura-beeldmerk + "fudura" (navy) en "Engineering MS/LS",
   daaronder rijen van 6 mm: Opdrachtgever · Locatie · Station · Tekening · Status · Getekend · Datum · Formaat / blad,
   en grijze bron-/opmerkingregels linksonder.
   Gebruik: FudKader.wrap(binnenSvg, {kop, sub, opdrachtgever, locatie, station, tekening, status, getekend, datum, blad, voet:[...], mmPerEenheid}) */
(function(){
  const W = 420, H = 297, NAVY = '#06296B', GRIJS = '#737373', ZW = '#000';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const pt = p => p*0.3528;                                                    // punt → mm
  let ICON = '/icon-192.png';                                                  // wordt data-URL zodat de SVG ook los werkt
  try { fetch('/icon-192.png').then(r => r.ok ? r.blob() : null).then(b => { if(!b) return; const f = new FileReader(); f.onload = () => ICON = f.result; f.readAsDataURL(b); }).catch(() => {}); } catch(e) {}
  const schaalRond = n => [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 5000].find(v => v >= n*0.98) || Math.round(n);
  const T = (x, y, t, size, o) => { o = o || {}; return `<text x="${x}" y="${y}" font-size="${pt(size)}"${o.bold ? ' font-weight="700"' : ''} fill="${o.col || ZW}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}>${esc(t)}</text>`; };
  function wrap(binnen, m){
    m = m || {};
    const vandaag = new Date().toLocaleDateString('nl-NL', {day: '2-digit', month: '2-digit', year: 'numeric'}).replace(/\//g, '-');
    const ax = 16, ay = 34, aw = W - 32, ah = (H - 10 - 68) - ay - 4;          // tekenvlak boven het titelblok
    const vb = (binnen.match(/viewBox="([^"]+)"/) || [])[1], vbn = vb ? vb.split(/[\s,]+/).map(Number) : null, k = vbn ? Math.min(aw/vbn[2], ah/vbn[3]) : 1;
    const schaal = m.schaal || (m.mmPerEenheid && vbn ? '1:' + schaalRond(m.mmPerEenheid/k) : '');
    let o = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" font-family="DejaVu Sans, Verdana, Arial, sans-serif">`;
    o += `<rect width="${W}" height="${H}" fill="#fff"/><rect x="10" y="10" width="400" height="277" fill="none" stroke="${ZW}" stroke-width="${pt(1.0)}"/>`;
    o += T(20, H - 275, m.kop || '', 14, {bold: true}) + T(20, H - 268, m.sub || '', 9, {col: GRIJS});
    const rijen = [['Opdrachtgever', m.opdrachtgever || 'Fudura'], ['Locatie', m.locatie || 'n.v.t.'], [m.onderdeelLabel || 'Station', m.station || ''], ['Tekening', m.tekening || ''],
      ['Status', m.status || 'Concept'], ['Getekend', m.getekend || 'N. Cambeen, Fudura'], ['Datum', m.datum || vandaag],
      ['Formaat / blad', 'A3 / ' + (m.blad || '1 van 1') + (schaal ? '   ·   schaal ca. ' + schaal : '')]];
    const x0 = 230, w = 180, h = 6, y0 = 10, n = rijen.length, top = y0 + h*n + 10, Y = y => H - y;
    o += `<rect x="${x0}" y="${Y(top)}" width="${w}" height="${h*n + 10}" fill="#fff" stroke="${ZW}" stroke-width="${pt(0.8)}"/>`;
    o += `<image x="${x0 + 3}" y="${Y(y0 + h*n + 1.5 + 7)}" width="7" height="7" href="${ICON}" xlink:href="${ICON}"/>`;
    o += T(x0 + 12, Y(y0 + h*n + 3.2), 'fudura', 12, {bold: true, col: NAVY}) + T(x0 + w - 3, Y(y0 + h*n + 3.2), 'Engineering MS/LS', 7.5, {col: GRIJS, anchor: 'end'});
    rijen.slice().reverse().forEach(([kk, v], i) => { const y = y0 + i*h;
      o += `<line x1="${x0}" y1="${Y(y + h)}" x2="${x0 + w}" y2="${Y(y + h)}" stroke="${ZW}" stroke-width="${pt(0.3)}"/>`;
      o += T(x0 + 2, Y(y + 1.9), kk, 6.5, {col: GRIJS}) + T(x0 + 40, Y(y + 1.9), v, 7.5); });
    o += `<line x1="${x0 + 38}" y1="${Y(y0)}" x2="${x0 + 38}" y2="${Y(y0 + h*n)}" stroke="${ZW}" stroke-width="${pt(0.3)}"/>`;
    const voet = (m.voet || []).filter(Boolean);
    voet.forEach((t, i) => o += T(20, Y(14.5 + (voet.length - 1 - i)*4.5), t, 6.5, {col: GRIJS}));
    if(vb){ const inner = binnen.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      o += `<svg x="${ax}" y="${ay}" width="${aw}" height="${ah}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" overflow="hidden">${inner}</svg>`; }
    return o + '</svg>';
  }
  window.FudKader = {wrap};
})();
