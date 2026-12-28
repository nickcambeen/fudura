/* Alfen Diabolo 40H compleet (behuizing, trafo, LS, Xiria 3-velds, doorvoeringen) – overgenomen uit installaties/bol (AUXMOD).
   Gebruik: const m = maakDiabolo40H(groep, camera, wrapElement, {ls: 'rek' | 'aut'}); eenheden in dm, MS-kop naar +x. */
/* Jean Müller-stroken (JMLIB) uit installaties/bol */
var JMLIB = window.JMLIB = (function(){
const ANISO = 8;
// ---------- materials ----------
const std = (c, r, m, extra)=> new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:r, metalness:m||0}, extra||{}));
const M = {
  housing: std(0xd3d7d3,.5),          // licht grijs (RAL 7035)
  housing2:std(0xbfc4c1,.55),
  module:  std(0xdfe2df,.5),
  black:   std(0x090a0b,.5),
  black2:  std(0x131516,.55),
  amber:   std(0xf0a500,.45),
  cu:      std(0xc77f4a,.26,1),
  tin:     std(0xd6d9db,.22,1),
  steel:   std(0xb3b8bc,.28,1),
  zinc:    std(0xc7c8bd,.35,1),
  dark:    std(0x0b0c0d,.7),
  ceramic: std(0xf2efe7,.72),
  red:     std(0xd5281b,.4),
  insul:   std(0x2c3033,.55),
  plate:   std(0x8d9396,.55,.5),
  cables: [std(0x5b3a20,.5), std(0x161718,.45), std(0x8b9195,.5)],
};
const XRAY = [M.housing, M.housing2];

// ---------- geometry helpers (mm; root scaled 0.01) ----------
const gcache = {};
function rgeo(w,h,d,r){
  r = Math.max(0.05, Math.min(r, w/2-0.05, h/2-0.05, d/2-0.05));
  const k = [w,h,d,r].join('|'); if(gcache[k]) return gcache[k];
  const e = Math.min(r, d/2-0.05) * 0.9;
  const sw = w-2*e, sh = h-2*e, sr = Math.max(0.02, r-e);
  const s = new THREE.Shape(), x=-sw/2, y=-sh/2;
  s.moveTo(x+sr,y); s.lineTo(x+sw-sr,y); s.quadraticCurveTo(x+sw,y,x+sw,y+sr);
  s.lineTo(x+sw,y+sh-sr); s.quadraticCurveTo(x+sw,y+sh,x+sw-sr,y+sh);
  s.lineTo(x+sr,y+sh); s.quadraticCurveTo(x,y+sh,x,y+sh-sr);
  s.lineTo(x,y+sr); s.quadraticCurveTo(x,y,x+sr,y);
  const g = new THREE.ExtrudeGeometry(s,{depth:Math.max(0.01,d-2*e), bevelEnabled:true, bevelThickness:e, bevelSize:e, bevelSegments:3, curveSegments:6});
  g.translate(0,0,-(d-2*e)/2); g.computeVertexNormals();
  return gcache[k] = g;
}
function rb(w,h,d,r,mat,x,y,z,p){ const m = new THREE.Mesh(rgeo(w,h,d,r), mat); m.position.set(x||0,y||0,z||0); m.castShadow = m.receiveShadow = true; p.add(m); return m; }
function bx(w,h,d,mat,x,y,z,p){ const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat); m.position.set(x||0,y||0,z||0); m.receiveShadow = true; p.add(m); return m; }
function cy(r,h,mat,x,y,z,p,axis,seg){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg||28), mat);
  if(axis==='z') m.rotation.x = Math.PI/2; else if(axis==='x') m.rotation.z = Math.PI/2;
  m.position.set(x||0,y||0,z||0); m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
function screw(x,y,z,p,r,axis){
  r = r||4; const g = new THREE.Group(); p.add(g); g.position.set(x,y,z);
  if(axis==='y') g.rotation.x = -Math.PI/2;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(r*.92,r,r*.55,20), M.steel);
  h.rotation.x = Math.PI/2; h.position.z = r*.27; h.castShadow = true; g.add(h);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(r*1.5, r*.28, r*.4), M.dark); s1.position.z = r*.5; g.add(s1);
  const s2 = s1.clone(); s2.rotation.z = Math.PI/2; g.add(s2);
  return g;
}
function hexNut(x,y,z,p,s,h){ const n = new THREE.Mesh(new THREE.CylinderGeometry(s/Math.sqrt(3),s/Math.sqrt(3),h,6), M.zinc); n.rotation.x = Math.PI/2; n.rotation.y = Math.PI/6; n.position.set(x,y,z); n.castShadow = true; p.add(n); return n; }
function loop(x,y,z,p){ const t = new THREE.Mesh(new THREE.TorusGeometry(2.6,.55,8,20), M.steel); t.scale.set(1,2,1); t.position.set(x,y,z); p.add(t);
  bx(1,9,1,M.steel,x,y-9,z,p); }
const texCache = {};
function label(w,h,draw,p,x,y,z,ry,keyName){
  let mat = keyName && texCache[keyName];
  if(!mat){
    const k = 10, c = document.createElement('canvas'); c.width = Math.round(w*k); c.height = Math.round(h*k);
    const g = c.getContext('2d'); g.scale(k,k); draw(g,w,h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO;
    mat = new THREE.MeshStandardMaterial({map:t, roughness:.55, transparent:true});
    if(keyName) texCache[keyName] = mat;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), mat);
  m.position.set(x||0,y||0,z||0); if(ry) m.rotation.y = ry; m.receiveShadow = true; p.add(m); return m;
}
const FONT = '"Arial Narrow","Barlow Semi Condensed",Arial,sans-serif';
function txt(g,s,x,y,size,weight,color,align){ g.font = `${weight||600} ${size}px ${FONT}`; g.fillStyle = color||'#111'; g.textAlign = align||'center'; g.textBaseline='middle'; g.fillText(s,x,y); }



// ---------- shared geometry constants (mm) ----------
// x = breedte, y = hoogte, z = diepte (0 = voorkant rail)
const PITCH = 185, railY = [PITCH, 0, -PITCH];
const yTop = 345, yBot = -395, Hh = yTop - yBot, yMid = (yTop+yBot)/2;
const yHinge = -262, yLidTop = 322, LID_H = yLidTop - yHinge;
const ZF = 128;                            // voorkant behuizing / achterkant kap
const relPole = railY.map(y=> y - yHinge); // poolhartlijn t.o.v. scharnier
const relBars = [ (relPole[0]+relPole[1])/2, (relPole[1]+relPole[2])/2 ];

// ---------- NH fuse (front faces +z) ----------
function makeFuse(size, p){
  const nh3 = size === 'NH3';
  const bw = nh3 ? 68 : 56, bd = nh3 ? 52 : 46, bh = 82;
  const f = new THREE.Group(); p.add(f);
  rb(bw, bh, bd, 5, M.ceramic, 0, 0, 0, f);
  [-1,1].forEach(s=>{
    rb(bw+4, 6, bd+4, 1.6, M.tin, 0, s*(bh/2+3), 0, f);                 // kopplaat
    rb(nh3?32:25, 34, nh3?8:6, 1, M.tin, 0, s*(bh/2+6+17), 0, f);       // contactmes
  });
  const fz = bd/2;
  // grijpplaten met schroeven en trekbeugel (zoals op de foto)
  rb(bw*.62, 22, 3, 1.2, M.steel, 0, 28, fz+1.5, f);
  screw(-bw*.2, 24, fz+3, f, 2.6); screw(-bw*.2, 33, fz+3, f, 2.6);
  loop(bw*.12, 30, fz+3.4, f);
  rb(bw*.7, 22, 3, 1.2, M.steel, 0, -30, fz+1.5, f);
  [-1,1].forEach(s=>{ screw(s*bw*.24, -25, fz+3, f, 2.6); screw(s*bw*.24, -35, fz+3, f, 2.6); });
  loop(0, -27, fz+3.4, f);
  // opdruk
  label(bw*.74, 30, (g,w,h)=>{
    g.fillStyle='#f4f2ec'; g.fillRect(0,0,w,h);
    txt(g,'VDE 0636 · IEC 60269',w/2,3.4,2.6,600,'#333');
    txt(g,(nh3?'630A':'400A')+'-gL/gG',w/2,10.5,6.6,700,'#111');
    txt(g,'~500V',w/2,18.5,5.6,700,'#111');
    txt(g,'120kA',w/2,25.5,3.2,600,'#333');
    g.fillStyle='#c22a1d'; g.beginPath(); g.arc(w*.2,17.5,1.6,0,7); g.fill();
    txt(g,size,w*.82,17.5,3.2,700,'#333');
  }, f, 0, 2, fz+.2, 0, 'fl-'+size);
  // zwarte patroonhouder
  [-1,1].forEach(s=> rb(6, 132, bd+6, 1.5, M.black2, s*(bw/2+5), 0, 3, f));
  rb(bw+16, 13, 8, 2, M.black2, 0, 61, fz+2, f);
  rb(16, 8, 9, 1.5, M.dark, 0, 61, fz+2.4, f);
  rb(bw+16, 10, 8, 2, M.black2, 0, -60, fz+2, f);
  return f;
}

// ---------- strip builder ----------
const strips = [];
function buildStrip(o){
  const g = new THREE.Group(); g.position.x = o.ox; o.root.add(g);
  const TW = o.cols * o.colW;
  const colX = [...Array(o.cols)].map((_,i)=> -TW/2 + o.colW*(i+.5));
  const fuseZ = -(o.size==='NH3' ? 30 : 27);   // fuse centre relative to lid back
  const contactZ = ZF + fuseZ;

  // housing body
  rb(TW-6, Hh+12, 40, 3, M.housing2, 0, yMid-6, 20, g);
  [-1,1].forEach(s=>{
    const sx = s*(TW/2-3);
    rb(6, Hh, ZF-40, 2.2, M.housing, sx, yMid, 40+(ZF-40)/2, g);
    const fx = s*(TW/2+.1);
    // round holes near front edge
    for(let k=0;k<8;k++) cy(2.6, .6, M.dark, fx, yTop-50-k*88, ZF-12, g, 'x', 16);
    // ventilation slot groups (two columns of 3)
    railY.forEach(py=>{
      [py+48, py-6].forEach(gy=>{
        [ZF-34, ZF-42, ZF-50, ZF-68, ZF-76].forEach(z=> bx(.6, 26, 2.6, M.dark, fx, gy, z, g));
      });
      bx(.6, 13, 11, M.dark, fx, py-78, ZF-62, g);                // vierkante opening
      const tri = new THREE.Mesh(new THREE.CylinderGeometry(4,4,1,3), M.housing2);
      tri.rotation.set(0,0,Math.PI/2); tri.position.set(fx+s*.4, py+92, ZF-32); g.add(tri);
    });
    for(let k=0;k<3;k++) rb(1.4, 3, ZF-46, .6, M.housing2, fx, yTop-18-k*6, 40+(ZF-40)/2, g);
  });
  // column dividers, pole floors and chamber panels
  for(let i=1;i<o.cols;i++) rb(5, Hh-20, ZF-40, 1.5, M.housing, -TW/2 + o.colW*i, yMid, 40+(ZF-40)/2, g);
  colX.forEach(cx=>{
    railY.forEach((py,k)=>{
      rb(o.colW-12, PITCH-14, 4, 1.5, M.housing, cx, py, 42, g);
      // contact shrouds (yellow) at pole boundaries
      if(k<2) rb(o.colW*.34, 9, 14, 2, M.amber, cx, py - PITCH/2, ZF-16, g);
      // grey angled guides visible through the frame
      [-1,1].forEach(s=>{ const t = rb(4, 70, ZF-60, 1, M.housing2, cx + s*(o.colW/2-18), py - 30, 30+(ZF-60)/2+16, g); t.rotation.z = s*0.32; });
      // spring jaw contacts
      [py+60, py-60].forEach((jy,j)=>{
        rb(o.colW*.42, 24, contactZ-50, 2.5, M.housing2, cx, jy + (j? -6:6), 48+(contactZ-50)/2, g);
        [-1,1].forEach(s=> rb(o.colW*.34, 22, 2.4, .8, M.tin, cx, jy, contactZ + s*(o.size==='NH3'?5.5:4.5), g));
        rb(o.colW*.38, 4, 18, 1.4, M.steel, cx, jy + (j? 10:-10), contactZ, g);
      });
    });
    // rail clamps behind
    railY.forEach(py=>{ [-1,1].forEach(s=> rb(o.colW*.6, 9, 22, 2, M.steel, cx, py + s*25, -9, g)); cy(5, 30, M.zinc, cx-o.colW*.18, py, 10, g, 'z'); cy(5, 30, M.zinc, cx+o.colW*.18, py, 10, g, 'z'); });
  });
  // head
  const headH = yTop - yLidTop;
  rb(TW, headH, ZF+4, 3, M.housing, 0, yLidTop + headH/2, (ZF+4)/2, g);
  rb(TW-16, 4, ZF-20, 1, M.housing2, 0, yTop+1, (ZF+4)/2, g);

  // ---------- lid (one pivot for all poles and columns) ----------
  const pivot = new THREE.Group(); pivot.position.set(0, yHinge, ZF); g.add(pivot);
  const LDp = 22;
  colX.forEach(cx=>{
    const rw = 13;
    [-1,1].forEach(s=>{
      const r = rb(rw, LID_H-60, LDp, 2.5, M.black, cx + s*(o.colW/2-rw/2-2), (LID_H-60)/2, LDp/2, pivot);
      rb(4, LID_H-80, 4, 1.2, M.black2, cx + s*(o.colW/2-rw-1), (LID_H-70)/2, LDp+1, pivot);   // binnenrand
    });
    rb(o.colW-6, 16, LDp, 2.5, M.black, cx, 8, LDp/2, pivot);                                     // onderbalk
    relBars.forEach(by=>{
      rb(o.colW-6, 16, LDp-2, 2.5, M.black, cx, by, LDp/2, pivot);                                // tussenbalk
      [-1,1].forEach(s=>{                                                                          // schoren (V)
        const st = rb(9, 58, LDp-6, 2, M.black, cx + s*(o.colW*.2), by - 30, LDp/2-2, pivot);
        st.rotation.z = -s*0.55;
      });
    });
    relPole.forEach(ry=>{
      const f = makeFuse(o.size, pivot); f.position.set(cx, ry, fuseZ);
      // fuse carrier arms to lid frame
      [-1,1].forEach(s=> rb(8, 26, -fuseZ, 2, M.black2, cx + s*(o.colW/2-14), ry + 50, fuseZ/2, pivot));
    });
  });
  // handle across all columns
  const hY = LID_H - 33;
  rb(TW-6, 66, LDp+10, 4, M.black, 0, hY, (LDp+10)/2, pivot);
  rb(TW-14, 14, 10, 3, M.black, 0, hY+18, LDp+12, pivot);
  colX.forEach(cx=>{ for(let k=-2;k<=2;k++) rb(3.4, 26, 3, 1, M.dark, cx + k*(o.colW*.13), hY-12, LDp+10.4, pivot); });
  rb(Math.min(84, TW*.5), 17, 2, 1.2, M.amber, o.cols>1 ? 0 : -6, hY+18, LDp+17.6, pivot);
  label(Math.min(80, TW*.48), 13, (g2,w,h)=>{ g2.fillStyle='#f0a500'; g2.fillRect(0,0,w,h); txt(g2,'JEAN MÜLLER',w/2,h/2+.4,7.4,700,'#151515'); }, pivot, o.cols>1 ? 0 : -6, hY+18, LDp+18.7, 0, 'jm-'+o.cols);
  if(o.cols>1){ screw(-TW/2+12, hY+18, LDp+17, pivot, 3); screw(TW/2-12, hY+18, LDp+17, pivot, 3); }
  [-1,1].forEach(s=> cy(5.5, 16, M.black2, s*(TW/2-24), 0, 4, pivot, 'x'));
  cy(1.8, TW-14, M.steel, 0, 0, 4, pivot, 'x');
  pivot.traverse(m=>{ if(m.isMesh) m.userData.strip = o.id; });

  // ---------- cable connection + terminal cover modules ----------
  const cover = new THREE.Group(); g.add(cover);
  const cables = new THREE.Group(); g.add(cables);
  rb(TW-12, 6, ZF-40, 1.5, M.housing, 0, yHinge-3, 40+(ZF-40)/2, g);
  const phX = o.cols>1 ? [-TW*.33, 0, TW*.33] : [-29, 0, 29];
  const per = o.cols>1 ? [-15, 15] : [0];
  const yBolt = -320;
  phX.forEach((px,i)=>{
    rb(o.cols>1?60:24, 92, 6, 1.2, M.tin, px, yBolt+30, 54, g);                          // aansluitstrip
    if(i<2 && o.cols===1) rb(2.4, 110, 70, 1, M.housing2, px+14.5, -330, 76, g);
    per.forEach(dx=>{
      const x = px+dx;
      cy(6, 40, M.zinc, x, yBolt, 72, g, 'z');
      rb(25, 40, 5, 2, M.tin, x, yBolt-8, 59.5, g);
      cy(9.5, 30, M.tin, x, yBolt-40, 61, g);
      cy(9.9, 2, M.steel, x, yBolt-36, 61, g); cy(9.9, 2, M.steel, x, yBolt-46, 61, g);
      cy(12, 3, M.zinc, x, yBolt, 63.5, g, 'z'); cy(10.5, 3, M.zinc, x, yBolt, 66.5, g, 'z');
      hexNut(x, yBolt, 73, g, 19, 10);
      cy(12.6, 22, M.cables[i], x, yBolt-64, 61, cables);
      cy(11.4, 360, M.cables[i], x, yBolt-62-180, 61, cables);
    });
  });
  colX.forEach((cx,ci)=>{
    const mw = o.colW-6;
    // bovenste kapdeel met typeplaatje
    rb(mw, 64, ZF-26, 3, M.module, cx, yHinge-34, 30+(ZF-26)/2, cover);
    rb(mw-8, 30, 8, 2, M.housing, cx, yHinge-40, ZF+6, cover);                            // schuifdeel
    for(let k=0;k<4;k++) rb(mw-14, 1.4, 1.2, .5, M.housing2, cx, yHinge-30-k*6, ZF+10.4, cover);
    label(mw-10, 22, (g2,w,h)=>{
      g2.fillStyle='#eceeeb'; g2.fillRect(0,0,w,h);
      txt(g2,'JEAN MÜLLER',3,3.5,3.4,700,'#1c1f21','left'); txt(g2,'CE',w-3,3.5,3,700,'#1c1f21','right');
      txt(g2,'IEC/EN 60947-3  AC-22B 690V',3,8.5,2.4,500,'#333','left');
      txt(g2,o.title,3,13,2.8,700,'#1c1f21','left');
      txt(g2,o.rating,3,17.5,2.6,600,'#333','left');
      txt(g2,o.size+'-'+(o.size==='NH3'?'630':'400')+'A',w-3,17.5,2.6,700,'#1c1f21','right');
    }, cover, cx, yHinge-10, ZF+4.05, 0, 'tp-'+o.id);
    // onderste kapdeel met wit etiketvlak
    rb(mw, 64, ZF-26, 3, M.module, cx, yBot+33, 30+(ZF-26)/2, cover);
    rb(mw-14, 40, 1, .5, std(0xfafafa,.6), cx, yBot+33, ZF+4.6, cover);
    [-1,1].forEach(s=> rb(5, 18, 4, 1, M.housing2, cx + s*(mw/2-6), yBot+52, ZF+5, cover));
  });
  rb(TW, 6, ZF+2, 2, M.housing, 0, yBot+3, (ZF+2)/2, g);

  const st = {id:o.id, group:g, pivot, cover, cables, TW, phX, per, yBolt, angle:0, target:0};
  strips.push(st); return st;
}


return {buildStrip, strips, M, PITCH, yTop, yBot, ZF, rgeo, rb, cy, hexNut, label, txt};
})();

window.maakDiabolo40H = function(scene, camera, wrap, OPT){
OPT = OPT || {};
['DAK', 'TRAFODEUR', 'MSVLOER', 'LS_LAST', 'TRAFO', 'VLUCHT', 'MAAT', 'LSAUXSTUB', 'JMBOL'].forEach(k => { try { delete window[k]; } catch(e){ window[k] = undefined; } });
// texturen
const rc = document.createElement('canvas');
rc.width = 256; rc.height = 256;
const rg = rc.getContext('2d');
rg.fillStyle = '#6f6f6f'; rg.fillRect(0, 0, 256, 256);
for(let i = 0; i < 2600; i++){
  const v = 90 + Math.floor(Math.random()*110);
  rg.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
  rg.fillRect(Math.random()*256, Math.random()*256, 1 + Math.random()*3, 1 + Math.random()*2);
}
const roughTex = new THREE.CanvasTexture(rc);
roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;

// maaiveld: grindachtige grondtextuur
const gr = document.createElement('canvas');
gr.width = 256; gr.height = 256;
const grc = gr.getContext('2d');
grc.fillStyle = '#95907e'; grc.fillRect(0, 0, 256, 256);
for(let i = 0; i < 5200; i++){
  const t = Math.random();
  grc.fillStyle = t < 0.4 ? '#a8a390' : (t < 0.7 ? '#807b6b' : '#b3ae9c');
  const s = 1 + Math.random()*2.5;
  grc.fillRect(Math.random()*256, Math.random()*256, s, s);
}
const groundTex = new THREE.CanvasTexture(gr);
groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
groundTex.repeat.set(34, 34);

const gyc2 = document.createElement('canvas');
gyc2.width = 64; gyc2.height = 64;
const gyc = gyc2.getContext('2d');
gyc.fillStyle = '#e8cf1e'; gyc.fillRect(0, 0, 64, 64);
gyc.fillStyle = '#2f9e3f';
gyc.save(); gyc.translate(32, 32); gyc.rotate(-0.6);
for(let i = -3; i <= 3; i++) gyc.fillRect(-64, i*22 - 6, 128, 12);
gyc.restore();
const gyTex = new THREE.CanvasTexture(gyc2);
gyTex.wrapS = gyTex.wrapT = THREE.RepeatWrapping;
gyTex.repeat.set(4, 1);

const lv = document.createElement('canvas');
lv.width = 64; lv.height = 64;
const lvc = lv.getContext('2d');
lvc.fillStyle = '#b3b2aa'; lvc.fillRect(0, 0, 64, 64);
lvc.fillStyle = '#77766f';
for(let y = 2; y < 64; y += 8) lvc.fillRect(0, y, 64, 3);
const lvTex = new THREE.CanvasTexture(lv);
lvTex.wrapS = lvTex.wrapT = THREE.RepeatWrapping;
lvTex.repeat.set(2, 6);

// materialen
const matSteel = new THREE.MeshStandardMaterial({color:0xc9cfd5, roughness:0.35, metalness:0.9, roughnessMap:roughTex, envMapIntensity:0.9});
const matSheath = new THREE.MeshStandardMaterial({color:0x141416, roughness:0.42, metalness:0.05, envMapIntensity:0.5});
const matCopper = new THREE.MeshStandardMaterial({color:0xb87333, roughness:0.28, metalness:1.0, envMapIntensity:1.1});
const matTinned = new THREE.MeshStandardMaterial({color:0xc8cdd2, roughness:0.3, metalness:0.95, envMapIntensity:1.0});
const matBlock = new THREE.MeshStandardMaterial({color:0x232327, roughness:0.8, metalness:0.05, envMapIntensity:0.4});
const matBlockDark = new THREE.MeshStandardMaterial({color:0x0e0e10, roughness:0.9, metalness:0.0});
const matBolt = new THREE.MeshStandardMaterial({color:0xb2bac2, roughness:0.3, metalness:0.95, envMapIntensity:1.0});
const matGnYe = new THREE.MeshStandardMaterial({map:gyTex, roughness:0.5, metalness:0.05, envMapIntensity:0.4});
const matGround = new THREE.MeshStandardMaterial({color:0x2c5230, transparent:true, opacity:0.42, roughness:1.0, metalness:0.0, envMapIntensity:0.05, depthWrite:false});
const matConcrete = new THREE.MeshStandardMaterial({color:0xc6c5bd, roughness:0.85, metalness:0.0, roughnessMap:roughTex, envMapIntensity:0.25});
const matConcreteDark = new THREE.MeshStandardMaterial({color:0xaaa9a2, roughness:0.9, metalness:0.0, envMapIntensity:0.2});
const matRAL7032 = new THREE.MeshStandardMaterial({color:0xb8b09c, roughness:0.82, metalness:0.04, envMapIntensity:0.25});
const matRedPlate = new THREE.MeshStandardMaterial({color:0xb5533f, roughness:0.72, metalness:0.06, envMapIntensity:0.3});
const matEpoxy   = new THREE.MeshStandardMaterial({color:0xd6d8d6, roughness:0.35, metalness:0.02, envMapIntensity:0.5});  // lichtgrijze epoxy vloer
const matMuurwit = new THREE.MeshStandardMaterial({color:0xf4f4f0, roughness:0.9, metalness:0.0, envMapIntensity:0.2});    // watervaste muurverf wit
const matZichtbeton = new THREE.MeshStandardMaterial({color:0xa9a9a3, roughness:0.95, metalness:0.0, envMapIntensity:0.15});
let roofGroup;
// register van alle deuren, zodat ze gezamenlijk open of dicht kunnen (toets D)
const doors = [];
let doorsOpen = false;
function registerDoor(m, openY, dichtY){
  doors.push({m: m, open: openY, dicht: dichtY});
  m.rotation.y = doorsOpen ? openY : dichtY;
  return m;
}
const matSokkel = new THREE.MeshStandardMaterial({color:0xe9e8e2, roughness:0.86, metalness:0.0, envMapIntensity:0.28});
const matDoor = new THREE.MeshStandardMaterial({color:0xd3d2ca, roughness:0.7, metalness:0.05, envMapIntensity:0.3});
const matLouvre = new THREE.MeshStandardMaterial({map:lvTex, roughness:0.7, metalness:0.2, envMapIntensity:0.3});
const matWhite = new THREE.MeshStandardMaterial({color:0xe9ebed, roughness:0.45, metalness:0.25, envMapIntensity:0.7});
const matWhiteDoor = new THREE.MeshStandardMaterial({color:0xf2f4f5, roughness:0.4, metalness:0.2, envMapIntensity:0.7});
const matGrey = new THREE.MeshStandardMaterial({color:0x878d94, roughness:0.5, metalness:0.6, envMapIntensity:0.6});
const matDark = new THREE.MeshStandardMaterial({color:0x2c2c30, roughness:0.6, metalness:0.3});
const matInterior = new THREE.MeshStandardMaterial({color:0x4a4c4f, roughness:0.9, metalness:0.0, envMapIntensity:0.15});
const matPlate = new THREE.MeshStandardMaterial({color:0xd8d8d2, roughness:0.6, metalness:0.2, envMapIntensity:0.3});
const matBreaker = new THREE.MeshStandardMaterial({color:0x26262a, roughness:0.55, metalness:0.1, envMapIntensity:0.3});
const matRed = new THREE.MeshStandardMaterial({color:0xcc2222, roughness:0.5, metalness:0.1});
const matYellow = new THREE.MeshStandardMaterial({color:0xf2c81e, roughness:0.6, metalness:0.0});
const matGreen = new THREE.MeshStandardMaterial({color:0x2f9e3f, roughness:0.5, metalness:0.1});
const matPurple = new THREE.MeshStandardMaterial({color:0x6b6e93, roughness:0.6, metalness:0.1});
const matBrown = new THREE.MeshStandardMaterial({color:0x8a4632, roughness:0.55, metalness:0.15});
const matOrange = new THREE.MeshStandardMaterial({color:0xe8901a, roughness:0.5, metalness:0.1});
const matDCp = new THREE.MeshStandardMaterial({color:0x8f2b2b, roughness:0.45, metalness:0.05, envMapIntensity:0.4});
const matDCn = new THREE.MeshStandardMaterial({color:0x1e1f22, roughness:0.5, metalness:0.05, envMapIntensity:0.35});

// ============ DETAILERING: realistische kleuren en texturen (naar de foto's in de specs) ============
// stations: Alfen betonnen compactstation (uitgewassen grind, stalen deuren RAL 6005 met ventilatieroosters)
// PCS: WSTECH APS-ES kast RAL 7035 met koelunit en ventilator; containers: CNTE Star-T 20 ft (iwell), RAL 9003
function canvasTex(w, h, teken, rep){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  teken(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  if(rep){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function rooster(g, x, y, w, h, n, kleurBg, kleurLamel, licht){   // ventilatierooster met lamellen
  g.fillStyle = kleurBg; g.fillRect(x, y, w, h);
  const st = h/n;
  for(let i = 0; i < n; i++){
    g.fillStyle = kleurLamel; g.fillRect(x + 2, y + i*st + st*0.25, w - 4, st*0.45);
    g.fillStyle = licht; g.fillRect(x + 2, y + i*st + st*0.25, w - 4, Math.max(1, st*0.1));
  }
}
function gevaarDriehoek(g, cx, cy, s){                              // geel waarschuwingsbord met bliksem
  g.fillStyle = '#f4c20d'; g.strokeStyle = '#111'; g.lineWidth = s*0.08; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(cx, cy - s*0.55); g.lineTo(cx + s*0.6, cy + s*0.45); g.lineTo(cx - s*0.6, cy + s*0.45); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#111'; g.beginPath();
  g.moveTo(cx + s*0.06, cy - s*0.32); g.lineTo(cx - s*0.16, cy + s*0.06); g.lineTo(cx, cy + s*0.06);
  g.lineTo(cx - s*0.08, cy + s*0.34); g.lineTo(cx + s*0.17, cy - s*0.05); g.lineTo(cx + s*0.01, cy - s*0.05); g.closePath(); g.fill();
}
function spikkels(g, w, h, n, kleuren, smin, smax){
  for(let i = 0; i < n; i++){
    g.fillStyle = kleuren[Math.floor(Math.random()*kleuren.length)];
    const s = smin + Math.random()*(smax - smin);
    g.beginPath(); g.arc(Math.random()*w, Math.random()*h, s, 0, Math.PI*2); g.fill();
  }
}
// --- compactstation ---
function schoonbeton(g, w, h, basis, vlek){
  g.fillStyle = basis; g.fillRect(0, 0, w, h);
  for(let i = 0; i < 40; i++){                                   // zachte wolkjes (bekisting/kleurverschil)
    const x = Math.random()*w, y = Math.random()*h, r = 30 + Math.random()*90;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, vlek); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2*r, 2*r);
  }
  spikkels(g, w, h, 1400, ['rgba(90,90,88,0.35)', 'rgba(255,255,255,0.25)'], 0.4, 1.1);   // luchtbelletjes
}
const texStWand = canvasTex(512, 512, (g, w, h) => schoonbeton(g, w, h, '#bdbdb8', 'rgba(150,150,145,0.035)'), [1, 1]);
const matStWand = new THREE.MeshStandardMaterial({map: texStWand, roughness: 0.8, metalness: 0.0, envMapIntensity: 0.2});
const texStSokkel = canvasTex(256, 256, (g, w, h) => {
  schoonbeton(g, w, h, '#a9a9a4', 'rgba(120,120,115,0.04)');
}, [3, 1]);
const matStSokkel = new THREE.MeshStandardMaterial({map: texStSokkel, roughness: 0.95, metalness: 0.0, envMapIntensity: 0.15});
const matStDak = new THREE.MeshStandardMaterial({map: texStWand, color: 0xe6e6e2, roughness: 0.9, metalness: 0.02, envMapIntensity: 0.2});
function tekenStDeur(g, w, h, bord){
  g.fillStyle = '#b9b5a9'; g.fillRect(0, 0, w, h);                             // RAL 7044 zijdegrijs
  g.strokeStyle = '#a29e93'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
  g.strokeStyle = '#cdc9be'; g.lineWidth = 2; g.strokeRect(9, 9, w - 18, h - 18);
  if(bord) gevaarDriehoek(g, w*0.7, h*0.2, 40);
}
const texStDeur = canvasTex(256, 340, (g, w, h) => tekenStDeur(g, w, h, false), null);
const texStDeurBord = canvasTex(256, 340, (g, w, h) => tekenStDeur(g, w, h, true), null);
const texStRooster = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#a7a397'; g.fillRect(0, 0, w, h);
  rooster(g, 10, 10, w - 20, h - 20, 16, '#3b3a36', '#b9b5a9', '#d8d4c8');      // RAL 7044 lamellenrooster
}, null);
const matStRooster = new THREE.MeshStandardMaterial({map: texStRooster, roughness: 0.55, metalness: 0.3});
const matStDeur = new THREE.MeshStandardMaterial({map: texStDeur, roughness: 0.5, metalness: 0.3, envMapIntensity: 0.45});
const matStDeurBord = new THREE.MeshStandardMaterial({map: texStDeurBord, roughness: 0.5, metalness: 0.3, envMapIntensity: 0.45});
const matStDeurVlak = new THREE.MeshStandardMaterial({color: 0xb9b5a9, roughness: 0.5, metalness: 0.3, envMapIntensity: 0.45});
// --- PCS WSTECH APS ---
const matPcsBody = new THREE.MeshStandardMaterial({color: 0xcfd0cb, roughness: 0.5, metalness: 0.2, envMapIntensity: 0.55});
const matPcsFrame = new THREE.MeshStandardMaterial({color: 0x3a3e42, roughness: 0.6, metalness: 0.5, envMapIntensity: 0.4});
const texPcsDeur = canvasTex(256, 768, (g, w, h) => {
  g.fillStyle = '#d3d4cf'; g.fillRect(0, 0, w, h);                              // RAL 7035 lichtgrijs
  g.strokeStyle = '#b7b8b3'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
  rooster(g, 30, h - 150, w - 60, 110, 14, '#5d6064', '#a9aba7', '#e2e3df');
  rooster(g, 30, 40, w - 60, 70, 9, '#5d6064', '#a9aba7', '#e2e3df');
  gevaarDriehoek(g, w/2, h*0.3, 52);
  g.fillStyle = '#ffffff'; g.fillRect(w/2 - 50, h*0.36, 100, 40);
  g.fillStyle = '#c0281f'; g.fillRect(w/2 - 50, h*0.36, 100, 12);
}, null);
const matPcsDeur = new THREE.MeshStandardMaterial({map: texPcsDeur, roughness: 0.48, metalness: 0.2, envMapIntensity: 0.55});
const matPcsKoeler = new THREE.MeshStandardMaterial({color: 0xbfc1bd, roughness: 0.5, metalness: 0.3, envMapIntensity: 0.5});
const texWstech = canvasTex(512, 128, (g, w, h) => {
  g.fillStyle = '#eef0f0'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0b6fc0'; g.font = 'bold 86px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('WSTECH', w/2, h/2 + 4);
}, null);
const matWstech = new THREE.MeshStandardMaterial({map: texWstech, roughness: 0.5, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2});
// --- batterijcontainer CNTE Star-T / iwell ---
const matCntBody = new THREE.MeshStandardMaterial({color: 0xe8eae6, roughness: 0.5, metalness: 0.25, envMapIntensity: 0.6});
const matCntFrame = new THREE.MeshStandardMaterial({color: 0xc9ccc8, roughness: 0.5, metalness: 0.35, envMapIntensity: 0.5});
const matCntHoek = new THREE.MeshStandardMaterial({color: 0x55595d, roughness: 0.6, metalness: 0.5});
function tekenCntDeur(g, w, h, bg, lijn, licht){
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = lijn; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeStyle = licht; g.lineWidth = 2; g.strokeRect(19, 19, w - 38, h - 38);
  for(const y of [h*0.34, h*0.67]){ g.fillStyle = lijn; g.fillRect(20, y, w - 40, 5); g.fillStyle = licht; g.fillRect(20, y + 5, w - 40, 2); }
  // waarschuwingsstickers
  g.fillStyle = '#f4c20d'; g.strokeStyle = '#111'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(w/2, 60); g.lineTo(w/2 + 44, 136); g.lineTo(w/2 - 44, 136); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#111'; g.fillRect(w/2 - 4, 82, 8, 30); g.fillRect(w/2 - 4, 118, 8, 8);
  g.fillStyle = '#ffffff'; g.fillRect(w/2 - 54, 150, 108, 46); g.strokeStyle = '#333'; g.lineWidth = 2; g.strokeRect(w/2 - 54, 150, 108, 46);
  g.fillStyle = '#c0281f'; g.fillRect(w/2 - 54, 150, 108, 13);
  g.fillStyle = '#555'; for(let r = 0; r < 3; r++) g.fillRect(w/2 - 46, 170 + r*8, 92 - r*18, 3);
  // vergrendelstang rechts
  g.fillStyle = '#9ea3a6'; g.fillRect(w - 46, 30, 9, h - 60);
  g.fillStyle = '#6d7275'; for(const y of [40, h/2 - 20, h - 70]) g.fillRect(w - 52, y, 21, 22);
  g.fillStyle = '#2b2f33'; g.fillRect(w - 60, h*0.5, 14, 46);
}
const texCntDeur = canvasTex(256, 580, (g, w, h) => tekenCntDeur(g, w, h, '#eceeea', '#c5c8c4', '#ffffff'), null);   // RAL 9003
const texCntDeurFudura = canvasTex(256, 580, (g, w, h) => tekenCntDeur(g, w, h, '#05286b', '#031d4f', '#1a3f85'), null);  // Fudura-blauw
const matCntDeur = new THREE.MeshStandardMaterial({map: texCntDeur, roughness: 0.48, metalness: 0.2, envMapIntensity: 0.55});
const texIwell = canvasTex(512, 200, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#7d5aa0'; g.font = 'bold 150px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('iwell', w/2, h/2 + 6);
}, null);
const matIwell = new THREE.MeshStandardMaterial({map: texIwell, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2});
const texKoelRooster = canvasTex(256, 256, (g, w, h) => {
  rooster(g, 0, 0, w, h, 22, '#6a6e72', '#c4c7c4', '#eceeea');
}, null);
const matKoelRooster = new THREE.MeshStandardMaterial({map: texKoelRooster, roughness: 0.55, metalness: 0.35});
function ventilatorRooster(x, y, z, r, rotY, rotZ){                  // zwarte ventilator met spaakrooster
  const grp = new THREE.Group();
  const mDisk = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshStandardMaterial({color: 0x17191b, roughness: 0.7}));
  grp.add(mDisk);
  for(let k = 1; k <= 4; k++){
    const t = new THREE.Mesh(new THREE.TorusGeometry(r*k/4.2, r*0.025, 6, 40), matDark); t.position.z = 0.08; grp.add(t);
  }
  for(let k = 0; k < 4; k++){
    const sp = new THREE.Mesh(new THREE.BoxGeometry(r*2, r*0.05, r*0.05), matDark); sp.rotation.z = k*Math.PI/4; sp.position.z = 0.1; grp.add(sp);
  }
  grp.position.set(x, y, z); grp.rotation.set(0, rotY || 0, rotZ || 0);
  (meshTarget || scene).add(grp);
  return grp;
}
function plaatje(tekst, w, h, x, y, z, rotY, bg, fg){                 // stationsnummer / naamplaat
  const t = canvasTex(512, Math.round(512*h/w), (g, cw, ch) => {
    g.fillStyle = bg || '#ffffff'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = '#222'; g.lineWidth = 8; g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = fg || '#111'; g.font = 'bold ' + Math.round(ch*0.5) + 'px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(tekst, cw/2, ch/2 + 3);
  }, null);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2}));
  m.position.set(x, y, z); m.rotation.y = rotY || 0;
  (meshTarget || scene).add(m);
  return m;
}
// beton NGX-station: zelfde uitgewassen grind, maar in RAL 7032
matRAL7032.map = canvasTex(512, 512, (g, w, h) => {
  schoonbeton(g, w, h, '#bdb6a2', 'rgba(140,132,112,0.04)');
}, [2, 2]);
matRAL7032.color.setHex(0xffffff); matRAL7032.needsUpdate = true;
// betreedbaar station: houten gevelbekleding, lichtgrijze deur en rooster (naar foto's)
const texHout = canvasTex(512, 512, (g, w, h) => {
  const tinten = ['#5a4535', '#614a39', '#55412f', '#5e4838', '#6a5240', '#4f3d30', '#664e3c', '#735a45', '#58443a', '#6d5442', '#7d6248'];
  const n = 16, sw = w/n;
  for(let i = 0; i < n; i++){
    const t = tinten[Math.floor(Math.random()*tinten.length)];
    g.fillStyle = t; g.fillRect(i*sw, 0, sw, h);
    for(let k = 0; k < 14; k++){                                // nerf
      g.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '255,235,210,' : '20,12,6,') + (0.05 + Math.random()*0.08) + ')';
      g.lineWidth = 0.6 + Math.random()*1.4; g.beginPath();
      const x0 = i*sw + 2 + Math.random()*(sw - 4); g.moveTo(x0, 0);
      g.bezierCurveTo(x0 + (Math.random() - 0.5)*4, h*0.3, x0 + (Math.random() - 0.5)*4, h*0.7, x0 + (Math.random() - 0.5)*3, h); g.stroke();
    }
    const gr = g.createLinearGradient(0, 0, 0, h);              // verloop door verwering
    gr.addColorStop(0, 'rgba(0,0,0,' + Math.random()*0.15 + ')'); gr.addColorStop(1, 'rgba(255,255,255,' + Math.random()*0.08 + ')');
    g.fillStyle = gr; g.fillRect(i*sw, 0, sw, h);
    g.fillStyle = '#17110c'; g.fillRect(i*sw, 0, 3, h);         // open voeg
  }
}, [1, 1]);
const matHoutBekleding = new THREE.MeshStandardMaterial({map: texHout, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.25});
const texNgxDeur = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#c6d0d6'; g.fillRect(0, 0, w, h);               // lichtgrijs (blauwige zweem, naar foto)
  g.strokeStyle = '#aab4ba'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
  g.fillStyle = '#f4c20d'; g.fillRect(w*0.6, h*0.45, 42, 60); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(w*0.6, h*0.45, 42, 60);
  gevaarDriehoek(g, w*0.6 + 21, h*0.45 + 22, 26);
  g.fillStyle = '#222'; g.fillRect(w*0.6 + 6, h*0.45 + 42, 30, 3); g.fillRect(w*0.6 + 6, h*0.45 + 50, 30, 3);
  g.fillStyle = '#e8ecee'; g.fillRect(16, h*0.5, 14, 46); g.fillStyle = '#8d969b'; g.fillRect(19, h*0.5 + 8, 8, 28);   // deurkruk
}, null);
const matNgxDeur = new THREE.MeshStandardMaterial({map: texNgxDeur, roughness: 0.45, metalness: 0.3, envMapIntensity: 0.5});
const matNgxKozijn = new THREE.MeshStandardMaterial({color: 0xc3ccd1, roughness: 0.45, metalness: 0.4, envMapIntensity: 0.5});
const matNgxRooster = new THREE.MeshStandardMaterial({map: canvasTex(256, 320, (g, w, h) => rooster(g, 0, 0, w, h, 34, '#5f676c', '#c9d2d7', '#eef2f4'), null), roughness: 0.45, metalness: 0.45});


let meshTarget = null;               // null = rechtstreeks in de scene
function mesh(geo, mat, x, y, z){
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = false; m.receiveShadow = false;
  (meshTarget || scene).add(m);
  return m;
}

const stZ = 32.4, stFront = stZ - 11.675;
const H = 6.0;
const groupXs = [-3.9, -1.3, 1.3, 3.9];   // 2x de onderlinge afstand
let afdekplaat;
function filletPath(Win, R, seg){
  // samenvallende waypoints eruit filteren: die geven een deling door nul (NaN-curve)
  const W = [Win[0]];
  for(let q = 1; q < Win.length; q++){
    if(Win[q].distanceTo(W[W.length - 1]) > 1e-6) W.push(Win[q]);
  }
  if(W.length < 3) return W.map(p => p.clone());
  const out = [W[0].clone()];
  for(let i = 1; i < W.length - 1; i++){
    const p = W[i], a = W[i-1], b = W[i+1];
    const v1 = new THREE.Vector3().subVectors(a, p).normalize();
    const v2 = new THREE.Vector3().subVectors(b, p).normalize();
    const ang = Math.acos(Math.max(-1, Math.min(1, v1.dot(v2))));
    if(ang > Math.PI - 0.01 || ang < 0.01){ out.push(p.clone()); continue; }
    const t = Math.min(R / Math.tan(ang/2), a.distanceTo(p)*0.49, b.distanceTo(p)*0.49);
    const rEff = t * Math.tan(ang/2);
    const P1 = p.clone().addScaledVector(v1, t);
    const P2 = p.clone().addScaledVector(v2, t);
    const bis = new THREE.Vector3().addVectors(v1, v2).normalize();
    const C = p.clone().addScaledVector(bis, rEff / Math.sin(ang/2));
    const u1 = new THREE.Vector3().subVectors(P1, C);
    const u2 = new THREE.Vector3().subVectors(P2, C);
    const axis = new THREE.Vector3().crossVectors(u1, u2).normalize();
    const total = u1.angleTo(u2);
    for(let s = 0; s <= seg; s++){
      out.push(u1.clone().applyAxisAngle(axis, total*s/seg).add(C));
    }
  }
  out.push(W[W.length-1].clone());
  return out;
}
// ============ ALFEN DIABOLO 40H (MS4408A845 / MS4408A881): behuizing exact naar de werktekening ============
// station 2475 x 3060 mm, b.k. dak 2035 + peil, sokkel/betondeel tot 600 onder peil, beton-grijs;
// deuren, voorzetplaat en roosters RAL 7044. Lange zijden horizontaal geribd, tweedelig dak met knik bij de naad.
// lokaal: o.k. betondeel = 0. Diabolo 40H standaard (MS4408A845): o.k. betondeel 600-P, b.k. dak 2035+P.
// CS AUX staat standaard ingegraven (600 mm onder peil); CS EOS staat met het betondeel boven maaiveld,
// nodig voor de invoer van de kabelladder.
const EOS_DY = 0.0, AUX_DY = -6.0;
function buildDiabolo(naam){
  const zc = 36.0, Bx = 24.75, Dz = 30.6, zLS = zc - Dz/2, zMS = zc + Dz/2;
  const yB = 10.45;                     // bovenkant betondeel: 600 onder + 445 boven peil
  const yW = yB + 14.3;                 // bovenkant wanden (1430 mm)
  const zNaad = zLS + 20.5;             // naad tussen de twee delen (dak + wanden)
  const matRibbel = matStWand;
  // ---- sokkel / betondeel (iets ingesprongen t.o.v. de wanden) ----
  // LS-kop: kabelinvoersparing over de binnenbreedte (2130 mm), 300 - 500 mm onder peil bij standaard
  // opstelling (MS4408A845 achteraanzicht / MS4408A881): lokaal 1,0 - 3,0 boven o.k. betondeel
  const zF = zc - 14.35, wT = 0.6, spB = 21.3, spY0 = 1.0, spY1 = 3.0;
  // betondeel: dicht onder LS-ruimte en trafo; onder de MS-ruimte hol (vloer op peil + 40 mm) voor de RMU
  // betondeel hol: LS-ruimte met open kelder (vloer 100 mm boven o.k.), trafo- en MS-ruimte met vloer op peil + 40 mm
  const zLw = 25.3, zE = zc + 14.35, yV = 6.0, zS0 = zF + wT;
  mesh(new THREE.BoxGeometry(23.5, 1.0, zLw - zS0), matStSokkel, 0, 0.5, (zLw + zS0)/2);
  const zMw = 42.27;
  mesh(new THREE.BoxGeometry(23.5, 1.0, zMw - zLw), matStSokkel, 0, 0.5, (zLw + zMw)/2);                     // bodem olieopvangbak trafo
  mesh(new THREE.BoxGeometry(23.5 - 2*wT, 0.05, zMw - zLw), new THREE.MeshStandardMaterial({color: 0x4a4d4f, roughness: 0.6}), 0, 1.03, (zLw + zMw)/2);   // oliebestendige coating
  // MS-ruimte: kabelkelder onder de RMU (bodem 1,0, tussenwand naar de olieopvangbak, kopwand met HSI-doorvoeren)
  mesh(new THREE.BoxGeometry(23.5, 1.0, zE - zMw), matStSokkel, 0, 0.5, (zMw + zE)/2);
  mesh(new THREE.BoxGeometry(23.5 - 2*wT, yV - 1.0, wT), matStSokkel, 0, (1.0 + yV)/2, zMw + wT/2);
  mesh(new THREE.BoxGeometry(23.5 - 2*wT, yV - 1.0, wT), matStSokkel, 0, (1.0 + yV)/2, zE - wT/2);
  for(const hx of [-3.35, 0, 3.44]){ const d = mesh(new THREE.CircleGeometry(0.75, 20), matBlockDark, hx, 2.6, zE - wT - 0.01); d.rotation.y = Math.PI; }
  mesh(new THREE.BoxGeometry(5.6, 1.5, wT + 0.1), matBlockDark, 2.6, 3.7, zMw + wT/2);   // doorvoer MS-kabels trafo -> kelder
  for(const dz of [-5.35, 5.35]) mesh(new THREE.BoxGeometry(22.0, 0.4, 1.2), matSteel, 0, 1.25, 33.8 + dz);   // looprails trafowielen
  for(const sx of [-1, 1]) mesh(new THREE.BoxGeometry(wT, yB - 1.0, zE - zS0), matStSokkel, sx*(11.75 - wT/2), (1.0 + yB)/2, (zS0 + zE)/2);
  mesh(new THREE.BoxGeometry(23.5 - 2*wT, yB - yV, wT), matStSokkel, 0, (yV + yB)/2, zE - wT/2);
  window.MSVLOER = mesh(new THREE.BoxGeometry(23.5 - 2*wT, 0.4, zE - zMw - 2*wT), new THREE.MeshStandardMaterial({color: 0x55585b, roughness: .95}), 0, yV + 0.2, (zMw + zE)/2);
  mesh(new THREE.BoxGeometry(23.5, spY0, wT), matStSokkel, 0, spY0/2, zF + wT/2);
  mesh(new THREE.BoxGeometry(23.5, yB - spY1, wT), matStSokkel, 0, (spY1 + yB)/2, zF + wT/2);
  for(const sx of [-1, 1]) mesh(new THREE.BoxGeometry((23.5 - spB)/2, spY1 - spY0, wT), matStSokkel, sx*(23.5 + spB)/4, (spY0 + spY1)/2, zF + wT/2);
  mesh(new THREE.BoxGeometry(spB, spY1 - spY0, 0.05), new THREE.MeshStandardMaterial({color: 0x15171a, roughness: 1}), 0, (spY0 + spY1)/2, zF + wT + 0.03);
  // noodstroomdoorvoeringen (optie b) in de lange zijden
  for(const sx of [-1, 1]) for(const zz of [zLS + 2.6, zMS - 2.6]){
    mesh(new THREE.BoxGeometry(0.2, 1.3, 1.3), matDark, sx*11.85, yB - 1.1, zz);
    const ring = mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 18), matBlockDark, sx*11.98, yB - 1.1, zz); ring.rotation.y = Math.PI/2;
  }
  // ---- lange wanden: kern + horizontale ribbels, in twee delen met naad ----
  const delen = [[zLS, zNaad - 0.12], [zNaad + 0.12, zMS]];
  for(const sx of [-1, 1]){
    // wandstuk met kern en ribbels over z [a, b] en y [y0, y1] (boven betondeel)
    const wandStuk = (a, b, y0, y1) => { const L = b - a, zm = (a + b)/2;
      mesh(new THREE.BoxGeometry(0.8, y1 - y0, L), matStWand, sx*(Bx/2 - 0.55), yB + (y0 + y1)/2, zm);
      for(let k = 0; k < 26; k++){ const ry = 0.35 + k*0.55; if(ry > y0 + 0.1 && ry < y1 - 0.1) mesh(new THREE.BoxGeometry(0.3, 0.32, L - 0.1), matRibbel, sx*(Bx/2 - 0.15), yB + ry, zm); } };
    // sparing voor het traforooster (uitneembaar): z rond het rooster, y 0,8 - 12,4 boven het betondeel
    const ro0 = zLS + 12.85 - 4.8, ro1 = zLS + 12.85 + 4.8, rY0 = 0.8, rY1 = 12.4;
    for(const [za, zb] of delen){
      if(za < ro0 && zb > ro1){
        wandStuk(za, ro0, 0, 14.3); wandStuk(ro1, zb, 0, 14.3);
        wandStuk(ro0, ro1, 0, rY0); wandStuk(ro0, ro1, rY1, 14.3);
      } else wandStuk(za, zb, 0, 14.3);
    }
    mesh(new THREE.BoxGeometry(0.6, 14.3, 0.24), matBlockDark, sx*(Bx/2 - 0.5), yB + 7.15, zNaad);   // naadvulling
  }
  // ---- kopse kanten (LS en MS): geribde hoekstijlen, voorzetplaat, dubbele deur ----
  const dB = 21.8, dHgt = 14.2;
  for(const [zk, s] of [[zLS, -1], [zMS, 1]]){
    for(const sx of [-1, 1]){
      mesh(new THREE.BoxGeometry(1.45, 14.3, 0.9), matStWand, sx*(Bx/2 - 0.72), yB + 7.15, zk - s*0.45);
      for(let k = 0; k < 26; k++) mesh(new THREE.BoxGeometry(1.2, 0.32, 0.3), matRibbel, sx*(Bx/2 - 0.6), yB + 0.35 + k*0.55, zk + s*0.05);
    }
    mesh(new THREE.BoxGeometry(dB, 1.45, 0.25), matStDeurVlak, 0, yB - 0.75, zk + s*0.08);           // voorzetplaat RAL 7044
    mesh(new THREE.BoxGeometry(dB, 0.3, 0.6), matStWand, 0, yW - 0.15, zk - s*0.2);                   // bovenregel
    // deuren, scharnieren aan de buitenranden; rechterdeur met bliksembord
    const gL = new THREE.BoxGeometry(dB/2 - 0.05, dHgt, 0.2); gL.translate((dB/2 - 0.05)/2, 0, 0);
    const gR = new THREE.BoxGeometry(dB/2 - 0.05, dHgt, 0.2); gR.translate(-(dB/2 - 0.05)/2, 0, 0);
    const links = s < 0 ? matStDeur : matStDeurBord, rechts = s < 0 ? matStDeurBord : matStDeur;
    registerDoor(mesh(gL, links, -dB/2, yB + dHgt/2 + 0.05, zk + s*0.12), s < 0 ? 2.0 : -2.0, 0);
    const dRm = registerDoor(mesh(gR, rechts, dB/2, yB + dHgt/2 + 0.05, zk + s*0.12), s < 0 ? -2.0 : 2.0, 0);
    { const gr = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.6, 0.35), matSteel);            // draaigreep, vast aan de deur
      gr.position.set(-(dB/2 - 0.05) + 0.6, 7.6 - dHgt/2 - 0.05, s*0.23); dRm.add(gr); }
  }
  // ---- roosters (2 st., standaard): op beide lange zijden ter hoogte van de trafo ----
  const zR = zLS + 12.85;
  for(const sx of [-1, 1]){
    window.TRAFODEUR = window.TRAFODEUR || [];
    window.TRAFODEUR.push(mesh(new THREE.BoxGeometry(0.35, 13.4, 11.0), matStDeurVlak, sx*(Bx/2 + 0.12), yB + 6.9, zR));       // kader RAL 7044
    const ro = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 11.6), matStRooster);
    ro.position.set(sx*(Bx/2 + 0.31), yB + 6.6, zR); ro.rotation.y = sx*Math.PI/2; (meshTarget || scene).add(ro); window.TRAFODEUR.push(ro);
    window.TRAFODEUR.push(plaatje('ALFEN', 2.4, 0.5, sx*(Bx/2 + 0.31), yB + 12.95, zR, sx*Math.PI/2, '#f4f4f2', '#1a4f9c'));
    plaatje(naam, 5.0, 1.6, sx*(Bx/2 + 0.17), yB + 9.0, zNaad + 5.0, sx*Math.PI/2);
  }
  // ---- tweedelig dak met afgeschuinde randen; beide delen lopen af naar de naad (knik in het midden) ----
  function dakDeel(za, zb, hoogBij){
    const L = zb - za, prof = new THREE.Shape();
    prof.moveTo(-12.55, 0); prof.lineTo(12.55, 0); prof.lineTo(12.3, 1.5); prof.lineTo(-12.3, 1.5); prof.closePath();
    const geo = new THREE.ExtrudeGeometry(prof, {depth: L, bevelEnabled: false});
    geo.translate(0, 0, -L/2);
    const m = mesh(geo, matStDak, 0, yW + 0.22, (za + zb)/2);
    m.rotation.x = (hoogBij === 'a' ? 1 : -1)*Math.atan(0.45/L);     // 45 mm afschot naar de naad (buitenranden hoogst, knik in het midden)
    return m;
  }
  const DAK = window.DAK = window.DAK || [];
  DAK.push(dakDeel(zLS - 0.2, zNaad - 0.12, 'a'));
  DAK.push(dakDeel(zNaad + 0.12, zMS + 0.2, 'b'));
  DAK.push(mesh(new THREE.BoxGeometry(1.4, 1.3, 0.5), matDark, 0, yW + 0.9, zNaad));          // koppelstuk in de naad
  DAK.push(mesh(new THREE.BoxGeometry(25.0, 0.25, 0.3), matBlockDark, 0, yW + 0.15, zNaad));  // hemelwatergoot in de knik
  // hijsogen dak (4x RD16)
  for(const sx of [-1, 1]) for(const zz of [zLS + 4, zMS - 4]){
    const h = mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 12), matSteel, sx*8.5, yW + 1.95, zz); h.rotation.x = Math.PI/2; DAK.push(h);
  }
}

// ============ TRAFO (stap 2): in het midden van de nieuwe romp ============
// ============ TRAFO 2500 kVA (IEO T25CN15 10/0,4, tek. A-6450): 2040 x 1196 x 2063 mm, RAL 7033, olie, Dyn5 ============
function buildTrafo2500(){
  const T = new THREE.Group();
  const ral7033 = new THREE.MeshStandardMaterial({color: 0x4d5648, roughness: 0.7, metalness: 0.0, envMapIntensity: 0.05});
  const ralDonker = new THREE.MeshStandardMaterial({color: 0x3c4338, roughness: 0.7, metalness: 0.0, envMapIntensity: 0.05});
  const matPorc = new THREE.MeshStandardMaterial({color: 0x8a5a3a, roughness: 0.35, metalness: 0.05});      // LS-doorvoer DT1-4000 (bruin epoxy)
  const matEpox = new THREE.MeshStandardMaterial({color: 0x9aa39a, roughness: 0.4});
  const matCu = new THREE.MeshStandardMaterial({color: 0xc2763d, roughness: 0.3, metalness: 0.95});
  const matWiel = new THREE.MeshStandardMaterial({color: 0x1a1b1d, roughness: 0.8});
  const add = (geo, m, x, y, z, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); (p || T).add(o); return o; };
  // maten in mm -> eenheden (x 0.01); x = lengte 2040, z = breedte 1196, y = hoogte vanaf onderkant onderstel
  const u = v => v/100;
  const tL = u(1690), tB = u(640), yBodem = u(286), yDeksel = u(1768), yTop = u(1783);
  // onderstel (U-profielen) met bidirectionele wielen Ø200, h.o.h. 1070
  for(const sz of [-1, 1]) add(new THREE.BoxGeometry(u(1900), u(140), u(80)), ralDonker, 0, u(70), sz*u(380));
  for(const sx of [-1, 1]) add(new THREE.BoxGeometry(u(80), u(140), u(840)), ralDonker, sx*u(900), u(70), 0);
  for(const sx of [-1, 1]) for(const sz of [-1, 1]){
    add(new THREE.BoxGeometry(u(110), u(60), u(110)), ralDonker, sx*u(535), -u(30), sz*u(535));
    const w = add(new THREE.CylinderGeometry(u(100), u(100), u(60), 20), matWiel, sx*u(535), -u(60), sz*u(535)); w.rotation.z = Math.PI/2;
    const w2 = add(new THREE.CylinderGeometry(u(100), u(100), u(60), 20), matWiel, sx*u(535), -u(60), sz*u(535) + u(70)); w2.rotation.x = Math.PI/2; w2.visible = false;
  }
  // kuip
  add(new THREE.BoxGeometry(tL, yDeksel - u(140), tB), ral7033, 0, (yDeksel + u(140))/2, 0);
  add(new THREE.BoxGeometry(tL + u(30), u(40), tB + u(30)), ralDonker, 0, u(160), 0);
  // deksel met rand en boutenkrans
  add(new THREE.BoxGeometry(u(1780), u(15), u(720)), ralDonker, 0, yTop - u(8), 0);
  for(let k = 0; k <= 16; k++) for(const sz of [-1, 1]) add(new THREE.CylinderGeometry(u(9), u(9), u(14), 6), matBolt, -u(870) + k*u(108.75), yTop + u(5), sz*u(348));
  // koelribben (golfwand) langs beide lange zijden: 278 mm diep, van 362 tot 1676 mm hoogte
  const nR = 34, rH = u(1676 - 362), rY = u(362) + rH/2, rD = u(278);
  for(const sz of [-1, 1]){
    for(let k = 0; k < nR; k++){
      const x = -tL/2 + u(30) + k*(tL - u(60))/(nR - 1);
      add(new THREE.BoxGeometry(u(16), rH, rD), ral7033, x, rY, sz*(tB/2 + rD/2));
    }
    // verstijvingsstrippen boven en onder over de ribben
    for(const yy of [u(1640), u(400)]) add(new THREE.BoxGeometry(tL, u(20), u(12)), ralDonker, 0, yy, sz*(tB/2 + rD - u(6)));
  }
  // radiatorpakketjes op de korte zijden (175 mm)
  for(const sx of [-1, 1]) for(let k = 0; k < 9; k++) add(new THREE.BoxGeometry(u(175), rH*0.9, u(14)), ral7033, sx*(tL/2 + u(87)), rY, -u(250) + k*u(62.5));
  // LS-doorvoeren DT1-4000 (2W 2V 2U 2N), h.o.h. 225, 210 mm uit hart naar LS-zijde (-z), hoogte 280 mm
  const lsZ = -u(210 + 40), lsX = [-u(337.5), -u(112.5), u(112.5), u(337.5)];
  add(new THREE.BoxGeometry(u(1000), u(20), u(200)), ralDonker, 0, yTop + u(10), lsZ);                    // flensplaat
  T.userData.lsVlag = [];
  lsX.forEach((x, i) => {
    add(new THREE.CylinderGeometry(u(60), u(80), u(40), 16), ralDonker, x, yTop + u(40), lsZ);
    for(let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(u(70 - k*8), u(78 - k*8), u(32), 18), matPorc, x, yTop + u(80 + k*34), lsZ);
    add(new THREE.CylinderGeometry(u(48), u(48), u(30), 6), matBolt, x, yTop + u(190), lsZ);                // moer
    add(new THREE.CylinderGeometry(u(30), u(30), u(90), 12), matCu, x, yTop + u(240), lsZ);                // aansluitbout
    // aansluitvlag LS (155 mm), 6 gaten
    const v = add(new THREE.BoxGeometry(u(120), u(155), u(15)), matTinned, x, yTop + u(300), lsZ - u(40));
    for(let r = 0; r < 3; r++) for(const c of [-1, 1]) add(new THREE.CylinderGeometry(u(8), u(8), u(20), 8), matBlockDark, x + c*u(30), yTop + u(250 + r*45), lsZ - u(40)).rotation.x = Math.PI/2;
    T.userData.lsVlag.push(new THREE.Vector3(x, yTop + u(300), lsZ - u(48)));
  });
  // MS-doorvoeren: 3x Elastimold A-conus 24 kV / 250 A (1W 1V 1U), h.o.h. 265, 235 mm uit hart naar MS-zijde (+z)
  const msZ = u(235 + 40), msX = [-u(265), 0, u(265)];
  T.userData.msPit = [];
  msX.forEach(x => {
    add(new THREE.BoxGeometry(u(150), u(20), u(150)), ralDonker, x, yTop + u(10), msZ);
    for(const a of [-1, 1]) for(const b of [-1, 1]) add(new THREE.CylinderGeometry(u(10), u(10), u(16), 6), matBolt, x + a*u(55), yTop + u(24), msZ + b*u(55));
    add(new THREE.CylinderGeometry(u(45), u(60), u(110), 18), matEpox, x, yTop + u(75), msZ);
    // haakse steker (elbow) met kabel richting de Xiria
    const el = new THREE.Group(); el.position.set(x, yTop + u(140), msZ); T.add(el);
    add(new THREE.CylinderGeometry(u(50), u(50), u(120), 16), matBlockDark, 0, u(30), 0, el);
    const arm = add(new THREE.CylinderGeometry(u(45), u(45), u(260), 16), matBlockDark, 0, u(60), u(130), el); arm.rotation.x = Math.PI/2;
    add(new THREE.CylinderGeometry(u(25), u(25), u(40), 12), new THREE.MeshStandardMaterial({color: 0xd4101f}), 0, u(110), 0, el);   // testpunt
    T.userData.msPit.push(new THREE.Vector3(x, yTop + u(200), msZ + u(260)));
  });
  // hijsogen (6), aftakschakelaar (9), thermometerkoker (3), vul-/filterventiel (7), blindflens (10), aardbouten (11)
  for(const sx of [-1, 1]){ const h = add(new THREE.BoxGeometry(u(20), u(140), u(120)), ralDonker, sx*u(820), yTop + u(70), 0);
    const g = add(new THREE.TorusGeometry(u(28), u(8), 8, 16), matBlockDark, sx*u(830), yTop + u(90), 0); g.rotation.y = Math.PI/2; }
  add(new THREE.CylinderGeometry(u(55), u(55), u(60), 18), ralDonker, u(200), yTop + u(30), -u(20));
  add(new THREE.BoxGeometry(u(90), u(14), u(20)), matBlockDark, u(200), yTop + u(66), -u(20));
  for(const [x, z] of [[u(720), -u(260)], [-u(720), -u(260)], [u(720), u(260)]]){ add(new THREE.BoxGeometry(u(80), u(40), u(80)), ralDonker, x, yTop + u(20), z); add(new THREE.CylinderGeometry(u(18), u(18), u(50), 10), matBolt, x, yTop + u(55), z); }
  for(const sx of [-1, 1]) add(new THREE.CylinderGeometry(u(14), u(14), u(40), 8), matCopper, sx*u(500), yTop + u(25), -u(320));
  // aftapkraan onderaan (4) en aardboss onderstel
  { const k = add(new THREE.CylinderGeometry(u(25), u(25), u(80), 10), matBolt, -tL/2 - u(40), u(240), 0); k.rotation.z = Math.PI/2; }
  // typeplaat (5) op de lange zijde, gezien vanaf de LS-kant
  { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const x = c.getContext('2d');
    x.fillStyle = '#d9dcd6'; x.fillRect(0, 0, 400, 300); x.strokeStyle = '#555'; x.lineWidth = 6; x.strokeRect(3, 3, 394, 294);
    x.fillStyle = '#111'; x.font = 'bold 28px Arial'; x.fillText('IEO TRANSFORMATOREN', 22, 46);
    x.font = '22px Arial'; ['T25CN15 10/0,4', '2500 kVA   Dyn5   50 Hz', '10750 V ± 2x2,5 %  /  420 V', 'uk 6 %   NEN-EN 50588-1', 'massa 5358 kg   olie 1134 kg'].forEach((t, i) => x.fillText(t, 22, 92 + i*40));
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(u(400), u(300)), new THREE.MeshStandardMaterial({map: t, roughness: 0.5}));
    pl.position.set(0, u(1450), -(tB/2 + rD + u(2))); pl.rotation.y = Math.PI; T.add(pl); }
  return T;
}

function buildTrafo(){
  const trZc = 32.15;              // hart trafo-compartiment (mee met zc)
  const matTrafoKuip = matGrey;
  // onderstel op de sokkel
  mesh(new THREE.BoxGeometry(6.0, 1.0, 11.0), matSteel, 0, H + 0.6, trZc);
  // trafokuip: breed in x, diep in z, hoog
  mesh(new THREE.BoxGeometry(11.0, 9.6, 7.6), matTrafoKuip, 0, H + 5.9, trZc);
  // koelribben langs beide lange zijden (in het x/y-vlak, herhaald over z)
  for(let kr = 0; kr < 11; kr++){
    const kz = trZc - 5.4 + kr*1.08;
    mesh(new THREE.BoxGeometry(11.6, 8.2, 0.22), matSteel, 0, H + 5.9, kz);
  }
  // deksel
  mesh(new THREE.BoxGeometry(10.4, 0.7, 8.4), matSteel, 0, H + 11.0, trZc);
  // doorvoerbussen bovenop (HS naar de MS-kant, LS naar de LS-kant)
  for(const dz of [trZc + 3.0, trZc + 3.9, trZc + 4.8]){   // 3 HS-bussen naar MS
    mesh(new THREE.CylinderGeometry(0.42, 0.5, 2.4, 12), matGrey, -3.0 + (dz-trZc-3.0)*0, H + 12.6, dz);
  }
  mesh(new THREE.BoxGeometry(1.6, 1.0, 0.6), matDark, 3.4, H + 10.4, trZc - 4.0);   // Buchholz/thermometer
}


// ============ LS-INSTALLATIE (stap 3): in de LS-ruimte ============
// ============ TEXTUREN LS-REK (fotorealistische fronten, zelfde aanpak als de Xiria-mimics) ============
const LSTEX = {};
function lsCanvas(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
function rr(x, X, Y, w, h, r){ x.beginPath(); if(x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); }
function schroef(x, cx, cy, r){ const g = x.createRadialGradient(cx - r*0.3, cy - r*0.3, 0, cx, cy, r); g.addColorStop(0, '#f2f2f0'); g.addColorStop(1, '#7c8084');
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = '#3c4044'; x.lineWidth = Math.max(1, r*0.25); x.beginPath(); x.moveTo(cx - r*0.6, cy); x.lineTo(cx + r*0.6, cy); x.stroke(); }
// Jean Müller SASIL NH-lastscheiderstrook gr. 2, 3-polig (naar foto), varianten: std / wit / opw (opwekmeter, transparant)
function jmStrookTex(polen, variant){
  const v = variant || 'std';
  return lsCanvas(256, 1984, (x, w, h) => {
    const opw = v === 'opw';
    // behuizing
    let g = x.createLinearGradient(0, 0, w, 0);
    if(opw){ g.addColorStop(0, 'rgba(70,74,78,1)'); g.addColorStop(0.5, '#8e959a'); g.addColorStop(1, '#5b6166'); }
    else { g.addColorStop(0, '#08090a'); g.addColorStop(0.12, '#1b1d20'); g.addColorStop(0.5, '#232629'); g.addColorStop(0.88, '#1b1d20'); g.addColorStop(1, '#08090a'); }
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // kop
    x.fillStyle = opw ? '#6d7378' : '#2c2f33'; rr(x, 14, 10, w - 28, 70, 10); x.fill();
    x.fillStyle = '#e36c0a'; rr(x, 70, 24, 116, 40, 6); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.fillText('JM', 128, 53);
    schroef(x, 34, 46, 9); schroef(x, w - 34, 46, 9);
    polen.forEach((f, k) => {
      const cy = f*h, ph = 0.205*h, y0 = cy - ph/2;
      // poolmodule
      x.fillStyle = opw ? 'rgba(40,44,48,.55)' : '#121315'; rr(x, 16, y0, w - 32, ph, 14); x.fill();
      x.strokeStyle = opw ? '#a7aeb3' : '#34383c'; x.lineWidth = 4; x.stroke();
      // greep / lip bovenaan
      x.fillStyle = opw ? '#5f666b' : '#2b2e32'; rr(x, 46, y0 + 10, w - 92, 34, 10); x.fill();
      for(let q = 0; q < 3; q++){ x.fillStyle = '#0b0c0d'; rr(x, 74 + q*40, y0 + 20, 26, 14, 5); x.fill(); }
      // kijkvenster met NH-patroon
      const wy = y0 + 56, wh = ph*0.36;
      x.fillStyle = opw ? 'rgba(120,128,134,.6)' : '#3b4045'; rr(x, 34, wy, w - 68, wh, 10); x.fill();
      if(opw){ x.fillStyle = '#7dd34a'; x.fillRect(80, wy + 20, 96, wh - 40); x.fillStyle = '#f2c200'; x.fillRect(60, wy + wh - 26, 20, 40); x.fillRect(178, wy + wh - 26, 14, 40); }
      else {
        const gl = x.createLinearGradient(0, wy, 0, wy + wh); gl.addColorStop(0, '#d9d6cb'); gl.addColorStop(1, '#b7b3a6');
        x.fillStyle = gl; rr(x, 52, wy + 14, w - 104, wh - 28, 6); x.fill();
        x.fillStyle = v === 'wit' ? '#f4f4f0' : '#e9e6da'; x.fillRect(66, wy + 26, w - 132, wh*0.42);
        x.fillStyle = '#222'; x.font = 'bold 15px Arial'; x.fillText('gG 400A', 128, wy + 48); x.font = '12px Arial'; x.fillText('NH2  500V', 128, wy + 66);
        x.fillStyle = '#c3281e'; x.beginPath(); x.arc(128, wy + wh - 30, 9, 0, 7); x.fill();
        x.fillStyle = '#8d9196'; x.fillRect(52, wy + 14, 10, wh - 28); x.fillRect(w - 62, wy + 14, 10, wh - 28);
      }
      x.fillStyle = 'rgba(255,255,255,.18)'; rr(x, 40, wy + 6, 28, wh - 12, 8); x.fill();
      // geel JM-etiket + wit beschrijvingsveld
      const ly = wy + wh + 18;
      x.fillStyle = '#f5c400'; x.fillRect(26, ly, w - 52, 44); x.fillStyle = '#111'; x.font = 'bold 15px Arial'; x.fillText('JEAN MÜLLER', 128, ly + 28);
      x.fillStyle = '#eceae2'; x.fillRect(40, ly + 54, w - 80, 30); x.fillStyle = '#555'; x.font = '12px Arial'; x.fillText('L' + (k + 1), 128, ly + 74);
      x.fillStyle = '#f5c400'; x.fillRect(26, ly + 92, w - 52, 22);
    });
    // klemmendeel: wit met QR-sticker, daaronder transparante kap met kabelschoenen
    const yt = 0.86*h;
    x.fillStyle = '#efeee8'; x.fillRect(10, yt, w - 20, 120); x.strokeStyle = '#c3c2bb'; x.lineWidth = 3; x.strokeRect(10, yt, w - 20, 120);
    x.fillStyle = '#ffffff'; x.fillRect(60, yt + 16, 136, 66); x.fillStyle = '#111';
    for(let a = 0; a < 7; a++) for(let b = 0; b < 7; b++) if((a*7 + b*3 + a*b) % 3) x.fillRect(150 + a*5, yt + 24 + b*6, 5, 6);
    x.font = '10px Arial'; x.textAlign = 'left'; x.fillText('SASIL 2', 68, yt + 40); x.fillText('3p 400A', 68, yt + 56); x.textAlign = 'center';
    const ct = yt + 128;
    x.fillStyle = 'rgba(205,215,220,.55)'; x.fillRect(10, ct, w - 20, h - ct - 8); x.strokeStyle = '#9aa3a8'; x.strokeRect(10, ct, w - 20, h - ct - 8);
    for(let q = 0; q < 3; q++){ const cx = 50 + q*78; x.fillStyle = '#b8743f'; x.fillRect(cx - 14, ct + 20, 28, 60); schroef(x, cx, ct + 34, 10); x.fillStyle = '#1c1d1f'; x.fillRect(cx - 12, ct + 84, 24, h - ct - 100); }
  });
}
// ABB SACE Tmax XT7 met Ekip Touch (naar foto van een Fudura D40H LS-rek)
function xt7Tex(){
  return lsCanvas(600, 500, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#45484c'); g.addColorStop(1, '#2c2e31');
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#5a5e63'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
    // bovenband: zwart glas met Ekip Touch-display, rode lijn eronder
    x.fillStyle = '#121314'; x.fillRect(10, 10, w - 20, 118);
    x.fillStyle = '#0a1a1c'; rr(x, 150, 22, 190, 96, 6); x.fill();
    x.fillStyle = '#1aa6a0'; x.fillRect(160, 32, 170, 16); x.fillStyle = '#e8f6f5'; x.font = 'bold 12px Arial'; x.textAlign = 'left'; x.fillText('Ekip Touch   I = 0 A', 166, 44);
    for(let k = 0; k < 3; k++){ x.fillStyle = '#2bd0c4'; x.fillRect(166, 58 + k*18, 40 + k*22, 10); x.fillStyle = '#7fe0d8'; x.font = '10px Arial'; x.fillText('L' + (k + 1), 300, 67 + k*18); }
    x.fillStyle = '#26282b'; for(let k = 0; k < 4; k++){ rr(x, 360 + k*28, 70, 20, 20, 4); x.fill(); }
    x.fillStyle = '#2bd34a'; x.beginPath(); x.arc(370, 46, 5, 0, 7); x.fill(); x.fillStyle = '#f3b01b'; x.beginPath(); x.arc(392, 46, 5, 0, 7); x.fill();
    x.fillStyle = '#c9ccd0'; x.font = 'bold 13px Arial'; x.textAlign = 'right'; x.fillText('SACE Tmax XT7', w - 22, 118);
    x.fillStyle = '#d4101f'; x.fillRect(10, 128, w - 20, 8);
    // linkerdeel: afdekking accessoires
    x.fillStyle = '#34373b'; rr(x, 22, 150, 150, 330, 6); x.fill(); x.strokeStyle = '#4f5358'; x.lineWidth = 3; x.stroke();
    for(const yy of [170, 460]){ schroef(x, 40, yy, 7); schroef(x, 154, yy, 7); }
    // midden: standaanwijzer en tuimelhendel met transparante kap
    x.fillStyle = '#20a33a'; x.fillRect(196, 156, 40, 30); x.fillStyle = '#fff'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.fillText('O', 216, 179);
    x.fillStyle = '#1b1c1f'; rr(x, 248, 150, 110, 330, 10); x.fill();
    x.fillStyle = 'rgba(210,225,235,0.35)'; rr(x, 256, 188, 94, 150, 10); x.fill();
    x.fillStyle = '#d6d8d4'; x.font = 'bold 14px Arial'; x.fillText('I', 303, 202); x.fillText('O', 303, 356);
    x.fillStyle = '#e9e9e4'; x.fillRect(262, 380, 82, 60); x.fillStyle = '#111'; x.font = '10px Arial'; ['XT7 1600', 'Ue 690 V', 'Icu 70 kA', 'IEC 60947-2'].forEach((t, i) => x.fillText(t, 303, 394 + i*13));
    // rechterdeel: motor-/bedieningsblok met twee draaiknoppen
    x.fillStyle = '#2a2c2f'; rr(x, 372, 150, 206, 330, 6); x.fill(); x.strokeStyle = '#4a4e53'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#1b1c1f'; rr(x, 395, 335, 160, 130, 8); x.fill(); x.fillStyle = '#c9ccd0'; x.font = 'bold 11px Arial'; x.textAlign = 'center'; x.fillText('VEER OPPOMPEN', 475, 455);
    x.fillText('IN', 440, 252); x.fillText('UIT', 510, 252);
    x.fillStyle = '#d4101f'; x.fillRect(200, 452, 40, 18); x.fillStyle = '#fff'; x.font = 'bold 12px Arial'; x.fillText('ABB', 220, 465);
  });
}
// ABB SACE Emax 2 E4.2N (front naar foto Fudura D40H): Ekip Touch bovenin, rode band, bedieningspaneel
function emax2Tex(o){
  o = o || {};
  return lsCanvas(600, 720, (x, w, h) => {
    let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3a3d42'); g.addColorStop(0.5, '#474b50'); g.addColorStop(1, '#383b40');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // triptunit-zone (behuizing; display is een eigen vlak)
    x.fillStyle = '#26282b'; x.fillRect(0, 0, w, 175);
    x.fillStyle = '#121314'; rr(x, 104, 18, 392, 146, 6); x.fill();
    for(let k = 0; k < 4; k++){ x.fillStyle = '#3a3d41'; rr(x, 30, 30 + k*32, 52, 22, 4); x.fill(); x.fillStyle = '#9aa0a5'; x.fillRect(48, 38 + k*32, 16, 6); }
    x.fillStyle = '#2bd34a'; x.beginPath(); x.arc(540, 44, 6, 0, 7); x.fill(); x.fillStyle = '#f3b01b'; x.beginPath(); x.arc(540, 70, 6, 0, 7); x.fill();
    x.fillStyle = '#c8102e'; x.beginPath(); x.arc(540, 96, 6, 0, 7); x.fill();
    x.fillStyle = '#8c9196'; x.font = '11px Arial'; x.textAlign = 'left'; x.fillText(o.trip || 'Ekip Touch', 512, 150);
    // rode band
    x.fillStyle = '#d4101f'; x.fillRect(0, 175, w, 30); x.fillStyle = '#ffffff'; x.font = 'bold 20px Arial'; x.fillText('ABB', 14, 197);
    x.textAlign = 'right'; x.font = 'bold 16px Arial'; x.fillText('SACE Emax 2', w - 14, 196);
    // linker paneel met verticale sleuf (accessoires / sleutelvergrendeling)
    x.fillStyle = '#35383c'; rr(x, 8, 214, 134, 498, 6); x.fill(); x.strokeStyle = '#55595e'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#1b1c1f'; rr(x, 152, 222, 34, 486, 6); x.fill();
    x.fillStyle = '#2a2c30'; x.fillRect(40, 260, 70, 160); x.strokeStyle = '#4c5055'; x.lineWidth = 2; x.strokeRect(40, 260, 70, 160);
    schroef(x, 26, 232, 7); schroef(x, 124, 232, 7); schroef(x, 26, 694, 7); schroef(x, 124, 694, 7);
    // bedieningspaneel drukknoppen (knoppen zelf zijn 3D)
    x.fillStyle = '#4c5056'; rr(x, 398, 214, 186, 172, 10); x.fill(); x.strokeStyle = '#2b2d31'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#2b2d31'; x.fillRect(420, 228, 142, 66); x.fillRect(420, 302, 142, 72);
    // standaanwijzer- en veervenster-uitsparingen
    x.fillStyle = '#16171a'; rr(x, 316, 216, 72, 34, 4); x.fill(); rr(x, 312, 262, 80, 124, 6); x.fill();
    // ready-to-close lamp ring
    x.fillStyle = '#16171a'; x.beginPath(); x.arc(230, 236, 16, 0, 7); x.fill();
    // veerspanhendel-uitsparing onderin
    x.fillStyle = '#1d1f22'; rr(x, 236, 420, 150, 270, 14); x.fill(); x.strokeStyle = '#55595e'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#8c9196'; x.font = '11px Arial'; x.textAlign = 'center'; x.fillText('↓ ↓ ↓', 311, 710);
    // typeplaat
    x.fillStyle = '#d9dad5'; x.fillRect(408, 560, 176, 132); x.fillStyle = '#d4101f'; x.fillRect(408, 560, 176, 18);
    x.fillStyle = '#fff'; x.font = 'bold 11px Arial'; x.textAlign = 'left'; x.fillText('ABB  SACE Emax 2', 414, 573);
    x.fillStyle = '#111'; x.font = '11px Arial'; ['E4.2N 3p  Iu ' + (o.iu || 4000) + ' A', 'Ue 690 V~  50/60 Hz', 'Icu 66 kA  Icw 66 kA-1s', 'IEC 60947-2', 'In ' + (o.inn || 3200) + ' A (' + (o.trip || 'Ekip') + ')'].forEach((t, i) => x.fillText(t, 414, 596 + i*19));
    // schroeven rondom
    for(const [sx, sy] of [[12, 12], [w - 12, 12], [12, h - 12], [w - 12, h - 12]]) schroef(x, sx, sy, 6);
  });
}
// Schneider Electric Compact NS 3200 N met Micrologic 5.0 (illustratief front)
function nsTex(o){
  o = o || {};
  return lsCanvas(600, 640, (x, w, h) => {
    let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#2a2c2f'); g.addColorStop(0.5, '#3a3d41'); g.addColorStop(1, '#2a2c2f');
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#55595e'; x.lineWidth = 5; x.strokeRect(3, 3, w - 6, h - 6);
    // Micrologic 5.0 trip unit (lichtgrijs) bovenin
    x.fillStyle = '#c9ccc7'; rr(x, 150, 24, 300, 200, 10); x.fill(); x.strokeStyle = '#8d918c'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#1d2a22'; rr(x, 170, 40, 130, 60, 4); x.fill(); x.fillStyle = '#9fe0a0'; x.font = 'bold 20px monospace'; x.textAlign = 'center'; x.fillText(o.ir || '2500A', 235, 78);
    x.fillStyle = '#222'; x.font = 'bold 15px Arial'; x.fillText('Micrologic 5.0', 375, 62); x.font = '12px Arial'; x.fillText('Ir  tr  Isd  tsd  Ii', 375, 84);
    for(let k = 0; k < 5; k++){ x.fillStyle = '#e8eae6'; x.beginPath(); x.arc(185 + k*55, 160, 18, 0, 7); x.fill(); x.strokeStyle = '#555'; x.lineWidth = 2; x.stroke();
      x.strokeStyle = '#222'; x.lineWidth = 3; x.beginPath(); x.moveTo(185 + k*55, 160); x.lineTo(185 + k*55 + 10, 148); x.stroke(); }
    x.fillStyle = '#3cb371'; x.fillRect(160, 196, 280, 6);
    // logo + typeaanduiding
    x.fillStyle = '#3dcd58'; x.font = 'bold 22px Arial'; x.textAlign = 'left'; x.fillText('Schneider', 24, 268); x.fillStyle = '#e8e8e8'; x.font = '15px Arial'; x.fillText('Electric', 24, 288);
    x.textAlign = 'right'; x.fillStyle = '#e8e8e8'; x.font = 'bold 22px Arial'; x.fillText('Compact NS 3200 N', w - 24, 272);
    // drukknoppen O / I en standaanwijzer
    x.fillStyle = '#1b1c1f'; rr(x, 70, 320, 200, 150, 10); x.fill();
    x.fillStyle = '#c8102e'; x.beginPath(); x.arc(125, 395, 36, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillText('O', 125, 406);
    x.fillStyle = '#2b2d31'; x.beginPath(); x.arc(215, 395, 36, 0, 7); x.fill(); x.strokeStyle = '#777'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; x.fillText('I', 215, 406);
    x.fillStyle = '#20a33a'; x.fillRect(300, 330, 110, 44); x.fillStyle = '#fff'; x.font = 'bold 16px Arial'; x.fillText('O OFF', 355, 358);
    x.fillStyle = '#d9dad5'; x.fillRect(300, 386, 110, 44); x.fillStyle = '#222'; x.font = 'bold 13px Arial'; x.fillText('discharged', 355, 413);
    // spanhendel
    x.fillStyle = '#1b1c1f'; rr(x, 440, 310, 110, 300, 12); x.fill(); x.fillStyle = '#111'; rr(x, 470, 330, 50, 230, 10); x.fill(); x.fillStyle = '#8c9196'; x.font = '11px Arial'; x.fillText('PUSH TO CHARGE', 495, 590);
    // typeplaat
    x.fillStyle = '#e6e6e2'; x.fillRect(70, 500, 340, 110); x.fillStyle = '#111'; x.font = '13px Arial'; x.textAlign = 'left';
    ['NS3200N  3P  Ui 1000 V', 'Ue 690 V~  50/60 Hz', 'Icu 50 kA (415 V)', 'IEC 60947-2', 'Micrologic 5.0  In ' + (o.ir || '2500A')].forEach((t, i) => x.fillText(t, 80, 524 + i*19));
    for(const [sx, sy] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) schroef(x, sx, sy, 7);
  });
}
// kWh-meter (opwekmeter) en DA-/routerkast
function meterTex(n, label){
  return lsCanvas(256, 360, (x, w, h) => {
    x.fillStyle = '#d9dad5'; rr(x, 4, 4, w - 8, h - 8, 14); x.fill(); x.strokeStyle = '#9a9b96'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#2b2e31'; x.fillRect(30, 40, w - 60, 70); x.fillStyle = '#9fc59a'; x.fillRect(36, 46, w - 72, 58);
    x.fillStyle = '#16301a'; x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.fillText(n === 1 ? '048213.6' : '051907.2', w/2, 88);
    x.fillStyle = '#333'; x.font = '14px Arial'; x.fillText('kWh   1.8.0', w/2, 132);
    x.fillStyle = '#e22'; x.beginPath(); x.arc(56, 166, 7, 0, 7); x.fill(); x.fillStyle = '#333'; x.font = '12px Arial'; x.textAlign = 'left'; x.fillText('1000 imp/kWh', 72, 171);
    x.fillStyle = '#f4f4f0'; x.fillRect(30, 196, w - 60, 90); x.fillStyle = '#222'; x.font = '12px Arial'; ['3 x 230/400 V', '1(6) A  MID', 'cl. B  50 Hz', (label || ('Opwekmeter ' + n))].forEach((t, i) => x.fillText(t, 40, 218 + i*19));
    x.fillStyle = '#3c3f43'; x.fillRect(20, h - 54, w - 40, 40); for(let k = 0; k < 8; k++) schroef(x, 40 + k*25, h - 34, 6);
  });
}
function routerTex(){
  return lsCanvas(512, 200, (x, w, h) => {
    x.fillStyle = '#17181a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2f3235'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4);
    x.fillStyle = '#9aa0a5'; x.font = 'bold 20px Arial'; x.fillText('RUGGEDCOM  RX1500', 24, 40);
    for(let k = 0; k < 8; k++){ x.fillStyle = '#060707'; x.fillRect(30 + k*56, 80, 44, 36); x.fillStyle = k % 3 ? '#2bd34a' : '#f3b01b'; x.fillRect(32 + k*56, 70, 8, 6); }
    for(let k = 0; k < 4; k++){ x.fillStyle = '#e9ebe6'; x.fillRect(30 + k*40, 140, 26, 26); x.fillStyle = '#f2c200'; x.fillRect(36 + k*40, 146, 14, 14); }
    x.fillStyle = '#2bd34a'; x.beginPath(); x.arc(470, 40, 7, 0, 7); x.fill();
  });
}
// koperrail met M12-gatenpatroon (vertind/koper)
function railTex(len){
  const t = lsCanvas(2048, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#e2a06a'); g.addColorStop(0.45, '#c47a42'); g.addColorStop(1, '#8e5226');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 260; i++){ x.fillStyle = 'rgba(255,220,180,' + (Math.random()*0.08) + ')'; x.fillRect(Math.random()*w, Math.random()*h, 30 + Math.random()*60, 1); }
    const n = Math.round(len/0.5);
    for(let k = 0; k < n; k++){ const cx = (k + 0.5)*w/n; for(const cy of [20, 44]){ x.fillStyle = '#2a1608'; x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,210,170,.6)'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, 7, 3.6, 5.8); x.stroke(); } }
  });
  return t;
}
// verzinkt staal (frame / montagerails)
function zinkTex(){
  return lsCanvas(128, 512, (x, w, h) => {
    x.fillStyle = '#b3b8bc'; x.fillRect(0, 0, w, h);
    for(let i = 0; i < 900; i++){ const v = 150 + Math.random()*70; x.fillStyle = `rgba(${v},${v + 4},${v + 8},.35)`; x.beginPath(); x.arc(Math.random()*w, Math.random()*h, 2 + Math.random()*7, 0, 7); x.fill(); }
    for(let y = 20; y < h; y += 40){ x.fillStyle = '#3b3f43'; rr(x, w/2 - 8, y, 16, 24, 7); x.fill(); }
  });
}

// ============ INTERACTIE LS: Jean Müller-stroken in-/uitklappen, Tmax XT7 in/uit + veer oppompen ============
const LSKLIK = [], LSANIM = [], LSST = [];
function lsMelding(t, kleur){
  let el = document.getElementById('lsMelding');
  if(!el){ el = document.createElement('div'); el.id = 'lsMelding';
    el.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:40;max-width:620px;padding:9px 14px;font:600 13px/1.35 system-ui,sans-serif;color:#fff;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.25);transition:opacity .4s';
    document.body.appendChild(el); }
  el.innerHTML = t; el.style.background = kleur || '#243038'; el.style.opacity = 1;
  clearTimeout(el._t); el._t = setTimeout(() => el.style.opacity = 0, 4200);
}
function ekipDraw(st){
  const x = st.ekipCtx, w = st.ekipW || 256, h = st.ekipH || 128;
  x.fillStyle = '#050b10'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#0d2a3a'; x.fillRect(0, 0, w, 20); x.fillStyle = '#cfe9f5'; x.font = 'bold 12px Arial'; x.textAlign = 'left'; x.fillText('Ekip Touch  LSI', 8, 14);
  x.textAlign = 'right'; x.fillStyle = st.closed ? '#ff5a5a' : '#5aff8a'; x.fillText(st.closed ? 'CLOSED' : 'OPEN', w - 8, 14);
  const I = st.closed ? [1236, 1251, 1229, 18] : [0, 0, 0, 0];
  const tl = (tx, ty, tw, th, k, v, kl) => { x.fillStyle = kl; x.fillRect(tx, ty, tw, th); x.fillStyle = '#9fd6ea'; x.font = '11px Arial'; x.textAlign = 'left'; x.fillText(k, tx + 6, ty + 14); x.fillStyle = '#ffffff'; x.font = 'bold 17px Arial'; x.textAlign = 'right'; x.fillText(v, tx + tw - 6, ty + th - 8); };
  const cw = (w - 20)/4;
  ['L1', 'L2', 'L3', 'Ne'].forEach((k, i) => tl(4 + i*(cw + 4), 26, cw, 54, k + ' [A]', String(I[i]), '#123a52'));
  tl(4, 86, cw*2 + 4, 54, 'P [kW]', st.closed ? '842' : '0', '#0f4a3e');
  tl(12 + cw*2, 86, cw*2 + 4, 54, 'U12 [V]', st.closed ? '421' : '0', '#0f4a3e');
  st.ekipTex.needsUpdate = true;
}
function lsBijwerken(st){
  const live = st.closed;
  if(st.lever) st.lever.position.y = live ? st.leverY + st.leverDY : st.leverY - st.leverDY;
  if(st.lamp) st.lamp.material.emissiveIntensity = (!live && st.charge >= 1) ? 1.2 : 0;
  st.indO.material.map = live ? st.texI : st.texO; st.indO.material.needsUpdate = true;
  st.veerInd.material.map = st.charge >= 1 ? st.texVeerG : st.texVeerO; st.veerInd.material.needsUpdate = true;
  if(st.ekipCtx) ekipDraw(st);
  if(st.led) st.led.material.emissiveIntensity = 1.2;
  (st.railMats || []).forEach(m => { m.emissive = m.emissive || new THREE.Color(); m.emissive.setHex(0xff5a1a); m.emissiveIntensity = live ? 0.18 : 0; });
  (st.strips || []).forEach(sp => {
    const uit = live && !sp.open;
    sp.leds.forEach(l => { l.material.emissiveIntensity = uit ? 1.4 : 0; l.material.color.setHex(uit ? 0xff3b2f : 0x3a1a18); });
    sp.clips.forEach(c => { c.material.emissiveIntensity = live ? 0.55 : 0; });
  });
  if(st.bord){ st.bord.material.map = live ? st.texLive : st.texDood; st.bord.material.needsUpdate = true; }
}
function lsAnimStap(){
  const t = performance.now()/1000;
  for(const a of LSANIM){
    if(a.type === 'lid'){ a.obj.rotation.x += (a.target() - a.obj.rotation.x)*0.15; }
    if(a.type === 'pomp' && a.t0 >= 0){ const u = (t - a.t0)/0.55; a.obj.rotation.x = u < 1 ? (a.teken ? 1 : -1)*Math.sin(u*Math.PI)*1.1 : 0; if(u >= 1) a.t0 = -1; }
  }
  const pulse = 0.12 + 0.08*Math.sin(t*6);
  for(const st of LSST) if(st.closed) (st.railMats || []).forEach(m => m.emissiveIntensity = pulse);
}
function lsKlik(e){
  if(!LSKLIK.length) return false;
  const r = wrap.getBoundingClientRect();
  const m = new THREE.Vector2(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  const ray = new THREE.Raycaster(); ray.setFromCamera(m, camera);
  const hit = ray.intersectObjects(LSKLIK, true)[0];
  if(!hit) return false;
  let o = hit.object; while(o && !o.userData.klik) o = o.parent;
  if(o){ o.userData.klik(); return true; }
  return false;
}

function buildLS(aux){
  // ============ LS-verdeler Alfen D40H 2000 kVA, naar Fudura 3B-specificaties ============
  // CS AUX: LS2749/420-ABM V20 (20 velden): ABB Emax E4.2N, 3 horizontale faserails, PEN-rail onderin,
  //         2x kWh-meter, Jean Müller NH-lastscheiderstroken op de rails.  TN-C, Icw 48 kA-1s.
  // CS EOS: LS2749/420-AB (8 kabels per fase): ABB Emax E4.2N met kabelvlaggen eronder.
  const zP = 24.45;                                   // montageplaat, voor de stalen scheidingswand (24.7)
  const zB = 23.95;                                   // voorvlak van de rails
  const matCu = new THREE.MeshStandardMaterial({color: 0xc2763d, roughness: 0.32, metalness: 0.95, envMapIntensity: 1.0});
  const matPlaat = new THREE.MeshStandardMaterial({color: 0x8e9196, roughness: 0.55, metalness: 0.5});
  const matPert = new THREE.MeshStandardMaterial({color: 0x8a4a1c, roughness: 0.55, metalness: 0.05});
  const matAcbF = new THREE.MeshStandardMaterial({color: 0x9da1a4, roughness: 0.45, metalness: 0.3});
  const matIso = new THREE.MeshStandardMaterial({color: 0xe9e7df, roughness: 0.6});
  const matJM = new THREE.MeshStandardMaterial({color: 0x111214, roughness: 0.45, metalness: 0.1});
  const sk = 0.0232, X = px => -(px - 510)*sk;   // gespiegeld: aanzicht vanaf de LS-deuren         // maatvoering uit de Alfen-aanzichten (px -> eenheden)
  const top = aux ? 24.0 : 22.2;
  const Yp = py => top - py*sk;
  const face = (w, h, tex, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map: tex, roughness: 0.55, metalness: 0.15, polygonOffset: true, polygonOffsetFactor: -2}));
    m.position.set(x, y, z); m.rotation.y = Math.PI; (meshTarget || scene).add(m); return m; };
  LSTEX.emax = LSTEX.emax || xt7Tex(); LSTEX.zink = LSTEX.zink || zinkTex();
  const AUT = OPT.automaat || 'xt7';
  const AUTNAAM = OPT.autNaam || 'Tmax XT7';
  const MET = OPT.meting || {hoofd: 2, labels: ['Opwekmeter 1', 'Opwekmeter 2'], velden: []};   // standaard (CS AUX): 2 opwekmeters
  const matCT = new THREE.MeshStandardMaterial({color: 0x1d1e20, roughness: 0.6});
  const ctTex = LSTEX.ct = LSTEX.ct || lsCanvas(128, 96, (x, w, h) => { x.fillStyle = '#1d1e20'; x.fillRect(0, 0, w, h); x.fillStyle = '#e9e9e4'; x.fillRect(14, 22, w - 28, 52);
    x.fillStyle = '#111'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('MSTR', w/2, 44); x.font = '12px Arial'; x.fillText('x/5 A kl.0,5s', w/2, 64); });
  const matCTf = new THREE.MeshStandardMaterial({map: ctTex, roughness: 0.6});
  const blk = (x0, x1, y0, y1, z, d, m) => mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), d), m, (x0 + x1)/2, (y0 + y1)/2, z);
  // trapeziumvormige montageplaat (breed boven, smaller richting de kelder)
  { const sh = new THREE.Shape([new THREE.Vector2(X(30), Yp(0)), new THREE.Vector2(X(990), Yp(0)), new THREE.Vector2(X(990), Yp(190)),
      new THREE.Vector2(X(905), Yp(200)), new THREE.Vector2(X(860), Yp(560)), new THREE.Vector2(X(160), Yp(560)), new THREE.Vector2(X(115), Yp(200)), new THREE.Vector2(X(30), Yp(190))]);
    const g = new THREE.ExtrudeGeometry(sh, {depth: 0.12, bevelEnabled: false}); g.translate(0, 0, -0.06);
    mesh(g, matPlaat, 0, 0, zP); }
  // ABB SACE Tmax XT7 M 1600A met Ekip LSI (front naar foto ABB), achter een perspex afscherming
  blk(X(395), X(725), Yp(0), Yp(170), zP - 0.35, 0.5, matAcbF);
  if(!window.XT7IMG){ window.XT7IMG = new Image(); window.XT7TEX = []; window.XT7IMG.onload = () => window.XT7TEX.forEach(t => t.needsUpdate = true); window.XT7IMG.src = 'data:image/jpeg;base64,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'; }
  const xtTex = (u0, v0, u1, v1) => { const t = new THREE.Texture(window.XT7IMG); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    t.repeat.set((u1 - u0)/279, (v1 - v0)/360); t.offset.set(u0/279, 1 - v1/360); if(window.XT7IMG.complete && window.XT7IMG.naturalWidth) t.needsUpdate = true; window.XT7TEX.push(t); return t; };
  const ax0 = X(452), ax1 = X(578), ay0 = Yp(6);
  const AW = Math.abs(ax1 - ax0), AH = AW*360/279, acx = (ax0 + ax1)/2, acy = ay0 - AH/2, ay1 = ay0 - AH;
  mesh(new THREE.BoxGeometry(AW, AH, 1.25), new THREE.MeshStandardMaterial({color: 0x2a2c2f, roughness: 0.6, metalness: 0.1}), acx, acy, zP - 1.0);
  const xtFace = (u0, v0, u1, v1, z, mat) => { const [xa, ya] = [acx - (((u0 + u1)/2)/279 - 0.5)*AW, acy + (0.5 - ((v0 + v1)/2)/360)*AH];
    const m = new THREE.Mesh(new THREE.PlaneGeometry((u1 - u0)/279*AW, (v1 - v0)/360*AH), mat || new THREE.MeshBasicMaterial({map: xtTex(u0, v0, u1, v1), color: 0xd2d2d2}));
    m.position.set(xa, ya, z); m.rotation.y = Math.PI; (meshTarget || scene).add(m); return m; };
  const zA = zP - 1.63;
  xtFace(0, 0, 279, 360, zA);                                                  // volledig front
  // verhoogd bedieningsblok (mechanisme) en trip unit-kap geven diepte
  { const [bx, by] = [acx - ((140/279) - 0.5)*AW, acy + (0.5 - 232/360)*AH];
    mesh(new THREE.BoxGeometry(110/279*AW, 145/360*AH, 0.16), new THREE.MeshStandardMaterial({color: 0x232527, roughness: 0.6}), bx, by, zA - 0.08);
    xtFace(85, 160, 195, 305, zA - 0.165); }
  { const [tx, ty] = [acx - ((140/279) - 0.5)*AW, acy + (0.5 - 92/360)*AH];
    mesh(new THREE.BoxGeometry(200/279*AW, 120/360*AH, 0.14), new THREE.MeshStandardMaterial({color: 0xe3ecf2, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0.2, depthWrite: false}), tx, ty, zA - 0.08); }
  // perspex afscherming over het automaatcompartiment met afstandsbouten
  { const px0 = X(400), px1 = X(720), py0 = Yp(2), py1 = Yp(172);
    mesh(new THREE.BoxGeometry(Math.abs(px1 - px0), Math.abs(py0 - py1), 0.06), new THREE.MeshStandardMaterial({color: 0xe3eef3, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.1, depthWrite: false}), (px0 + px1)/2, (py0 + py1)/2, zP - 2.25);
    for(const fx of [0.03, 0.35, 0.65, 0.97]) for(const fy of [0.05, 0.95]){ const b = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), matBolt, px0 + (px1 - px0)*fx, py0 + (py1 - py0)*fy, zP - 2.29); b.rotation.x = Math.PI/2; } }
  {
    const st = {aux, closed: true, charge: 0, pumps: 0, strips: [], railMats: []}; LSST.push(st); window.LS_LAST = st;
    const zF = zA - 0.17, tgt = meshTarget || scene;
    const P = (u, v) => [acx - (u/279 - 0.5)*AW, acy + (0.5 - v/360)*AH];
    const plane = (u0, v0, u1, v1, tex, dz) => { const [x, y] = P((u0 + u1)/2, (v0 + v1)/2); const m = new THREE.Mesh(new THREE.PlaneGeometry((u1 - u0)/279*AW, (v1 - v0)/360*AH), new THREE.MeshBasicMaterial({map: tex})); m.position.set(x, y, zF - (dz || 0)); m.rotation.y = Math.PI; tgt.add(m); return m; };
    // standaanwijzers zoals op de XT7: geel "CHARGED SPRING OK" / grijs "DISCHARGED", rood "CLOSED" / groen "OPEN"
    st.texVeerG = xtTex(95, 219, 129, 237);
    st.texVeerO = lsCanvas(136, 72, (x, W, H) => { x.fillStyle = '#d9dad5'; x.fillRect(0, 0, W, H); x.fillStyle = '#222'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.fillText('DISCHARGED', W/2, 30); x.fillText('SPRING', W/2, 52); });
    st.texI = xtTex(150, 217, 183, 236);
    st.texO = lsCanvas(132, 76, (x, W, H) => { x.fillStyle = '#1f9e3a'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = 'bold 24px Arial'; x.textAlign = 'center'; x.fillText('OPEN', W/2, 48); });
    st.veerInd = plane(95, 219, 129, 237, st.texVeerG, 0.005);
    st.indO = plane(150, 217, 183, 236, st.texI, 0.005);
    // Ekip LSI power-LED
    { const [lx, ly] = P(234, 38); st.lamp = null; st.led = mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshStandardMaterial({color: 0x163a1d, emissive: 0x3dff6a, emissiveIntensity: 1.2}), lx, ly, zA - 0.03); }
    // drukknoppen Push OFF (rood) en Push ON (groen), met de echte knopfronten
    const knop = (u0, v0, u1, v1, fn) => { const [x, y] = P((u0 + u1)/2, (v0 + v1)/2); const g = new THREE.Group(); g.position.set(x, y, zF); tgt.add(g);
      const w = (u1 - u0)/279*AW, h = (v1 - v0)/360*AH;
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), new THREE.MeshStandardMaterial({color: 0x1d1f21, roughness: 0.5})); c.position.z = -0.05; g.add(c);
      const f2 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: xtTex(u0, v0, u1, v1), color: 0xdadada})); f2.position.z = -0.101; f2.rotation.y = Math.PI; g.add(f2);
      g.userData.klik = () => { g.position.z = zF + 0.06; setTimeout(() => g.position.z = zF, 180); fn(); }; LSKLIK.push(g); };
    const naam = OPT.naam || (aux ? 'CS AUX' : 'CS EOS');
    knop(150, 254, 184, 288, () => {
      if(st.closed) return lsMelding(naam + ': hoofdautomaat staat al <b>IN</b>.');
      if(st.charge < 1) return lsMelding(naam + ': inschakelen niet mogelijk — <b>veer ontspannen</b>. Pomp de veer eerst op met de hendel (' + st.pumps + '/6).', '#a0541a');
      st.closed = true; st.charge = 0; st.pumps = 0; lsBijwerken(st);
      lsMelding(naam + ': ' + AUTNAAM + ' <b>INGESCHAKELD</b> — veer ontspannen, faserails onder spanning' + (aux ? ', Jean Müller-stroken gevoed.' : '.'), '#b3261e');
    });
    knop(95, 254, 129, 288, () => {
      if(!st.closed) return lsMelding(naam + ': hoofdautomaat staat al <b>UIT</b>.');
      st.closed = false; lsBijwerken(st);
      lsMelding(naam + ': ' + AUTNAAM + ' <b>UITGESCHAKELD</b> — rails spanningsloos. Let op: de trafozijde van de automaat blijft onder spanning.', '#1f7a3a');
    });
    // veerspanhendel in de sleuf links van het mechanisme: per klik één slag, 6 slagen = gespannen
    const [hx, hy] = P(63, 244);
    const hendel = new THREE.Group(); hendel.position.set(hx, hy, zA - 0.02); tgt.add(hendel);
    const mH = new THREE.MeshStandardMaterial({color: 0x1c1e21, roughness: 0.6, metalness: 0.2});
    const arm = new THREE.Mesh(new THREE.BoxGeometry(20/279*AW, 80/360*AH, 0.12), mH); arm.position.set(0, 40/360*AH, -0.06); hendel.add(arm);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(24/279*AW, 14/360*AH, 0.2), new THREE.MeshStandardMaterial({color: 0x17181a, roughness: 0.7})); grip.position.set(0, 78/360*AH, -0.12); hendel.add(grip);
    const pomp = {type: 'pomp', obj: hendel, t0: -1, as: 'x', teken: 1}; LSANIM.push(pomp);
    hendel.userData.klik = () => {
      if(st.charge >= 1) return lsMelding(naam + ': veer is al <b>gespannen</b> — de automaat kan worden ingeschakeld.');
      pomp.t0 = performance.now()/1000; st.pumps++; st.charge = st.pumps/6;
      if(st.charge >= 1){ st.charge = 1; lsBijwerken(st); lsMelding(naam + ': veer <b>gespannen</b> (6/6). Druk op Push ON om in te schakelen.', '#1f5f8a'); }
      else lsMelding(naam + ': veer oppompen… slag ' + st.pumps + '/6');
    };
    LSKLIK.push(hendel);
    // ander type hoofdschakelaar (Emax 2 / Compact NS): eigen front voor het XT7-mechanisme, klik = in/uit
    if(AUT !== 'xt7'){
      const tex = AUT === 'ns' ? nsTex(OPT.autTxt) : emax2Tex(OPT.autTxt), asp = AUT === 'ns' ? 640/600 : 720/600;
      const fh = 3.85, fw = fh/asp, fcy = Yp(2) - fh/2;
      const body = new THREE.MeshStandardMaterial({color: 0x2c2f33, roughness: 0.55, metalness: 0.15});
      const kap = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.6), [body, body, body, body, body, new THREE.MeshStandardMaterial({map: tex, roughness: 0.5, metalness: 0.1})]);
      kap.position.set(acx, fcy, zA - 0.3); tgt.add(kap);
      kap.userData.klik = () => {
        st.closed = !st.closed; st.charge = st.closed ? 0 : 1; lsBijwerken(st);
        if(st.closed) lsMelding(naam + ': ' + AUTNAAM + ' <b>INGESCHAKELD</b> — faserails onder spanning' + (aux ? ', Jean Müller-stroken gevoed.' : '.'), '#b3261e');
        else lsMelding(naam + ': ' + AUTNAAM + ' <b>UITGESCHAKELD</b> — rails spanningsloos. Let op: de trafozijde van de automaat blijft onder spanning.', '#1f7a3a');
      };
      LSKLIK.unshift(kap);
    }
  }
  // inschuifframe-zijwangen en verzinkte montagerails rondom de automaat
  for(const xx of [X(392), X(728)]) { const m = mesh(new THREE.BoxGeometry(0.45, Math.abs(Yp(560) - Yp(0)), 0.35), new THREE.MeshStandardMaterial({map: LSTEX.zink, roughness: 0.45, metalness: 0.7}), xx, (Yp(0) + Yp(560))/2, zP - 0.25); }
  if(aux){
    // linksboven: alleen een lege bruine (pertinax) montageplaat
    blk(X(70), X(305), Yp(0), Yp(185), zP - 0.15, 0.2, new THREE.MeshStandardMaterial({color: 0x6b3f22, roughness: 0.55, metalness: 0.02}));
    // 2 kWh-meters met opvolmeterstrook (rechts boven)
    blk(X(735), X(970), Yp(0), Yp(130), zP - 0.15, 0.2, matPert);
    blk(X(735), X(970), Yp(130), Yp(185), zP - 0.2, 0.15, new THREE.MeshStandardMaterial({color: 0xe8c6b8, roughness: 0.6}));
    // 3 horizontale faserails L1/L2/L3 (h.o.h. 185 mm, Jean Müller-raster), op isolatoren
    const railY = [Yp(254), Yp(334), Yp(416)];
    railY.forEach((ry, i) => {
      LSTEX.rail = LSTEX.rail || railTex(Math.abs(X(948) - X(72)));
      const matCuT = new THREE.MeshStandardMaterial({map: LSTEX.rail, roughness: 0.3, metalness: 0.9, envMapIntensity: 1.0}); window.LS_LAST.railMats.push(matCuT);
      mesh(new THREE.BoxGeometry(Math.abs(X(948) - X(72)), 1.2, 0.12), [matCu, matCu, matCu, matCu, matCuT, matCuT], (X(72) + X(948))/2, ry, zB);
      for(const ix of [165, 362, 605, 850]) mesh(new THREE.BoxGeometry(0.45, 0.6, zP - zB - 0.05), matIso, X(ix), ry, (zP + zB)/2);
      { const mb = new THREE.MeshStandardMaterial({color: 0xc7ccd0, roughness: 0.25, metalness: 0.95});
        for(let k = 0; k < 8; k++) for(const dy of [0.25, -0.25]){ const bx = X(375) - k*0.5; const h6 = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 6), mb, bx, ry + dy, zB - 0.11); h6.rotation.x = Math.PI/2; } }
      mesh(new THREE.BoxGeometry(0.7, 0.35, 0.03), matYellow, X(100), ry, zB - 0.08);
      // aansluiting vanaf de automaat
      const rx = X([452, 508, 565][i]);
      mesh(new THREE.BoxGeometry(0.95, Yp(165) - ry + 0.6, 0.1), matCu, rx, (Yp(165) + ry)/2, zB + 0.12);
      for(let k = 0; k < Math.min(MET.hoofd, 2); k++){ const cy = Yp(196 + k*30);
        const ct = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.62, 0.62), [matCT, matCT, matCT, matCT, matCT, matCTf]); ct.position.set(rx, cy, zB + 0.12); (meshTarget || scene).add(ct); }
    });
    // PEN-rail onderin over de volle breedte + verbinding naar het sterpunt van de trafo
    mesh(new THREE.BoxGeometry(Math.abs(X(968) - X(48)), 1.2, 0.12), [matCu, matCu, matCu, matCu, new THREE.MeshStandardMaterial({map: railTex(20), roughness: 0.3, metalness: 0.9}), matCu], (X(48) + X(968))/2, Yp(638), zB);
    mesh(new THREE.BoxGeometry(1.2, 0.3, 0.03), matGnYe, X(90), Yp(638), zB - 0.08);
    // grijze PE-goot links
    blk(X(190), X(200), Yp(190), Yp(540), zB, 0.2, matGrey); blk(X(240), X(300), Yp(495), Yp(555), zB - 0.2, 0.6, matGrey);
    // Jean Müller NH-lastscheiderstroken (zwart, gele etiketten) over de 20 velden, naar foto van een Fudura D40H:
    // Alleen wat gebruikt wordt: 2 x NH2 (veld 5 en 15, YMvKas naar BC1/BC2) en 1 x NH00 (veld 20, naar de meterkast in het betreedbaar station); overige velden blindplaat.
    const matOr = new THREE.MeshStandardMaterial({color: 0xf2c200, roughness: 0.5});
    const matWit = new THREE.MeshStandardMaterial({color: 0xf1f1ec, roughness: 0.55});
    const p0 = (X(72) + X(948))/2, NV = OPT.velden || 20, pitch = (X(948) - X(72))/NV;
    const vx = i => X(72) + pitch*(i + 0.5);
    const strook0 = [Math.round(4*NV/20), Math.round(14*NV/20)];
    const gemeten = (MET.velden || []).map(v => v - 1).filter(i => i >= 0 && i < NV - 1);
    const strook = strook0.concat(gemeten.filter(i => !strook0.includes(i)));
    const variant = i => 'std';
    const y0 = railY[2] - 1.7, y1 = railY[0] + 1.0;
    const yT = y0 - 1.05, hS = y1 - yT;
    const polen = railY.map(ry => (y1 - ry)/hS);
    const JMT = {std: jmStrookTex(polen, 'std'), wit: jmStrookTex(polen, 'wit'), opw: jmStrookTex(polen, 'opw')}; LSTEX.jm = JMT.std;
    const matJMf = new THREE.MeshStandardMaterial({map: LSTEX.jm, roughness: 0.45, metalness: 0.12});
    const st = window.LS_LAST;
    const fT = 1.05/hS;                                   // aandeel klemmendeel onderin de textuur
    const matFuse = new THREE.MeshStandardMaterial({color: 0xe9e7df, roughness: 0.55});
    const matMes = new THREE.MeshStandardMaterial({color: 0xc9ced2, roughness: 0.25, metalness: 0.9});
    // Jean Müller SL2-3X3/3A (NH2, 400 A) als volledig 3D-model (zelfde bibliotheek als de AIO + FUSE kast): veld 5 en 15
    const JMY = {};
    for(const i of strook){
      const sx = vx(i);
      const R = new THREE.Group(); R.scale.setScalar(0.01); R.rotation.y = Math.PI; R.position.set(sx, railY[1], zB); (meshTarget || scene).add(R);   // front naar de LS-deuren (-z)
      const jm = JMLIB.buildStrip({id: 'bol-sl2-' + i, cols: 1, colW: 100, size: 'NH2', ox: 0, title: 'SL2-3X3/3A', rating: '400A · 690V', root: R}); jm.cables.visible = false;
      JMY[i] = railY[1] + (jm.yBolt - 58)/100;
      (window.JMBOL = window.JMBOL || []).push({R, jm});
      const sp = {open: false, lid: jm.pivot, leds: [], clips: [], veld: i + 1}; st.strips.push(sp);
      LSANIM.push({type: 'lid', obj: jm.pivot, target: () => sp.open ? THREE.MathUtils.degToRad(34) : 0});
      jm.group.userData.klik = () => {
        sp.open = !sp.open; lsBijwerken(st);
        if(sp.open) lsMelding('Veld ' + sp.veld + ': Jean Müller-strook <b>uitgeklapt</b> — afgaande kabel spanningsloos.' + (st.closed ? ' <b>Let op:</b> de contactklemmen op de rails staan nog onder spanning!' : ' Rails zijn spanningsloos.'), st.closed ? '#b3261e' : '#1f7a3a');
        else lsMelding('Veld ' + sp.veld + ': strook <b>ingeklapt</b>' + (st.closed ? ' — afgaande groep weer onder spanning.' : ' (rails spanningsloos).'));
      };
      LSKLIK.push(jm.group);
    }
    // afgaande LS-kabels: vanaf de onderaansluiting omlaag de open kelder in en door de afsluitplaat in de LS-sparing naar buiten
    if(aux){
      const gaten = []; for(let n = 0; n < 20; n++) gaten.push([-5.4 + Math.floor(n/2)*1.2, n%2 ? 1.5 : 2.5]);
      const vrij = [...Array(20).keys()].filter(n => ![3, 16, 18].includes(n)); let vi = 0;
      const volg = strook.map(i => ({x: vx(i), enkel: true, r: 0.19, gat: i === strook0[0] ? 3 : i === strook0[1] ? 16 : vrij[vi++ % vrij.length], jmY: JMY[i]}));
      volg.push({x: vx(NV - 1) - Math.abs(pitch)/4, enkel: false, r: 0.13, gat: 18});   // NH00 -> meterkast betreedbaar station
      volg.sort((a, b) => a.x - b.x);
      const zFr = zB - 1.125;
      window.LSAUXSTUB = window.LSAUXSTUB || [];
      volg.forEach((fd, k) => {
        const [hx, hy] = gaten[fd.gat], sx = fd.x;
        const enkel = fd.enkel;
        const aders = enkel ? [-1, 0, 1] : [0];
        aders.forEach(j => {
          const ox = enkel ? j*0.29 : 0, hj = enkel ? j*0.13 : 0;
          const y0c = enkel ? fd.jmY - 0.55 : yT + 0.3, zc = enkel ? zB - 0.61 : zFr - 0.12;      // enkel: vanaf de kabelschoen onder de JM-strook (bout M12)
          const P = [new THREE.Vector3(sx + ox, y0c, zc), new THREE.Vector3(sx + ox, 6.0, zc), new THREE.Vector3(sx*0.75 + hx*0.25 + hj, 3.6, 22.9),
            new THREE.Vector3(hx + hj, hy + 0.2, 22.35), new THREE.Vector3(hx + hj, hy, 21.4), new THREE.Vector3(hx + hj, hy - 0.3, 18.5)];
          const kb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 60, enkel ? 0.11 : fd.r, 8, false), matSheath); (meshTarget || scene).add(kb); if(enkel) window.LSAUXSTUB.push(kb);
        });
      });
    }
    // gemeten groepen: 3 stroomtransformatoren om de afgaande aders + kWh-meters op de pertinaxplaat linksboven
    if(gemeten.length){
      gemeten.forEach(i => { const sx = vx(i);
        for(const j of [-1, 0, 1]){ const ct = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.42, 0.34), [matCT, matCT, matCT, matCT, matCT, matCTf]); ct.position.set(sx + j*0.29, JMY[i] - 1.35, zB - 0.61); (meshTarget || scene).add(ct); }
        const lt = lsCanvas(96, 40, (x, w, h) => { x.fillStyle = '#2f9e44'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = 'bold 22px Arial'; x.textAlign = 'center'; x.fillText('M' + (i + 1), w/2, 29); });
        face(0.55, 0.23, lt, sx, JMY[i] - 1.9, zB - 0.8); });
      const n = gemeten.length, perRij = Math.ceil(n/2), mw = Math.min(0.75, (Math.abs(X(305) - X(70)) - 0.3)/perRij - 0.06), mh = 1.15;
      const din = new THREE.MeshStandardMaterial({color: 0xb9bec2, roughness: 0.35, metalness: 0.8});
      gemeten.forEach((i, k) => { const r = Math.floor(k/perRij), c = k % perRij;
        const mx = X(70) - 0.2 - mw/2 - c*(mw + 0.06), my = Yp(45) - r*(mh + 0.55);
        if(c === 0) mesh(new THREE.BoxGeometry(Math.abs(X(305) - X(70)) - 0.2, 0.35, 0.08), din, (X(70) + X(305))/2, my, zP - 0.3);
        mesh(new THREE.BoxGeometry(mw, mh, 0.6), matIso, mx, my, zP - 0.6);
        const t = lsCanvas(128, 196, (x, w, h) => { x.fillStyle = '#ecece7'; x.fillRect(0, 0, w, h); x.fillStyle = '#1d2a22'; x.fillRect(12, 18, w - 24, 46); x.fillStyle = '#9fe0a0'; x.font = 'bold 22px monospace'; x.textAlign = 'center';
          x.fillText(String(1200 + 731*(i + 3) % 9000).padStart(5, '0'), w/2, 50); x.fillStyle = '#222'; x.font = 'bold 22px Arial'; x.fillText('Veld ' + (i + 1), w/2, 104); x.font = '15px Arial'; x.fillText('kWh  x/5 A', w/2, 132);
          x.fillStyle = '#e22'; x.beginPath(); x.arc(28, 166, 6, 0, 7); x.fill(); });
        face(mw*0.96, mh*0.96, t, mx, my, zP - 0.91); });
    }
    // blindplaten (afdekkappen) op de velden zonder Jean Müller-strook
    { const texBl = lsCanvas(256, 1984, (x, w, h) => {
        let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#151618'); g.addColorStop(0.5, '#2a2d30'); g.addColorStop(1, '#151618');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.strokeStyle = '#3a3e42'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20);
        for(let y = 140; y < h - 140; y += 22){ x.fillStyle = '#1c1e21'; x.fillRect(40, y, w - 80, 10); x.fillStyle = '#34383c'; x.fillRect(40, y + 10, w - 80, 2); }
        for(const yy of [60, h/2, h - 60]){ schroef(x, 40, yy, 10); schroef(x, w - 40, yy, 10); }
        x.fillStyle = '#e36c0a'; rr(x, 88, 22, 80, 28, 5); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 18px Arial'; x.textAlign = 'center'; x.fillText('JM', 128, 43);
      });
      const mBl = new THREE.MeshStandardMaterial({map: texBl, roughness: 0.5, metalness: 0.1});
      for(let i = 0; i < NV - 1; i++){ if(strook.includes(i)) continue; const bw = Math.abs(pitch)*0.95;
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, hS, 0.16), [matJM, matJM, matJM, matJM, matJM, mBl]); m.position.set(vx(i), yT + hS/2, zB - 0.9); (meshTarget || scene).add(m);
        railY.forEach(ry => mesh(new THREE.BoxGeometry(bw*0.7, 0.35, 0.75), matJM, vx(i), ry + 0.75, zB - 0.45)); } }
    // 1 x Jean Müller NH00-strook (halve breedte van de NH2-strook) in veld 20: voeding meterkast betreedbaar station
    { const texN = lsCanvas(128, 1984, (x, w, h) => {
        let g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#111214'); g.addColorStop(0.5, '#26292c'); g.addColorStop(1, '#111214'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.fillStyle = '#e36c0a'; rr(x, 30, 18, 68, 26, 5); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 16px Arial'; x.textAlign = 'center'; x.fillText('NH00', 64, 37);
        for(let p = 0; p < 3; p++){ const y = 170 + p*560;
          x.fillStyle = '#2c3034'; rr(x, 16, y, w - 32, 70, 6); x.fill();
          x.fillStyle = '#aebdc4'; rr(x, 22, y + 110, w - 44, 150, 8); x.fill(); x.fillStyle = '#e9e7df'; x.fillRect(36, y + 130, w - 72, 110);
          x.fillStyle = '#111'; x.font = 'bold 15px Arial'; x.fillText('125A gG', 64, y + 192);
          x.fillStyle = '#f2c200'; x.fillRect(18, y + 300, w - 36, 34); x.fillStyle = '#111'; x.font = 'bold 13px Arial'; x.fillText('JEAN MÜLLER', 64, y + 322); }
        x.fillStyle = '#e8e8e2'; x.fillRect(0, h - 140, w, 140);
      });
      const mN = new THREE.MeshStandardMaterial({map: texN, roughness: 0.45, metalness: 0.1});
      const bw2 = Math.abs(pitch)*0.95/2 - 0.03, zFr = zB - 1.125, hL = y1 - y0;
      { const sb = vx(NV - 1) + Math.abs(pitch)/4, mBl2 = new THREE.MeshStandardMaterial({color: 0x1f2124, roughness: 0.5, metalness: 0.1});
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw2, hS, 0.16), [matJM, matJM, matJM, matJM, matJM, mBl2]); m.position.set(sb, yT + hS/2, zB - 0.9); (meshTarget || scene).add(m);
        railY.forEach(ry => mesh(new THREE.BoxGeometry(bw2*0.7, 0.3, 0.75), matJM, sb, ry + 0.7, zB - 0.45)); }
      for(const dx of [-1]){
        const sx = vx(NV - 1) + dx*Math.abs(pitch)/4;
        mesh(new THREE.BoxGeometry(bw2, hS, 0.45), matJM, sx, yT + hS/2, zB - 0.3);
        railY.forEach(ry => mesh(new THREE.BoxGeometry(bw2*0.7, 0.3, 0.3), matJM, sx, ry + 0.7, zB - 0.02));
        const clips = []; railY.forEach(ry => { const c = mesh(new THREE.BoxGeometry(bw2*0.45, 0.18, 0.12), new THREE.MeshStandardMaterial({color: 0xd08a52, roughness: 0.3, metalness: 0.85, emissive: 0xff5a1a, emissiveIntensity: 0}), sx, ry + 0.4, zB - 0.56); clips.push(c); });
        mesh(new THREE.BoxGeometry(bw2, 1.05, 0.6), matJM, sx, yT + 0.525, zB - 0.825);
        const lid = new THREE.Group(); lid.position.set(sx, y0, zFr); (meshTarget || scene).add(lid);
        const lm = new THREE.Mesh(new THREE.BoxGeometry(bw2, hL, 0.5), [matJM, matJM, matJM, matJM, matJM, mN]); lm.position.set(0, hL/2, 0.25); lid.add(lm);
        const leds = []; railY.forEach(ry => { const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshStandardMaterial({color: 0x3a1a18, emissive: 0xff2a1f, emissiveIntensity: 0})); led.position.set(bw2*0.3, ry - y0 + 0.5, -0.03); lid.add(led); leds.push(led); });
        const sp = {open: false, lid, leds, clips, veld: NV + ' (meterkast betreedbaar station)'}; st.strips.push(sp);
        LSANIM.push({type: 'lid', obj: lid, target: () => sp.open ? -1.15 : 0});
        lid.userData.klik = () => { sp.open = !sp.open; lsBijwerken(st);
          lsMelding('Veld ' + sp.veld + ': NH00-strook <b>' + (sp.open ? 'uitgeklapt' : 'ingeklapt') + '</b>' + (sp.open ? ' — afgaande kabel spanningsloos.' : '.'), sp.open && st.closed ? '#b3261e' : '#243038'); };
        LSKLIK.push(lid);
      } }
    // PEN-rail met boutenrij voor de PEN-aders van alle velden
    // PEN-rail: tapeinden M12 met ring en zeskantmoer (2 rijen), zoals op de foto
    { const matStud = new THREE.MeshStandardMaterial({color: 0xc7ccd0, roughness: 0.25, metalness: 0.95});
      for(let k = 0; k < 38; k++) for(const dy of [0.28, -0.28]){
        const bx = X(66) - k*0.5 - (dy > 0 ? 0 : 0.25), by = Yp(638) + dy;
        const st2 = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), matStud, bx, by, zB - 0.3); st2.rotation.x = Math.PI/2;
        const ring = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), matStud, bx, by, zB - 0.08); ring.rotation.x = Math.PI/2;
        const moer = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 6), matStud, bx, by, zB - 0.15); moer.rotation.x = Math.PI/2; } }
    // DA-/routerkastje op de pertinax linksboven en zwart metercompartiment rechtsboven
    if(MET.hoofd > 0){
      blk(X(735), X(970), Yp(5), Yp(125), zP - 0.6, 0.3, new THREE.MeshStandardMaterial({color: 0x1c1d1f, roughness: 0.6}));
      const nm = Math.min(MET.hoofd, 2);
      for(let k = 0; k < nm; k++){ const mx = nm === 1 ? X(852) : X(785 + k*120); mesh(new THREE.BoxGeometry(1.75, 2.45, 0.7), matIso, mx, Yp(62), zP - 1.1); face(1.7, 2.4, meterTex(k + 1, (MET.labels || [])[k]), mx, Yp(62), zP - 1.47); }
    }
  } else {
    // AB 8-kabel: kabelvlaggen onder de automaat (3 fasen + PEN), max. 8 kabels per fase
    blk(X(395), X(730), Yp(215), Yp(525), zP - 0.1, 0.12, matPlaat);
    blk(X(395), X(730), Yp(205), Yp(222), zP - 0.4, 0.5, matGrey);
    blk(X(395), X(730), Yp(495), Yp(512), zP - 0.4, 0.5, matGrey);
    [-2.6, 0, 2.6, 5.0].forEach((fx, i) => {
      const yb = 14.4;                                  // onderkant vlag = aansluithoogte LS-kabels
      mesh(new THREE.BoxGeometry(0.8, Yp(165) - yb + 0.3, 0.12), matCu, fx, (Yp(165) + yb)/2 + 0.1, zB - 0.3);   // stijgrail
      mesh(new THREE.BoxGeometry(1.7, 1.6, 0.1), matCu, fx, yb + 0.6, zB - 0.42);               // vlag
      for(let k = 0; k < 4; k++){ const bt = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.35, 8), matBolt, fx - 0.66 + k*0.44, yb + 0.35, zB - 0.5); bt.rotation.x = Math.PI/2; }
      if(i === 3) mesh(new THREE.BoxGeometry(1.0, 0.25, 0.03), matGnYe, fx, yb + 1.25, zB - 0.5);
    });
  }
  lsBijwerken(window.LS_LAST);
}


// ============ MS-RUIMTE (stap 4): leeg compartiment aan de MS-kop ============
// In dit project zit hier geen MS-schakelinstallatie; alleen het compartiment.
// ============ EATON XIRIA RMU (3-velds K1 / K2 / T1, 1200 x 1575 x 600 mm incl. frame) in de MS-ruimte (toets K) ============
// overgenomen uit "Xiria compactstation": omhulling, mimic-fronten met omschakelaar/lastschakelaar, kijkvensters,
// kabelcompartimentdeuren en typeplaat. Opgebouwd in meters, geschaald naar modeleenheden (x10).
const XIRIA = [];
function xiriaMimic(name){
  const c = document.createElement('canvas'); c.width = 512; c.height = 300;
  const x = c.getContext('2d'), w = 512, h = 300, state = 'in';
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#dcddd8'); g.addColorStop(1, '#cbccc6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#9a9c97'; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4);
  const sw = true, rail = true;
  x.lineCap = 'square'; x.strokeStyle = '#111'; x.lineWidth = 12;
  x.beginPath(); x.moveTo(24, 34); x.lineTo(w - 24, 34); x.stroke();
  x.lineWidth = 8;
  x.beginPath(); x.moveTo(380, 34); x.lineTo(380, 118); x.stroke();
  x.beginPath(); x.moveTo(250, 150); x.lineTo(380, 150); x.stroke();
  x.beginPath(); x.moveTo(420, 150); x.lineTo(420, 172); x.stroke();
  [44, 30, 16].forEach((l, i) => { x.beginPath(); x.moveTo(420 - l/2, 180 + i*11); x.lineTo(420 + l/2, 180 + i*11); x.lineWidth = 5; x.stroke(); }); x.lineWidth = 8;
  x.fillStyle = '#f4f4f0'; x.fillRect(366, 106, 30, 30); x.strokeStyle = '#111'; x.lineWidth = 3; x.strokeRect(366, 106, 30, 30);
  x.lineWidth = 6; x.beginPath(); x.moveTo(381, 110); x.lineTo(381, 132); x.stroke();
  x.lineWidth = 8; x.beginPath(); x.moveTo(250, 150); x.lineTo(250, 176); x.stroke();
  x.beginPath(); x.moveTo(250, 176); x.lineTo(250, 214); x.stroke();
  x.beginPath(); x.moveTo(250, 214); x.lineTo(250, h - 14); x.stroke();
  if(name[0] === 'V'){ x.fillStyle = '#dcddd8'; x.fillRect(240, 232, 20, 36); x.lineWidth = 4; x.strokeRect(240, 232, 20, 36); }
  x.fillStyle = '#f4f4f0'; x.fillRect(206, 168, 26, 26); x.lineWidth = 3; x.strokeRect(206, 168, 26, 26);
  x.lineWidth = 5; x.beginPath(); x.moveTo(219, 171); x.lineTo(219, 191); x.stroke();
  x.lineWidth = 4; x.beginPath(); x.arc(262, 250, 16, Math.PI*0.6, Math.PI*1.4); x.stroke();
  x.setLineDash([4, 7]); x.beginPath(); x.moveTo(272, 250); x.lineTo(320, 250); x.stroke(); x.setLineDash([]);
  x.fillStyle = '#4b4f52'; x.fillRect(30, 92, 96, 120); x.fillStyle = '#6a6e70'; x.fillRect(40, 104, 76, 76);
  x.fillStyle = '#9ea2a3'; x.beginPath(); x.arc(78, 142, 26, 0, 7); x.fill(); x.strokeStyle = '#2c2f31'; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#d6d7d1'; x.font = 'bold 16px Arial'; x.textAlign = 'center'; x.fillText('O', 78, 148);
  x.fillStyle = '#e8e8e2'; x.fillRect(64, 188, 28, 14); x.fillStyle = '#222'; x.font = '11px Arial'; x.fillText('0/I', 78, 199);
  x.fillStyle = '#f1f1ec'; x.beginPath(); if(x.roundRect) x.roundRect(146, 62, 190, 70, 35); else x.rect(146, 62, 190, 70); x.fill(); x.strokeStyle = '#8c8e89'; x.lineWidth = 3; x.stroke();
  [[182, 97], [300, 97]].forEach(([cx, cy]) => { x.fillStyle = '#3b3f42'; x.beginPath(); x.arc(cx, cy, 24, 0, 7); x.fill(); x.fillStyle = '#0d0e0f'; x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fill(); });
  x.save(); x.translate(241, 97); x.fillStyle = '#151617'; x.fillRect(-11, -30, 22, 60); x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); x.restore();
  x.fillStyle = '#ecece6'; x.fillRect(326, 214, 166, 76); x.strokeStyle = '#888'; x.lineWidth = 2; x.strokeRect(326, 214, 166, 76);
  x.fillStyle = '#222'; x.fillRect(330, 218, 158, 14); x.fillStyle = '#ddd'; x.font = 'bold 10px Arial'; x.textAlign = 'left'; x.fillText('WEGA 1.2', 336, 229);
  x.fillStyle = '#a9b89a'; x.fillRect(334, 238, 96, 46);
  for(let i = 0; i < 3; i++){ const cx = 350 + i*30; x.fillStyle = '#2a2f28'; x.font = '9px Arial'; x.textAlign = 'center'; x.fillText('L' + (i + 1), cx, 247);
    x.beginPath(); x.moveTo(cx, 252); x.lineTo(cx - 7, 264); x.lineTo(cx + 7, 264); x.fill(); x.beginPath(); x.arc(cx, 274, 3.5, 0, 7); x.fill(); }
  for(let i = 0; i < 4; i++){ x.fillStyle = '#111'; x.beginPath(); x.arc(446 + (i%2)*24, 250 + Math.floor(i/2)*22, 8, 0, 7); x.fill(); }
  x.fillStyle = '#c33'; x.beginPath(); x.arc(470, 272, 4, 0, 7); x.fill();
  x.fillStyle = '#111'; x.font = 'bold 18px Arial'; x.textAlign = 'left'; x.fillText(name, 30, 268);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function buildXiria(){
  const FW = 0.4, FH = 1.575, FD = 0.6;
  const rmu = new THREE.Group();
  const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .8, metalness: .05}, o || {}));
  const bx = (w, h, d, m, x, y, z, p) => { const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); g.position.set(x, y, z); (p || rmu).add(g); return g; };
  const panelM = M(0xd6d7d1, {metalness: .25, roughness: .5}), darkM = M(0x2a2f33, {metalness: .3, roughness: .6}), blackM = M(0x161819, {metalness: .2, roughness: .5});
  const ringM = M(0x8f938e, {metalness: .5, roughness: .35}), glassM = new THREE.MeshStandardMaterial({color: 0x1b2226, roughness: .08, metalness: .7});
  const Y = {base: 0.06, doorTop: 0.92, rail: 0.95, blankTop: 1.17, winTop: 1.31, mimTop: 1.555};
  bx(FW*3 + 0.02, FH, FD, panelM, 0, FH/2, 0);
  bx(FW*3 + 0.04, 0.02, FD + 0.02, panelM, 0, FH - 0.01, 0);
  bx(FW*3 + 0.02, Y.base, 0.03, darkM, 0, Y.base/2, FD/2);
  for(const sx of [-1, 1]) for(let i = 0; i < 12; i++){ const b = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .01, 8), ringM); b.rotation.z = Math.PI/2; b.position.set(sx*(FW*1.5 + 0.016), 0.18 + i*0.115, -FD/2 + 0.03); rmu.add(b); }
  ['K1', 'K2', 'V1'].forEach((n, i) => {
    const g = new THREE.Group(); g.position.x = (i - 1)*FW; rmu.add(g);
    const faceM = M(0xffffff, {map: xiriaMimic(n), roughness: .55});
    const mh = Y.mimTop - Y.winTop;
    const mim = new THREE.Mesh(new THREE.BoxGeometry(FW - 0.006, mh, 0.02), [panelM, panelM, panelM, panelM, faceM, panelM]);
    mim.position.set(0, Y.winTop + mh/2, FD/2 + 0.01); g.add(mim);
    bx(FW - 0.006, Y.winTop - Y.rail, 0.02, panelM, 0, (Y.winTop + Y.rail)/2, FD/2 + 0.01, g);
    for(let k = 0; k < 3; k++){ const wx = -0.125 + k*0.125, wy = (Y.winTop + Y.blankTop)/2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 10, 28), ringM); ring.position.set(wx, wy, FD/2 + 0.024); g.add(ring);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(0.042, 28), glassM); gl.position.set(wx, wy, FD/2 + 0.021); g.add(gl); }
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .05, 14), blackM); sock.rotation.x = Math.PI/2;
    sock.position.set(-0.071, Y.winTop + mh*(1 - 97/300), FD/2 + 0.04); g.add(sock);
    bx(FW - 0.006, Y.rail - Y.doorTop, 0.024, M(0xb9bbb5, {metalness: .4, roughness: .4}), 0, (Y.rail + Y.doorTop)/2, FD/2 + 0.012, g);
    bx(0.07, 0.025, 0.03, M(0x9a9d98, {metalness: .6}), 0.03, Y.doorTop + 0.005, FD/2 + 0.03, g);
    bx(FW - 0.012, Y.doorTop - Y.base - 0.012, 0.024, panelM, 0, (Y.doorTop + Y.base)/2, FD/2 + 0.012, g);   // kabelcompartimentdeur
    bx(0.13, 0.018, 0.03, blackM, 0, 0.62, FD/2 + 0.034, g);
  });
  const pt = document.createElement('canvas'); pt.width = 512; pt.height = 128; const px = pt.getContext('2d');
  px.fillStyle = '#b8bcb6'; px.fillRect(0, 0, 512, 128); px.fillStyle = '#111'; px.font = 'bold 30px Arial'; px.fillText('Xiria  Ur 12 kV  Ir 630 A', 16, 40);
  px.font = '26px monospace'; px.fillText('Ik 20 kA-1s  Ima 50 kA', 16, 80); px.fillText('IAC AFLR  E2 M1', 16, 114);
  const plm = new THREE.Mesh(new THREE.PlaneGeometry(.2, .05), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(pt)}));
  plm.position.set(-FW - 0.05, 0.8, FD/2 + 0.026); rmu.add(plm);
  rmu.scale.setScalar(10);                    // meters -> modeleenheden
  return rmu;
}
function plaatsXiria(){
  // lokaal stationsassenstelsel: MS-kop op z = 51.3, vloer MS-ruimte op 6.4 (peil + 40 mm), front naar de MS-deuren
  const g = buildXiria(); g.position.set(0, 6.4, 45.85);
  (meshTarget || scene).add(g); XIRIA.push(g);
}
function toggleXiria(){ XIRIA.forEach(g => g.visible = !g.visible); }

function buildMS(){
  // scheidingswand tussen trafo en MS-ruimte
  mesh(new THREE.BoxGeometry(24.75 - 1.8, 18.0, 0.6), matPlate, 0, H + 9.0, 42.57);
}


// ============ DOORVOERINGEN (stap 5): MS + aarde in de MS-kopsokkel ============
const HSI_X = [-3.35, 0, 3.44];
function buildDoorvoer(aux){
  const dz = 50.35;                // buitenvlak betondeel MS-kop (Diabolo 40H)
  const dy = 2.6;                  // 260 mm boven o.k. betondeel (bij standaard opstelling 340 mm onder peil)
  // 3 Hauff HSI 150 instortframes voor de MS-kabels, h.o.h. 335 en 344 mm (legenda MS4408A845)
  for(const hx of HSI_X){
    mesh(new THREE.BoxGeometry(2.4, 2.4, 0.9), matBlockDark, hx, dy, dz);
    mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.1, 16), matDark, hx, dy, dz).rotation.x = Math.PI/2;
    mesh(new THREE.TorusGeometry(0.82, 0.1, 8, 18), matSteel, hx, dy, dz - 0.45);
    mesh(new THREE.TorusGeometry(0.82, 0.1, 8, 18), matSteel, hx, dy, dz + 0.45);
  }
  // HSI-50 voor de aardelektrode, rechts naast de HSI-150's
  const aeX = 6.4;
  mesh(new THREE.BoxGeometry(1.3, 1.3, 0.9), matBlockDark, aeX, dy, dz);
  mesh(new THREE.CylinderGeometry(0.25, 0.25, 1.1, 12), matDark, aeX, dy, dz).rotation.x = Math.PI/2;
  mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 14), matSteel, aeX, dy, dz - 0.45);
  mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 14), matSteel, aeX, dy, dz + 0.45);
  // aardelektrode: koperen aardstaaf, kop op doorvoerhoogte, de grond in
  const penL = 100;
  mesh(new THREE.CylinderGeometry(0.09, 0.05, penL, 8), matCopper, aeX, dy - penL/2, dz + 3.9);
  for(let sec = 1; sec*15 < penL; sec++){
    mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 8), matBolt, aeX, dy - sec*15, dz + 3.9);
  }
  mesh(new THREE.BoxGeometry(0.4, 0.34, 0.4), matBolt, aeX, dy, dz + 3.9);   // aardklem
  // bij CS AUX: invoerplaat met 2 x 10 doorvoeringen in de LS-kopsokkel (YMvKas naar de containers)
  if(aux){
    // afsluitplaat in de LS-sparing met 2 x 10 kabeldoorvoeringen (YMvKas naar de containers)
    const lz = 21.75;
    mesh(new THREE.BoxGeometry(21.2, 1.9, 0.3), matPlate, 0, 2.0, lz);
    for(let rij = 0; rij < 2; rij++){
      for(let k = 0; k < 10; k++){
        mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10), matDark,
             -5.4 + k*1.2, 2.5 - rij*1.0, lz).rotation.x = Math.PI/2;
      }
    }
  }
  // aardleiding van de elektrode door de HSI-50 het station in en omhoog naar de aardrail
  (function(){
    const A = [
      new THREE.Vector3(aeX, dy, dz + 3.9),
      new THREE.Vector3(aeX, dy, dz),              // door de HSI-50
      new THREE.Vector3(aeX, dy, dz - 1.2),
      new THREE.Vector3(aeX, 5.6, dz - 2.0),       // omhoog het station in
      new THREE.Vector3(aeX, 8.4, dz - 2.6)
    ];
    const cv = new THREE.CatmullRomCurve3(filletPath(A, 1.6, 10), false, 'centripetal');
    (meshTarget || scene).add(new THREE.Mesh(new THREE.TubeGeometry(cv, 90, 0.13, 8, false), matYellow));
    mesh(new THREE.BoxGeometry(0.6, 0.5, 0.5), matBolt, aeX, 8.6, dz - 2.6);   // aansluiting op de aardrail
  })();
}


// ============ CS AUX (Alfen Diabolo 40H) ============
const auxInner = new THREE.Group();
meshTarget = auxInner;
const auxDeur0 = doors.length;
buildDiabolo(OPT.naam || 'CS AUX');
{ // trafo 2500 kVA in het middelste compartiment: wielen op de rails in de olieopvangbak, LS-zijde naar het LS-rek
  const T = buildTrafo2500(); T.position.set(0, 1.45 + 1.0, 33.8); (meshTarget || scene).add(T); window.TRAFO = T;
  // LS-kabels 4 x 6 x 240 mm2 (per fase + PEN) van de vlaggen naar de doorvoer in de stalen scheidingswand
  T.updateMatrix();
  T.userData.lsVlag.forEach((p, i) => { if(i === 3) return; for(let k = 0; k < 6; k++){
    const a = p.clone().applyMatrix4(T.matrix); const dx = (k - 2.5)*0.28;
    const pts = [new THREE.Vector3(a.x + dx*0.3, a.y - 0.4, a.z - 0.1), new THREE.Vector3(a.x + dx*0.3, a.y + 0.6, a.z - 0.5), new THREE.Vector3(a.x*0.6 + dx, 23.2, 27.0), new THREE.Vector3(a.x*0.5 + dx, 23.2, 24.6)];
    (meshTarget || scene).add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.13, 8, false), matSheath)); } });
  mesh(new THREE.BoxGeometry(14, 1.4, 0.7), matBlockDark, 0, 23.2, 25.0);               // kabeldoorvoer in de scheidingswand
  // PEN 6 x 240 mm2 vanaf sterpunt 2N: omlaag langs de trafo, laag door de scheidingswand, onderlangs naar de PEN-rail
  { const a = T.userData.lsVlag[3].clone().applyMatrix4(T.matrix);
    const xr = -(800 - 510)*0.0232, yPen = 24 - 638*0.0232;
    for(let k = 0; k < 6; k++){ const d = (k - 2.5)*0.3;
      const P = [new THREE.Vector3(a.x + d*0.3, a.y - 0.4, a.z - 0.1), new THREE.Vector3(a.x + d*0.3, a.y + 0.5, a.z - 0.6), new THREE.Vector3(a.x + 1.4 + d, a.y - 1.0, 26.6),
        new THREE.Vector3(a.x + 1.4 + d, 6.0, 26.6), new THREE.Vector3(a.x + 1.2 + d, 2.6, 25.8), new THREE.Vector3(a.x + d, 2.2, 23.6),
        new THREE.Vector3(xr + 1.5 + d, 2.2, 23.3), new THREE.Vector3(xr + d*0.5, 4.5, 23.4), new THREE.Vector3(xr + d*0.5, yPen - 0.9, 23.6), new THREE.Vector3(xr + d*0.5, yPen - 0.2, 23.65)];
      (meshTarget || scene).add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 80, 0.13, 8, false), matSheath));
      mesh(new THREE.BoxGeometry(0.22, 0.5, 0.14), new THREE.MeshStandardMaterial({color: 0xc2763d, roughness: 0.3, metalness: 0.9}), xr + d*0.5, yPen, 23.72); }
    mesh(new THREE.BoxGeometry(3.0, 1.0, 0.7), matBlockDark, a.x + 1.4, 2.4, 25.0); }   // lage doorvoer PEN
  // MS-kabels K1 / K2 (3 x 1 x 240 Al XLPE) van buiten via HSI-150 de kabelkelder in en omhoog naar het kabelcompartiment
  { const matMS = new THREE.MeshStandardMaterial({color: 0xb32020, roughness: 0.5, metalness: 0.05});
    [[-4.0, -3.35], [0.0, 0.0]].forEach(([fx, hx]) => [-1, 0, 1].forEach(j => {
      const P = [new THREE.Vector3(hx + j*0.4, 1.2, 58), new THREE.Vector3(hx + j*0.3, 2.6, 53.5), new THREE.Vector3(hx + j*0.25, 2.6, 50.35), new THREE.Vector3(hx + j*0.3, 2.6, 49.0),
        new THREE.Vector3(fx + j*0.9, 2.8, 47.6), new THREE.Vector3(fx + j*0.9, 5.0, 46.6), new THREE.Vector3(fx + j*0.9, 6.6, 46.4), new THREE.Vector3(fx + j*0.9, 9.0, 46.4)];
      (meshTarget || scene).add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 90, 0.2, 10, false), matMS));
      mesh(new THREE.BoxGeometry(0.55, 1.6, 0.9), new THREE.MeshStandardMaterial({color: 0x1d1f21, roughness: 0.55}), fx + j*0.9, 9.6, 46.5); }));
  }
  // MS-kabels 3 x 1 x 240 Al XLPE van de A-conus-hoekstekers naar het kabelcompartiment van veld V1 (Xiria rechts)
  { const matMS = new THREE.MeshStandardMaterial({color: 0xb32020, roughness: 0.5, metalness: 0.05});
    T.userData.msPit.forEach((p, i) => { const a = p.clone().applyMatrix4(T.matrix); const xv = 4.0 + (i - 1)*0.9;
      const P = [new THREE.Vector3(a.x, a.y, a.z), new THREE.Vector3(a.x, a.y, a.z + 1.2), new THREE.Vector3(a.x, a.y - 1.8, 41.3), new THREE.Vector3(a.x, 4.0, 41.5),
        new THREE.Vector3((a.x + xv)/2, 3.4, 43.0), new THREE.Vector3(xv, 4.0, 45.6), new THREE.Vector3(xv, 6.2, 46.4), new THREE.Vector3(xv, 9.0, 46.4)];
      (meshTarget || scene).add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, 'centripetal'), 90, 0.2, 10, false), matMS));
      mesh(new THREE.BoxGeometry(0.55, 1.6, 0.9), new THREE.MeshStandardMaterial({color: 0x1d1f21, roughness: 0.55}), xv, 9.6, 46.5); });   // T-steker op de bus
  }
}
buildLS(OPT.ls !== 'aut');
buildMS();
// ---- vluchtroutes (knop): vanaf de bedieningsruimte voor de LS- en MS-deuren naar buiten, weg van het station ----
window.VLUCHT = [];
{
  const yP = 6.09, groen = 0x0b8a3e;
  const mStrook = new THREE.MeshBasicMaterial({color: groen, transparent: true, opacity: 0.55, depthWrite: false});
  const mPijl = new THREE.MeshBasicMaterial({color: 0xffffff});
  const pijlVorm = new THREE.Shape(); pijlVorm.moveTo(-0.9, -0.35); pijlVorm.lineTo(0, 0.45); pijlVorm.lineTo(0.9, -0.35); pijlVorm.lineTo(0.9, 0.15); pijlVorm.lineTo(0, 0.95); pijlVorm.lineTo(-0.9, 0.15); pijlVorm.closePath();
  const pijlGeo = new THREE.ShapeGeometry(pijlVorm);
  const add = o => { o.visible = false; (meshTarget || scene).add(o); VLUCHT.push(o); return o; };
  function route(x0, z0, x1, z1){
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(2.6, L + 2.6), mStrook); st.rotation.order = 'YXZ'; st.rotation.y = ang; st.rotation.x = -Math.PI/2;
    st.position.set((x0 + x1)/2, yP, (z0 + z1)/2); add(st);
    for(let d = 1.2; d < L; d += 2.2){
      const p = new THREE.Mesh(pijlGeo, mPijl); p.rotation.order = 'YXZ'; p.rotation.y = ang + Math.PI; p.rotation.x = -Math.PI/2;
      p.position.set(x0 + dx*d/L, yP + 0.01, z0 + dz*d/L); add(p);
    }
  }
  const bordTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#0b8a3e'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(6, 6, 244, 116);
    x.fillStyle = '#fff';
    x.beginPath(); x.arc(70, 30, 11, 0, 7); x.fill();                                                   // vluchtend persoon
    x.lineWidth = 10; x.lineCap = 'round'; x.strokeStyle = '#fff';
    x.beginPath(); x.moveTo(62, 46); x.lineTo(52, 76); x.lineTo(30, 100); x.moveTo(52, 76); x.lineTo(72, 92); x.lineTo(70, 116); x.moveTo(60, 52); x.lineTo(38, 62); x.moveTo(60, 52); x.lineTo(82, 66); x.stroke();
    x.lineWidth = 12; x.beginPath(); x.moveTo(120, 64); x.lineTo(222, 64); x.stroke();                 // pijl
    x.beginPath(); x.moveTo(196, 38); x.lineTo(226, 64); x.lineTo(196, 90); x.stroke();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })();
  const bordTexL = bordTex.clone(); bordTexL.wrapS = THREE.RepeatWrapping; bordTexL.repeat.x = -1; bordTexL.needsUpdate = true;
  function bord(x, z, rotY, spiegel){
    const g = new THREE.Group(); g.position.set(x, yP, z); g.rotation.y = rotY;
    const paal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 8), new THREE.MeshStandardMaterial({color: 0x9aa0a5, metalness: 0.6, roughness: 0.4})); paal.position.y = 4.5; g.add(paal);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.5), new THREE.MeshBasicMaterial({map: spiegel ? bordTexL : bordTex})); pl.position.set(0, 8.4, 0.12); g.add(pl);
    const ac = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.5), new THREE.MeshBasicMaterial({map: spiegel ? bordTex : bordTexL})); ac.position.set(0, 8.4, 0.1); ac.rotation.y = Math.PI; g.add(ac);   // achterkant: pijl wijst dezelfde kant op
    add(g);
  }
  const zLS = 20.7, zMS = 51.3;
  // kader vrije ruimte rond het station volgens Alfen MS4408A889 (Diabolo 40H, 2 roosters):
  // station 2336 x 2870, vrij 1850 voor LS en MS, 1100 links / 1110 rechts (roosterzijden) -> 4546 x 6570 = 29,9 m2
  const zF0 = 21.65, zF1 = 50.35, kx0 = -11.68 - 11.0, kx1 = 11.68 + 11.1, kz0 = zF0 - 18.5, kz1 = zF1 + 18.5;
  const mKader = new THREE.LineDashedMaterial({color: 0x0b6e33, dashSize: 1.4, gapSize: 0.7});
  const mKaderFijn = new THREE.LineDashedMaterial({color: 0x0b6e33, dashSize: 0.6, gapSize: 0.5, transparent: true, opacity: 0.8});
  const lijn = (pts, m) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m); l.computeLineDistances(); add(l); };
  const yK = yP + 0.03;
  lijn([new THREE.Vector3(kx0, yK, kz0), new THREE.Vector3(kx1, yK, kz0), new THREE.Vector3(kx1, yK, kz1), new THREE.Vector3(kx0, yK, kz1), new THREE.Vector3(kx0, yK, kz0)], mKader);
  { const vlak = new THREE.Mesh(new THREE.PlaneGeometry(kx1 - kx0, kz1 - kz0), new THREE.MeshBasicMaterial({color: 0x0b8a3e, transparent: true, opacity: 0.08, depthWrite: false}));
    vlak.rotation.x = -Math.PI/2; vlak.position.set((kx0 + kx1)/2, yP - 0.01, (kz0 + kz1)/2); add(vlak); }
  // draaicirkels van de 4 deurbladen (scharnier aan de buitenrand, blad 1090 mm)
  for(const [zd, s] of [[zLS, -1], [zMS, 1]]) for(const sx of [-1, 1]){
    const hx = sx*10.9, R = 10.85, pts = [];
    for(let a = 0; a <= 120; a += 4){ const t = a*Math.PI/180; pts.push(new THREE.Vector3(hx - sx*R*Math.cos(t), yK, zd + s*R*Math.sin(t))); }
    lijn(pts, mKaderFijn);
    lijn([new THREE.Vector3(hx, yK, zd), pts[pts.length - 1]], mKaderFijn);
  }
  // maatlabels op het kader
  const lbl = (txt, x, z, w) => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
    g.font = 'bold 44px Arial'; const tw = Math.min(500, g.measureText(txt).width + 32);
    g.fillStyle = 'rgba(255,255,255,0.92)'; rr(g, (512 - tw)/2, 10, tw, 76, 12); g.fill(); g.strokeStyle = '#0b6e33'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#0b5e2c'; g.textAlign = 'center'; g.fillText(txt, 256, 64);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: t, depthTest: false, transparent: true})); const ww = (w || 6.4)*2.2; sp.scale.set(ww, ww*96/512, 1); sp.position.set(x, yP + 1.5, z); sp.renderOrder = 12; add(sp); };
  lbl('4546', 0, kz1 + 3.0); lbl('6570', kx1 + 6.0, (kz0 + kz1)/2);
  lbl('vrij 1850', kx1 - 4.5, (kz0 + zF0)/2, 5.6); lbl('vrij 1850', kx1 - 4.5, (zF1 + kz1)/2, 5.6);
  lbl('1100', (kx0 - 11.68)/2, kz0 + 3, 4); lbl('1110', (kx1 + 11.68)/2, kz0 + 3, 4);
  lbl('vrije ruimte 29,9 m²', 0, kz0 - 3.0, 8.5);
  // vluchtroutes: vanaf de deuren door de vrije ruimte naar buiten, langs de kopse kant naar beide zijden uit het kader
  for(const [zd, s] of [[zLS, -1], [zMS, 1]]){
    const zv = zd + s*13;                      // voorbij de draaicirkels van de deuren, binnen de vrije ruimte
    route(0, zd + s*1.2, 0, zv);
    route(0, zv, kx1 + 4, zv); route(0, zv, kx0 - 4, zv);
    // bord kijkt naar het station (naar wie vlucht), pijl wijst naar buiten langs de route
    for(const sx of [1, -1]) bord(sx > 0 ? kx1 + 4.5 : kx0 - 4.5, zv + s*2.2, s < 0 ? 0 : Math.PI, (sx > 0) !== (s < 0));
  }
}
// ---- maatvoering (knop): maatlijnen in mm ----
window.MAAT = [];
{
  const mLijn = new THREE.LineBasicMaterial({color: 0x1a4f9c, depthTest: false, transparent: true});
  const labelTex = txt => { const c = document.createElement('canvas'); c.width = 320; c.height = 72; const x = c.getContext('2d');
    x.font = 'bold 40px Arial'; const w = Math.min(310, x.measureText(txt).width + 28);
    x.fillStyle = 'rgba(255,255,255,0.92)'; rr(x, (320 - w)/2, 8, w, 56, 10); x.fill(); x.strokeStyle = '#1a4f9c'; x.lineWidth = 3; x.stroke();
    x.fillStyle = '#123a75'; x.textAlign = 'center'; x.fillText(txt, 160, 50); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function maat(a, b, off, txt, sc){
    const g = new THREE.Group(); const a2 = a.clone().add(off), b2 = b.clone().add(off);
    const dir = b2.clone().sub(a2).normalize(), on = off.clone().normalize(), t = 0.25;
    const lijnen = [[a, a2.clone().add(on.clone().multiplyScalar(0.25))], [b, b2.clone().add(on.clone().multiplyScalar(0.25))], [a2, b2]];
    const tick = d => { const p = on.clone().add(dir).normalize().multiplyScalar(t); return [d.clone().sub(p), d.clone().add(p)]; };
    lijnen.push(tick(a2), tick(b2));
    lijnen.forEach(([p, q]) => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, q]), mLijn); l.renderOrder = 10; g.add(l); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: labelTex(txt), depthTest: false, transparent: true}));
    const k = (sc || 1)*1.35; sp.scale.set(3.2*k, 0.72*k, 1); sp.position.copy(a2.clone().add(b2).multiplyScalar(0.5).add(on.clone().multiplyScalar(0.5*k))); sp.renderOrder = 11; g.add(sp);
    g.visible = false; (meshTarget || scene).add(g); MAAT.push(g); return g;
  }
  let dakTop = 26.0; (window.DAK || []).forEach(m => { const bb = new THREE.Box3().setFromObject(m); if(isFinite(bb.max.y)) dakTop = Math.max(dakTop, bb.max.y); });
  const mm = v => Math.round(v*100/5)*5;
  // station
  maat(V(12.375, dakTop, 20.7), V(12.375, dakTop, 51.3), V(2.4, 0, 0), '3060');
  maat(V(-12.375, dakTop, 51.3), V(12.375, dakTop, 51.3), V(0, 0, 2.4), '2475');
  maat(V(12.375, 6.0, 20.7), V(12.375, dakTop, 20.7), V(2.4, 0, -1.2), mm(dakTop - 6.0) + ' +peil');
  maat(V(12.375, 0.0, 51.3), V(12.375, 6.0, 51.3), V(2.4, 0, 1.2), '600 −peil', 0.8);
  // trafo 2500 kVA (IEO A-6450)
  const tb = new THREE.Box3().setFromObject(window.TRAFO); const tY = tb.min.y, tH = tY + 20.63;
  maat(V(-10.2, tH, 39.78), V(10.2, tH, 39.78), V(0, 1.0, 0), 'trafo 2040', 0.8);
  maat(V(-10.2, tH, 27.82), V(-10.2, tH, 39.78), V(0, 1.0, 0), '1196', 0.8);
  maat(V(10.2, tY, 27.82), V(10.2, tH, 27.82), V(0, 0, -1.2), '2063', 0.8);
  maat(V(10.6, 1.45, 28.45), V(10.6, 1.45, 39.15), V(0, 0.9, 0), 'rails 1070', 0.7);
  // Xiria
  maat(V(-6.0, 22.15, 48.85), V(6.0, 22.15, 48.85), V(0, 1.0, 0), 'Xiria 1200', 0.8);
  maat(V(6.0, 6.4, 48.85), V(6.0, 22.15, 48.85), V(0.9, 0, 0), '1575', 0.8);
  // LS-rek
  maat(V(-10.16, 24.0, 23.0), V(10.16, 24.0, 23.0), V(0, 1.0, 0), 'LS-rek 2030', 0.8);
  // kabelinvoeren t.o.v. peil
  maat(V(-7.0, 2.6, 50.9), V(-7.0, 6.0, 50.9), V(0, 0, 1.2), 'HSI hart 340 −peil', 0.7);
  maat(V(-11.2, 1.0, 21.4), V(-11.2, 3.0, 21.4), V(0, 0, -1.2), 'LS-sparing 300–500 −peil', 0.7);
}
plaatsXiria();
doors.slice(auxDeur0).forEach(d => d.m.rotation.y = d.open);
buildDoorvoer(true);
mesh(new THREE.BoxGeometry(24.75 - 1.8, 23.0, 0.6), matPlate, 0, 12.5, 25.0);   // stalen scheidingswand LS / trafo (IP2XB)
meshTarget = null;
auxInner.position.set(0, 0, -36.0);
const stationAux = new THREE.Group();
stationAux.add(auxInner);
stationAux.rotation.y = Math.PI/2;
stationAux.position.set(0, AUX_DY, 0);
scene.add(stationAux);
const gatVorm = (hw, hd) => { const h = new THREE.Path(); h.moveTo(-hw, -hd); h.lineTo(-hw, hd); h.lineTo(hw, hd); h.lineTo(hw, -hd); h.closePath(); return h; };
{ const sh = new THREE.Shape(); sh.moveTo(-16.1, -13.2); sh.lineTo(16.1, -13.2); sh.lineTo(16.1, 13.2); sh.lineTo(-16.1, 13.2); sh.closePath(); sh.holes.push(gatVorm(15.0, 11.8));
  const g = new THREE.ExtrudeGeometry(sh, {depth: 0.3, bevelEnabled: false}); g.rotateX(-Math.PI/2); const m = new THREE.Mesh(g, matConcreteDark); m.position.y = -0.25; scene.add(m); }   // funderingsplaat rond het betondeel

  return {doors, LSKLIK, lsKlik, lsAnimStap, XIRIA, DAK: window.DAK || [], TRAFODEUR: window.TRAFODEUR || [], MSVLOER: window.MSVLOER, VLUCHT: window.VLUCHT || [], MAAT: window.MAAT || [], TRAFO: window.TRAFO, buildXiria};
};
