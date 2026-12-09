/* Vision .vnf generator (Vision Network Analysis, tekstformaat V9.12).
 * Formaat afgeleid van echte Vision-bestanden: knooppunten zijn verticale rails
 * (X vast, Y ± Size×10), takken lopen via FirstCorners/SecondCorners,
 * elementen staan met X/Y naast hun rail. Geen typebibliotheek van Phase to Phase
 * in deze code: typen komen van de gebruiker (eigen Types-xlsx) of uit de
 * typische waarden in TYPISCH hieronder.
 */
(function (root) {
  'use strict';

  // ---------- opmaak ----------
  function n(v, d) {
    if (d === undefined) d = 6;
    v = Number(v) || 0;
    if (Number.isInteger(v)) return String(v);
    var s = v.toFixed(d).replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s.replace('.', ',');
  }
  function q(s) { return String(s == null ? '' : s).replace(/'/g, '’').replace(/[\r\n]+/g, ' '); }
  function guid() {
    var u = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
    return '{' + u.toUpperCase() + '}';
  }
  function delphiNu() { return Date.now() / 86400000 + 25569; }
  function qVan(p, cos) { cos = Number(cos); if (!(cos > 0) || cos >= 1) return 0; return p * Math.tan(Math.acos(cos)); }

  var PROF = "{A4D813DF-1EE1-4153-806C-DC228D251A79}";   // standaardprofiel Vision
  var LB = "{0993B8C8-033F-4345-AF80-FDB160F0427D}";     // standaard belastinggedrag
  var LG = "{EC874317-80BD-4714-AC1C-F611E2BDAF50}";     // standaard groei

  // ---------- typische waarden (indicatief, controleren!) ----------
  function kabelType(naam, kort, unom, R, X, C, inom, ik1s) {
    return { naam: naam, kort: kort, unom: unom, R: R, X: X, C: C, tan: 0.0004, R0: R + 0.7, X0: X * 0.6, C0: C,
      inom: inom, ik1s: ik1s, TR: 20, TInom: 90, TIk1s: 250 };
  }
  function trafoType(naam, kort, S, U1, U2, uk, pk, po) {
    return { naam: naam, kort: kort, S: S, U1: U1, U2: U2, uk: uk, pk: pk, po: po, w1: 'D', w2: 'yn', klok: 5,
      tapsize: 0.25, tapmin: 5, tapnom: 3, tapmax: 1, ki: 10, tau: 0.35 };
  }
  var TYPISCH = {
    kabel: [
      kabelType('3x1*240 Al XLPE 6/10 (typisch)', '240 Al', 10, 0.125, 0.11, 0.36, 420, 22.6),
      kabelType('3x1*150 Al XLPE 6/10 (typisch)', '150 Al', 10, 0.206, 0.12, 0.30, 330, 14.2),
      kabelType('3x1*630 Al XLPE 6/10 (typisch)', '630 Al', 10, 0.047, 0.10, 0.55, 700, 59.5),
      kabelType('3x1*95 Al XLPE 6/10 (typisch)', '95 Al', 10, 0.32, 0.13, 0.25, 255, 9.0),
      kabelType('3*95 Cu GPLK 8/10 (typisch)', '95 Cu', 10, 0.193, 0.09, 0.45, 250, 13.6),
      kabelType('4*240 Al VMvKas 0,6/1 (typisch)', '240 Al LS', 0.4, 0.125, 0.075, 0, 330, 22.6),
      kabelType('4*150 Al VMvKas 0,6/1 (typisch)', '150 Al LS', 0.4, 0.206, 0.075, 0, 255, 14.2)
    ],
    trafo: [
      trafoType('10,5/0,42 kV 630 kVA (typisch)', '630 kVA', 0.63, 10.5, 0.42, 4, 6.5, 0.8),
      trafoType('10,5/0,42 kV 1000 kVA (typisch)', '1000 kVA', 1, 10.5, 0.42, 6, 10.5, 1.1),
      trafoType('10,5/0,42 kV 1600 kVA (typisch)', '1600 kVA', 1.6, 10.5, 0.42, 6, 15, 1.6),
      trafoType('10,5/0,42 kV 2000 kVA (typisch)', '2000 kVA', 2, 10.5, 0.42, 6, 18, 1.45),
      trafoType('10,5/0,69 kV 2750 kVA (typisch)', '2750 kVA', 2.75, 10.5, 0.69, 6, 22, 2.2),
      trafoType('110/10,5 kV 30 MVA (typisch)', '30 MVA', 30, 110, 10.5, 12, 120, 20)
    ],
    spoel: [ { naam: 'Smoorspoel 10 kV 1250 A (typisch)', kort: '1250 A', unom: 10, inom: 1250, X: 0.5, ik2s: 25 } ]
  };

  // ---------- layout ----------
  var KOLOM = 900, SLOT = 40, X0 = 10000, Y0 = 10000;

  function layout(m) {
    var rails = m.rails, idx = {};
    rails.forEach(function (r, i) { idx[r.id] = i; });
    var takken = (m.takken || []).filter(function (t) { return t.van in idx && t.naar in idx && t.van !== t.naar; });
    var el = (m.elementen || []).filter(function (e) { return e.rail in idx; });
    // wortel: rail met netvoeding, anders de eerste
    var wortel = el.filter(function (e) { return e.soort === 'net'; }).map(function (e) { return e.rail; })[0] || (rails[0] && rails[0].id);
    var buren = {}; rails.forEach(function (r) { buren[r.id] = []; });
    takken.forEach(function (t, i) { buren[t.van].push({ ander: t.naar, i: i }); buren[t.naar].push({ ander: t.van, i: i }); });
    var diepte = {}, ouder = {}, kinderen = {}, boom = {}, volgorde = [];
    rails.forEach(function (r) { kinderen[r.id] = []; });
    function bfs(start) {
      diepte[start] = 0; var rij = [start];
      while (rij.length) {
        var a = rij.shift(); volgorde.push(a);
        buren[a].forEach(function (b) {
          if (!(b.ander in diepte)) { diepte[b.ander] = diepte[a] + 1; ouder[b.ander] = a; kinderen[a].push(b.ander); boom[b.i] = true; rij.push(b.ander); }
        });
      }
    }
    if (wortel) bfs(wortel);
    rails.forEach(function (r) { if (!(r.id in diepte)) bfs(r.id); });   // losse delen

    // slots per rail: eerst inkomende tak van de ouder, dan elementen, dan uitgaande takken
    var slots = {}; rails.forEach(function (r) { slots[r.id] = []; });
    var ondiep = {};
    takken.forEach(function (t, i) {
      if (diepte[t.van] !== diepte[t.naar]) {
        var o = diepte[t.van] < diepte[t.naar] ? t.van : t.naar, k = o === t.van ? t.naar : t.van;
        ondiep[i] = o; var s = slots[k], p = 0; while (p < s.length && s[p].kant === 'in') p++;
        s.splice(p, 0, { tak: i, kant: 'in' }); slots[o].push({ tak: i, kant: 'uit' });
      }
    });
    el.forEach(function (e, i) { var s = slots[e.rail], p = 0; while (p < s.length && s[p].kant === 'in') p++; s.splice(p, 0, { el: i }); });
    takken.forEach(function (t, i) { if (!(i in ondiep)) { slots[t.van].push({ tak: i, kant: 'ring' }); slots[t.naar].push({ tak: i, kant: 'ring' }); } });
    var hoogte = {}; rails.forEach(function (r) { hoogte[r.id] = Math.max(2, slots[r.id].length) * SLOT + SLOT; });

    // subboomhoogte en Y (bovenkant) per rail
    var sub = {};
    function subH(a) { var h = kinderen[a].reduce(function (s, k) { return s + subH(k); }, 0); sub[a] = Math.max(hoogte[a], h) + SLOT * 2; return sub[a]; }
    var wortels = volgorde.filter(function (a) { return !(a in ouder); });
    wortels.forEach(subH);
    var top = {}, cursor = Y0;
    function plaats(a, y) { top[a] = y; var c = y; kinderen[a].forEach(function (k) { plaats(k, c); c += sub[k]; }); }
    wortels.forEach(function (w) { plaats(w, cursor); cursor += sub[w]; });

    var pos = {};
    rails.forEach(function (r) {
      var h = hoogte[r.id], size = Math.ceil(h / 20);
      var x = X0 + diepte[r.id] * KOLOM, yc = Math.round((top[r.id] + size * 10) / 20) * 20;
      var y1 = yc - size * 10;
      pos[r.id] = { x: x, y: yc, size: size, slotY: slots[r.id].map(function (_, k) { return y1 + SLOT + k * SLOT; }) };
    });
    function slotY(rail, filter) { var s = slots[rail]; for (var k = 0; k < s.length; k++) if (filter(s[k])) return pos[rail].slotY[k]; return pos[rail].y; }

    var uitTeller = {}, ringTeller = 0;
    var takGeo = takken.map(function (t, i) {
      var a = pos[t.van], b = pos[t.naar];
      var ya = slotY(t.van, function (s) { return s.tak === i; }), yb = slotY(t.naar, function (s) { return s.tak === i; });
      var xm;
      if (i in ondiep) { var o = ondiep[i]; uitTeller[o] = (uitTeller[o] || 0) + 1; xm = pos[o].x + 200 + uitTeller[o] * 40; }
      else xm = Math.max(a.x, b.x) + 420 + (ringTeller++ % 8) * 40;
      var f = [[a.x, ya]], s2 = [[b.x, yb]];
      if (ya !== yb || xm !== b.x) { f.push([xm, ya]); s2.push([xm, yb]); }
      return { tak: t, eerste: f, tweede: s2 };
    });
    var elGeo = el.map(function (e, i) {
      var p = pos[e.rail], y = slotY(e.rail, function (s) { return s.el === i; });
      var x = e.soort === 'net' ? p.x - 140 : p.x + 60;
      return { el: e, x: x, y: y };
    });
    return { pos: pos, takken: takGeo, elementen: elGeo, rails: rails };
  }

  // ---------- records ----------
  function hoeken(pts) { return "'{" + pts.map(function (p) { return '(' + p[0] + ' ' + p[1] + ') '; }).join('') + "}'"; }

  function bouw(m) {
    var SHEET = guid(), nu = n(delphiNu(), 10), L = layout(m), ids = {};
    m.rails.forEach(function (r) { ids[r.id] = guid(); });
    var S = { NODE: [], LINK: [], CABLE: [], TRANSFORMER: [], REACTANCECOIL: [], SOURCE: [], 'SYNCHRONOUS GENERATOR': [],
      LOAD: [], TRANSFORMERLOAD: [], BATTERY: [], PV: [], TEXT: [] };
    var CRT = 'CreationTime:' + nu + ' ';
    var PRES_T = "#Presentation Sheet:'" + SHEET + "' Font:'Arial' Strings1X:12 Strings1Y:6 Strings2X:-15 Strings2Y:6 MidStringsY:24 FaultStringsX:-20 FaultStringsY:20 NoteY:5 ";
    function presE(x, y, extra) { return "#Presentation Sheet:'" + SHEET + "' X:" + x + ' Y:' + y + " Font:'Arial' Strings1X:12 Strings1Y:6 " + (extra || 'SymbolStringsX:85 ') + 'NoteX:-5 NoteY:5 IconX:20 IconY:-20 '; }
    function noot(t) { return t ? ['#Note Text:' + q(t) + ' '] : []; }

    m.rails.forEach(function (r) {
      var p = L.pos[r.id];
      S.NODE.push(["#General GUID:'" + ids[r.id] + "' " + CRT + "Name:'" + q(r.naam) + "' Unom:" + n(r.unom) + ' ', '#Installation ',
        "#Presentation Sheet:'" + SHEET + "' X:" + p.x + ' Y:' + p.y + ' Symbol:1 Size:' + p.size + " Width:4 Font:'Arial' UpstringsY:" + (-(p.size * 10 + 10)) +
        ' FaultStringsX:-20 FaultStringsY:20 NoteX:5 NoteY:5 IconY:' + (p.size * 10) + ' ']);
    });

    L.takken.forEach(function (g) {
      var t = g.tak, gen = "#General GUID:'" + guid() + "' " + CRT + "Node1:'" + ids[t.van] + "' Node2:'" + ids[t.naar] + "' Name:'" + q(t.naam || '') + "' SwitchState1:1 SwitchState2:" + (t.open ? 0 : 1) + ' ';
      var pres = PRES_T + 'FirstCorners:' + hoeken(g.eerste) + ' SecondCorners:' + hoeken(g.tweede) + ' ';
      if (t.soort === 'kabel') {
        var k = t.type || TYPISCH.kabel[0];
        S.CABLE.push([gen + "DynModel:'P' DynSection:1 ",
          '#CablePart Length:' + n(t.lengte || 0) + ' ParallelCableCount:' + (t.parallel || 1) + " CableType:'" + q(k.naam) + "' GroundResistivityIndex:3 AmpacityFactor:1 ",
          "#CableType ShortName:'" + q(k.kort || k.naam) + "' Unom:" + n(k.unom) + ' R:' + n(k.R) + ' X:' + n(k.X) + ' C:' + n(k.C) + ' TanDelta:' + n(k.tan || 0) +
          ' R0:' + n(k.R0) + ' X0:' + n(k.X0) + ' C0:' + n(k.C0) + ' Inom0:' + n(k.inom0 || k.inom) + ' G1:0,5 Inom1:' + n(k.inom1 || k.inom) +
          ' G2:0,75 Inom2:' + n(k.inom2 || k.inom) + ' G3:1 Inom3:' + n(k.inom3 || k.inom) + ' Ik1s:' + n(k.ik1s) + ' TR:' + n(k.TR || 20) +
          ' TInom:' + n(k.TInom || 90) + ' TIk1s:' + n(k.TIk1s || 250) + ' Frequency:50 PulseVelocity:150 ', pres]);
      } else if (t.soort === 'trafo') {
        var tt = t.type || TYPISCH.trafo[1];
        var z1 = tt.uk / 100 * tt.U2 * tt.U2 / tt.S, r1 = tt.pk / 1000 * tt.U2 * tt.U2 / (tt.S * tt.S);
        var ik2s = tt.ik2s || (tt.S / (Math.sqrt(3) * tt.U2) / (tt.uk / 100));
        S.TRANSFORMER.push([gen + "TransformerType:'" + q(tt.naam) + "' ClockNumber:0 Earthing1:0 Earthing2:" + (/n/.test(tt.w2 || '') ? 1 : 0) + ' TapPosition:' + n(tt.tapnom == null ? 3 : tt.tapnom) + ' ',
          "#TransformerType ShortName:'" + q(tt.kort || tt.naam) + "' Snom:" + n(tt.S) + ' Unom1:' + n(tt.U1) + ' Unom2:' + n(tt.U2) + ' Uk:' + n(tt.uk) + ' Pk:' + n(tt.pk) + ' Po:' + n(tt.po) +
          ' R0:' + n(tt.R0 != null ? tt.R0 : r1) + ' Z0:' + n(tt.Z0 != null ? tt.Z0 : z1) + ' Ik2s:' + n(ik2s, 3) + " WindingConnection1:'" + (tt.w1 || 'D') + "' WindingConnection2:'" + (tt.w2 || 'yn') +
          "' ClockNumber:" + n(tt.klok == null ? 5 : tt.klok) + ' TapSide:1 TapSize:' + n(tt.tapsize == null ? 0.25 : tt.tapsize) + ' TapMin:' + n(tt.tapmin == null ? 5 : tt.tapmin) +
          ' TapNom:' + n(tt.tapnom == null ? 3 : tt.tapnom) + ' TapMax:' + n(tt.tapmax == null ? 1 : tt.tapmax) + ' Ki:' + n(tt.ki || 10) + ' Tau:' + n(tt.tau || 0.35) + ' ', pres]);
      } else if (t.soort === 'spoel') {
        var c = t.type || TYPISCH.spoel[0];
        S.REACTANCECOIL.push([gen + "ReactanceCoilType:'" + q(c.naam) + "' ",
          "#ReactanceCoilType ShortName:'" + q(c.kort || c.naam) + "' Unom:" + n(c.unom) + ' Inom:' + n(c.inom) + ' X:' + n(c.X) + ' X0:' + n(c.X0 != null ? c.X0 : c.X) + ' X2:' + n(c.X2 != null ? c.X2 : c.X) + ' Ik2s:' + n(c.ik2s || 25) + ' ', pres]);
      } else {
        S.LINK.push([gen + 'RailConnectivity:1 ', pres.replace('MidStringsY:24', 'MidStringsY:4')]);
      }
    });

    L.elementen.forEach(function (g) {
      var e = g.el, nd = "Node:'" + ids[e.rail] + "' GUID:'" + guid() + "' " + CRT + "Name:'" + q(e.naam || '') + "' SwitchState:" + (e.uit ? 0 : 1) + ' ';
      if (e.soort === 'net') {
        S.SOURCE.push(['#General ' + nd + 'Uref:' + n(e.uref || 1) + ' Sk2nom:' + n(e.sk) + ' Sk2min:' + n(e.skmin || e.sk) + ' Sk2max:' + n(e.sk) + ' R/X:' + n(e.rx == null ? 0.1 : e.rx) + " Z0/Z1:3 Profile:'" + PROF + "' "]
          .concat(noot(e.notitie), ["#Presentation Sheet:'" + SHEET + "' X:" + g.x + ' Y:' + g.y + " Font:'Arial' Strings1X:-15 Strings1Y:6 SymbolStringsX:-185 NoteX:-110 NoteY:-60 IconX:-20 IconY:-20 "]));
      } else if (e.soort === 'belasting') {
        S.LOAD.push(['#General ' + nd + 'P:' + n(e.p, 12) + ' Q:' + n(qVan(e.p, e.cos), 12) + " Fp1:1 Fq1:1 Fp2:1 Fq2:1 Fp3:1 Fq3:1 LoadBehaviour:'" + LB + "' LoadGrowth:'" + LG + "' Profile:'" + PROF + "' Earthing:0 HarmonicImpedance:True "]
          .concat(noot(e.notitie), [presE(g.x, g.y)]));
      } else if (e.soort === 'trafobelasting') {
        var tt = e.type || TYPISCH.trafo[1];
        S.TRANSFORMERLOAD.push(['#General ' + nd + 'LoadP:' + n(e.p, 12) + ' LoadQ:' + n(qVan(e.p, e.cos), 12) + " LoadBehaviour:'" + LB + "' LoadGrowth:'" + LG + "' Profile:'" + PROF + "' GenerationGrowth:'" + LG + "' GenerationProfile:'" + PROF + "' PVGrowth:'" + LG + "' PVProfile:'" + PROF + "' PVIk/Inom:1 TransformerType:'" + q(tt.naam) + "' TapPosition:" + n(tt.tapnom == null ? 3 : tt.tapnom) + ' ',
          "#TransformerType ShortName:'" + q(tt.kort || tt.naam) + "' Snom:" + n(tt.S) + ' Unom1:' + n(tt.U1) + ' Unom2:' + n(tt.U2) + ' Uk:' + n(tt.uk) + ' Pk:' + n(tt.pk) + ' Po:' + n(tt.po) + " WindingConnection1:'" + (tt.w1 || 'D') + "' WindingConnection2:'" + (tt.w2 || 'yn') + "' ClockNumber:" + n(tt.klok == null ? 5 : tt.klok) + ' TapSide:1 TapSize:' + n(tt.tapsize == null ? 0.25 : tt.tapsize) + ' TapMin:' + n(tt.tapmin == null ? 5 : tt.tapmin) + ' TapNom:' + n(tt.tapnom == null ? 3 : tt.tapnom) + ' TapMax:' + n(tt.tapmax == null ? 1 : tt.tapmax) + ' ',
          '#Thermal Hotspotfactor:1,3 PaperThermallyUpgraded:True '].concat(noot(e.notitie), [presE(g.x, g.y, 'SymbolStringsX:65 SymbolStringsY:35 ')]));
      } else if (e.soort === 'generator') {
        var Sg = e.snom, x2 = e.xd2 || 0.15, cos = e.cos || 0.8;
        S['SYNCHRONOUS GENERATOR'].push(['#General ' + nd + 'Pref:' + n(e.pref) + " ControlSort:'C' Qref:" + n(qVan(e.pref, cos), 12) + ' CosRef:' + n(cos) + " Uref:1 UQDroop:0,1 QlimitingType:1 Earthing:0 Profile:'" + PROF + "' SynchronousGeneratorType:'" + q(e.typenaam || ('Generator ' + n(Sg) + ' MVA')) + "' ",
          '#SynchronousGeneratorType Unom:' + n(e.unom) + ' Snom:' + n(Sg) + ' CosNom:' + n(e.cosnom || 0.8) + ' Qmin:' + n(-0.3 * Sg, 4) + ' Qmax:' + n(0.6 * Sg, 4) + ' Rg:' + n(0.06 * x2, 4) + ' Xd2sat:' + n(x2) +
          ' Rotor:1 IkP:' + n(Sg / (Math.sqrt(3) * e.unom) * 2, 3) + ' UfMax:1,3 Xdsat:2 Xl:0,1 Xd:2 Xq:1,8 X0:0,05 Xds:' + n(x2 * 1.5, 4) + ' Xdss:' + n(x2) + ' Xqss:' + n(x2 * 1.2, 4) + ' Tds:0,3 Tdss:0,02 Tqss:0,02 Nnom:1500 Tdc:0,07 Ikd:' + n(Sg / (Math.sqrt(3) * e.unom) * 2, 3) + ' ']
          .concat(noot(e.notitie), [presE(g.x, g.y)]));
      } else if (e.soort === 'pv') {
        S.PV.push(['#General ' + nd + "Scaling:1000 Profile:'" + PROF + "' Longitude:52 Latitude:5 Panel1Pnom:" + n(e.pnom) + ' Panel1Orientation:180 Panel1Slope:30 Panel2Orientation:180 Panel2Slope:30 Panel3Orientation:180 Panel3Slope:30 ',
          '#Inverter Snom:' + n(e.snom || e.pnom) + ' Unom:' + n(e.unom || 0.4) + " Ik/Inom:1 Cosk:0,01 EfficiencyType:'0,1 pu: 93 %; 1 pu: 97 %' ",
          '#QControl CosRef:1 NoPNoQ:True Input1:0,95 Output1:0,5 Input2:1 Output2:0 Input3:1 Output3:0 Input4:1,03 Output4:-0,5 Input5:1,05 Output5:-0,5 ',
          '#EfficiencyType Input1:0,05 Output1:0 Input2:0,1 Output2:93 Input3:0,2 Output3:95 Input4:0,3 Output4:96 Input5:1 Output5:97 '].concat(noot(e.notitie), [presE(g.x, g.y, 'SymbolStringsX:165 ')]));
      } else if (e.soort === 'batterij') {
        S.BATTERY.push(['#General ' + nd + 'Pref:' + n(e.pref) + " StateOfCharge:50 Profile:'" + PROF + "' Capacity:" + n(e.cap) + ' ',
          '#Inverter Snom:' + n(e.snom) + ' Unom:' + n(e.unom) + " Ik/Inom:" + n(e.ikinom || 1) + " ChargeEfficiencyType:'0,1..1 pu: 95 %' DischargeEfficiencyType:'0,1..1 pu: 95 %' ",
          '#QControl CosRef:1 NoPNoQ:True Input1:1 Output1:0 Input2:0 Output2:0 Input3:0 Output3:0 Input4:0 Output4:0 Input5:0 Output5:0 ',
          '#ChargeEfficiencyType Input1:0 Output1:10 Input2:0,1 Output2:95 Input3:1 Output3:95 Input4:0 Output4:0 Input5:0 Output5:0 ',
          '#DischargeEfficiencyType Input1:0 Output1:10 Input2:0,1 Output2:95 Input3:1 Output3:95 Input4:0 Output4:0 Input5:0 Output5:0 '].concat(noot(e.notitie), [presE(g.x, g.y, 'SymbolStringsX:145 ')]));
      }
    });

    var regels = String(m.opmerkingen || '').split(/\r?\n/).filter(function (s) { return s.trim(); });
    if (regels.length) {
      var minY = Math.min.apply(null, m.rails.map(function (r) { return L.pos[r.id].y - L.pos[r.id].size * 10; }));
      S.TEXT.push(["#General GUID:'" + guid() + "' " + CRT].concat(regels.map(function (s) { return '#Line Text:' + q(s); }),
        ["#Presentation Sheet:'" + SHEET + "' X:" + (X0 - 600) + ' Y:' + (minY - 60 - regels.length * 20) + " Font:'Arial' "]));
    }

    var out = ['V9.12', 'NETWORK', '', '[PROPERTIES]', "#System Currency:'€' ",
      "#Network GUID:'" + guid() + "' State:'" + guid() + "' SaveDateTime:" + nu + ' ', '#General ', '#Invisible ', '#History ', '#HistoryItems ', '#Users ', '[]', ''];
    if (regels.length) { out.push('[COMMENTS]'); regels.forEach(function (s) { out.push('#Comment Text:' + s.replace(/[\r\n]/g, ' ')); }); out.push('[]', ''); }
    out.push('[SHEET]', "#General GUID:'" + SHEET + "' Name:'" + q(m.naam || 'Blad 1') + "' Color:$00C0C0C0 ", '[]', '');
    Object.keys(S).forEach(function (k) {
      if (!S[k].length) return;
      out.push('[' + k + ']'); S[k].forEach(function (rec) { rec.forEach(function (l) { out.push(l); }); }); out.push('[]', '');
    });
    return { tekst: out.join('\r\n'), layout: L };
  }

  // ---------- controle van invoer ----------
  function controleer(m) {
    var f = [], ids = {};
    (m.rails || []).forEach(function (r) { if (!r.naam) f.push('Rail zonder naam'); if (!(r.unom > 0)) f.push('Rail ' + (r.naam || '?') + ': Unom ontbreekt'); ids[r.id] = r; });
    if (!(m.rails || []).length) f.push('Geen rails ingevoerd');
    (m.takken || []).forEach(function (t, i) {
      var nm = t.naam || ('verbinding ' + (i + 1));
      if (!(t.van in ids) || !(t.naar in ids)) f.push(nm + ': kies van en naar');
      else if (t.van === t.naar) f.push(nm + ': van en naar zijn dezelfde rail');
      else if (t.soort === 'trafo' && t.type) {
        var a = ids[t.van].unom, b = ids[t.naar].unom, u = [t.type.U1, t.type.U2];
        if (Math.abs(a - u[0]) / u[0] > 0.15 || Math.abs(b - u[1]) / u[1] > 0.15) f.push(nm + ': spanning trafo (' + n(u[0]) + '/' + n(u[1]) + ' kV) past niet bij rails (' + n(a) + ' → ' + n(b) + ' kV); zet de HS-zijde als "van"');
      } else if (t.soort !== 'trafo' && ids[t.van].unom !== ids[t.naar].unom) f.push(nm + ': rails hebben verschillende spanning, gebruik een trafo');
      if (t.soort === 'kabel' && !(t.lengte > 0)) f.push(nm + ': lengte ontbreekt');
    });
    (m.elementen || []).forEach(function (e, i) { if (!(e.rail in ids)) f.push((e.naam || ('element ' + (i + 1))) + ': kies een rail'); });
    return f;
  }

  var API = { bouw: bouw, layout: layout, controleer: controleer, TYPISCH: TYPISCH, n: n, qVan: qVan };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.VNF = API;
})(this);
