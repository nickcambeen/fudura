/* Fudura tekenkader (zelfde opbouw als de eenlijnschema's / SLD's):
   buitenkader met vakverdeling 1–8 / A–F, titelblok rechtsonder (FUDURA · Engineering MS/LS, project, titel, status,
   getekend / datum-rev / blad-formaat) en optioneel een opmerkingenblok links onder.
   Gebruik: FudKader.wrap(binnenSvg, {project, titel, status, getekend, datum, rev, blad, formaat, ref, opmerkingen:[...], mmPerEenheid})
   binnenSvg = volledige <svg viewBox="..."> van de tekening; wordt passend in het tekenvlak gezet.
   mmPerEenheid = werkelijke mm per eenheid van de binnentekening (voor de schaalaanduiding). */
(function(){
  const FORMAAT = {A4: [297, 210], A3: [420, 297], A2: [594, 420], A1: [841, 594]};
  const OR = '#c4531c', ZW = '#1d1d1b', GR = '#6b6b6b';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const schaalRond = n => { const r = [10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 2500, 5000]; return r.find(v => v >= n*0.98) || Math.round(n); };
  function wrap(binnen, m){
    m = m || {};
    const fmt = FORMAAT[m.formaat] ? m.formaat : 'A3', [W, H] = FORMAAT[fmt];
    const rand = 10, fx0 = rand, fy0 = rand, fx1 = W - rand, fy1 = H - rand;
    const nk = 8, nr = 6, rijen = 'ABCDEF';
    let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" font-family="DejaVu Sans, Arial, sans-serif">`;
    o += `<rect width="${W}" height="${H}" fill="#fff"/>`;
    o += `<rect x="${fx0}" y="${fy0}" width="${fx1 - fx0}" height="${fy1 - fy0}" fill="none" stroke="${ZW}" stroke-width="0.5"/>`;
    // vakverdeling
    for(let i = 0; i < nk; i++){ const x = fx0 + (i + 0.5)*(fx1 - fx0)/nk;
      o += `<text x="${x}" y="${fy0 - 3}" font-size="3" fill="${GR}" text-anchor="middle">${i + 1}</text><text x="${x}" y="${fy1 + 5}" font-size="3" fill="${GR}" text-anchor="middle">${i + 1}</text>`;
      if(i) { const xb = fx0 + i*(fx1 - fx0)/nk; o += `<line x1="${xb}" y1="${fy0 - 4}" x2="${xb}" y2="${fy0}" stroke="${GR}" stroke-width="0.25"/><line x1="${xb}" y1="${fy1}" x2="${xb}" y2="${fy1 + 4}" stroke="${GR}" stroke-width="0.25"/>`; } }
    for(let j = 0; j < nr; j++){ const y = fy0 + (j + 0.5)*(fy1 - fy0)/nr;
      o += `<text x="${fx0 - 5}" y="${y + 1}" font-size="3" fill="${GR}" text-anchor="middle">${rijen[j]}</text><text x="${fx1 + 5}" y="${y + 1}" font-size="3" fill="${GR}" text-anchor="middle">${rijen[j]}</text>`;
      if(j) { const yb = fy0 + j*(fy1 - fy0)/nr; o += `<line x1="${fx0 - 4}" y1="${yb}" x2="${fx0}" y2="${yb}" stroke="${GR}" stroke-width="0.25"/><line x1="${fx1}" y1="${yb}" x2="${fx1 + 4}" y2="${yb}" stroke="${GR}" stroke-width="0.25"/>`; } }
    // titelblok rechtsonder (verhoudingen als in het eenlijnschema)
    const tw = Math.min(190, (fx1 - fx0)*0.45), th = 52, tx = fx1 - tw - 4, ty = fy1 - th - 4;
    const c1 = tx + tw*0.33, c2 = tx + tw*0.67, r1 = ty + 17, r2 = ty + 33;
    o += `<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="#fff" stroke="${ZW}" stroke-width="0.4"/>`;
    o += `<line x1="${tx}" y1="${r1}" x2="${tx + tw}" y2="${r1}" stroke="${ZW}" stroke-width="0.3"/><line x1="${tx}" y1="${r2}" x2="${tx + tw}" y2="${r2}" stroke="${ZW}" stroke-width="0.3"/>`;
    o += `<line x1="${c1}" y1="${r2}" x2="${c1}" y2="${ty + th}" stroke="${ZW}" stroke-width="0.3"/><line x1="${c2}" y1="${r2}" x2="${c2}" y2="${ty + th}" stroke="${ZW}" stroke-width="0.3"/>`;
    o += `<text x="${tx + 3}" y="${ty + 7}" font-size="5.2" font-weight="700" fill="${OR}" letter-spacing="0.3">FUDURA</text>`;
    o += `<text x="${tx + 42}" y="${ty + 6.5}" font-size="3" fill="${ZW}">Engineering MS/LS</text>`;
    o += `<text x="${tx + 3}" y="${ty + 13.5}" font-size="3.4" font-weight="700" fill="${ZW}">${esc(m.project)}</text>`;
    o += `<text x="${tx + 3}" y="${r1 + 6}" font-size="3" fill="${ZW}">${esc(m.titel)}</text>`;
    o += `<text x="${tx + 3}" y="${r1 + 11.5}" font-size="2.6" fill="${OR}">Status: ${esc(m.status || 'CONCEPT')}</text>`;
    const ax = fx0 + 6, ay = fy0 + 6, aw = fx1 - fx0 - 12, ah = ty - ay - 4;
    const vb = (binnen.match(/viewBox="([^"]+)"/) || [])[1], vbn = vb ? vb.split(/[\s,]+/).map(Number) : null, k = vbn ? Math.min(aw/vbn[2], ah/vbn[3]) : 1;
    const schaal = m.schaal || (m.mmPerEenheid && vbn ? '1:' + schaalRond(m.mmPerEenheid/k) : '');
    const veld = (x, kop, v1, v2) => `<text x="${x + 2.5}" y="${r2 + 4.5}" font-size="2.2" fill="${GR}">${kop}</text><text x="${x + 2.5}" y="${r2 + 10}" font-size="3" fill="${ZW}">${esc(v1)}</text>` + (v2 ? `<text x="${x + 2.5}" y="${r2 + 15.5}" font-size="2.2" fill="${GR}">${esc(v2)}</text>` : '');
    const vandaag = new Date().toLocaleDateString('nl-NL', {day: '2-digit', month: '2-digit', year: 'numeric'}).replace(/\//g, '-');
    o += veld(tx, 'Getekend', m.getekend || 'N. Cambeen', m.ref || '');
    o += veld(c1, 'Datum / rev.', (m.datum || vandaag) + '   rev. ' + (m.rev || 'A'), schaal ? 'schaal ca. ' + schaal + ' op ' + fmt : '');
    o += veld(c2, 'Blad / formaat', (m.blad || '1 / 1') + '   ' + fmt + (W > H ? ' liggend' : ''), '');
    // opmerkingen links onder
    const ops = (m.opmerkingen || []).filter(Boolean), opH = ops.length ? Math.min(th, 8 + ops.length*4.2) : 0;
    if(ops.length){ const ox = fx0 + 6, oy = fy1 - opH - 2;
      o += `<text x="${ox}" y="${oy + 3}" font-size="3" font-weight="700" fill="${ZW}">OPMERKINGEN</text>`;
      ops.forEach((t, i) => o += `<text x="${ox}" y="${oy + 8 + i*4.2}" font-size="2.4" fill="${ZW}">${i + 1}. ${esc(t)}</text>`); }
    // tekenvlak: boven de onderstrook (titelblok / opmerkingen)
    if(vb){ const inner = binnen.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      o += `<svg x="${ax}" y="${ay}" width="${aw}" height="${ah}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" overflow="hidden">${inner}</svg>`; }
    return o + '</svg>';
  }
  window.FudKader = {wrap, FORMAAT};
})();
