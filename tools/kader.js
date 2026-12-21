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
  // venster met zoomen/schuiven en knoppen: bladen = [{naam, svg, dxf?}], toont blad i; PDF drukt alle bladen af
  function toon(bladen, i){
    i = i || 0; const b0 = bladen[i];
    let d = document.getElementById('fkVenster');
    if(!d){ d = document.createElement('div'); d.id = 'fkVenster'; d.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(20,26,32,.55);display:flex;align-items:center;justify-content:center;padding:8px';
      d.innerHTML = '<div style="background:#fff;border-radius:10px;width:100%;height:100%;display:flex;flex-direction:column;box-shadow:0 8px 30px rgba(0,0,0,.35)"><div id="fkBar" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 12px;border-bottom:1px solid #e3e6e8;font:13px system-ui,Arial"></div><div id="fkBody" style="flex:1;min-height:0;overflow:hidden"></div></div>';
      document.body.appendChild(d); d.addEventListener('click', e => { if(e.target === d) d.style.display = 'none'; });
      ['keydown', 'keyup', 'wheel', 'pointerdown'].forEach(ev => d.addEventListener(ev, e => e.stopPropagation())); }
    const bar = d.querySelector('#fkBar');
    bar.innerHTML = '<b style="margin-right:auto">' + esc(b0.titel || 'Tekening') + ' <span style="font-weight:400;color:#5d6b73">· scroll = zoomen, slepen = schuiven, dubbelklik = passend</span></b>'
      + (bladen.length > 1 ? bladen.map((b, k) => '<button data-blad="' + k + '"' + (k === i ? ' style="font-weight:700"' : '') + '>Blad ' + (k + 1) + ' · ' + esc(b.kort || '') + '</button>').join('') : '')
      + '<button data-a="in">+</button><button data-a="uit">−</button><button data-a="fit">Passend</button>' + (b0.dxf ? '<button data-a="dxf">Download DXF</button>' : '') + '<button data-a="svg">Download SVG</button><button data-a="pdf">Afdrukken / PDF</button><button data-a="x">Sluiten</button>';
    const body = d.querySelector('#fkBody'); body.innerHTML = b0.svg; d.style.display = 'flex';
    const sv = body.querySelector('svg'); sv.removeAttribute('width'); sv.removeAttribute('height'); sv.style.cssText = 'width:100%;height:100%;display:block;cursor:grab';
    const vb0 = sv.getAttribute('viewBox').split(' ').map(Number); let vb = vb0.slice(); const zet = () => sv.setAttribute('viewBox', vb.join(' '));
    const zoom = (f, cx, cy) => { const r = sv.getBoundingClientRect(), k = Math.max(vb[2]/r.width, vb[3]/r.height), ox = (r.width*k - vb[2])/2, oy = (r.height*k - vb[3])/2;
      const qx = cx === undefined ? vb[0] + vb[2]/2 : vb[0] - ox + (cx - r.left)*k, qy = cy === undefined ? vb[1] + vb[3]/2 : vb[1] - oy + (cy - r.top)*k;
      vb = [qx - (qx - vb[0])*f, qy - (qy - vb[1])*f, vb[2]*f, vb[3]*f]; zet(); };
    sv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : 1/1.15, e.clientX, e.clientY); }, {passive: false});
    let sl = null; sv.addEventListener('pointerdown', e => { sl = {x: e.clientX, y: e.clientY, vb: vb.slice()}; sv.setPointerCapture(e.pointerId); sv.style.cursor = 'grabbing'; });
    sv.addEventListener('pointermove', e => { if(!sl) return; const r = sv.getBoundingClientRect(), k = Math.max(vb[2]/r.width, vb[3]/r.height); vb[0] = sl.vb[0] - (e.clientX - sl.x)*k; vb[1] = sl.vb[1] - (e.clientY - sl.y)*k; zet(); });
    sv.addEventListener('pointerup', () => { sl = null; sv.style.cursor = 'grab'; }); sv.addEventListener('dblclick', () => { vb = vb0.slice(); zet(); });
    const bestand = (inhoud, nm, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhoud], {type})); a.download = nm; document.body.appendChild(a); a.click(); a.remove(); };
    bar.onclick = e => { const t = e.target.closest('button'); if(!t) return; if(t.dataset.blad) return toon(bladen, +t.dataset.blad); const a = t.dataset.a;
      if(a === 'in') zoom(1/1.4); if(a === 'uit') zoom(1.4); if(a === 'fit'){ vb = vb0.slice(); zet(); } if(a === 'x') d.style.display = 'none';
      if(a === 'svg') bestand(b0.svg, b0.naam + '.svg', 'image/svg+xml'); if(a === 'dxf') bestand(b0.dxf(), b0.naam + '.dxf', 'application/dxf');
      if(a === 'pdf'){ const w = window.open('', '_blank'); if(!w) return; w.document.write('<!doctype html><title>' + esc(b0.naam) + '</title><style>@page{size:A3 landscape;margin:0}html,body{margin:0}svg{width:420mm;height:297mm;display:block;page-break-after:always}</style>' + bladen.map(b => b.svg).join('') + '<script>setTimeout(()=>print(),400)<\/script>'); w.document.close(); } };
  }
  window.FudKader = {wrap, toon};
})();
