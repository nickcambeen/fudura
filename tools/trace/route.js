// Zoekt een kabeltracé tussen A en B: A* op een raster dat met de bebouwing meedraait, met kosten per soort ondergrond.
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
/* soort ondergrond en kostenfactor per meter, uit de BGT */
export function ondergrond(c, p) {
  const f = String(p.functie || '').toLowerCase(), v = `${p.fysiek_voorkomen || p.type || ''} ${p.plus_fysiek_voorkomen || ''}`.toLowerCase(), asf = /asfalt|beton(?!straat)|gesloten/.test(v) && !/open verharding/.test(v), hard = asf ? 5 : /open verharding/.test(v) ? 1.5 : /half|onverhard|zand/.test(v) ? 1.15 : 1.6;
  if (c === 'waterdeel') return ['Water', 30]; if (c === 'ondersteunendwaterdeel') return ['Oever', 4];
  if (c === 'overigbouwwerk' || c === 'kunstwerkdeel_vlak') return ['Bouwwerk', 14];
  if (c === 'wegdeel') return /spoor/.test(f) ? ['Spoor', 45] : /rijbaan|ov-baan|vliegverkeer|overweg/.test(f) ? ['Rijbaan', asf ? 9 : 5] : /fiets|ruiter/.test(f) ? ['Fietspad', hard + .3] : /parkeer/.test(f) ? ['Parkeervak', hard + .2] : ['Trottoir of inrit', hard];
  if (c === 'ondersteunendwegdeel') return /groen/.test(v) ? ['Berm', 1] : ['Verharding langs weg', 1.6];
  if (c === 'onbegroeidterreindeel') return /erf/.test(v) ? ['Erf', 1.4] : hard > 1.2 ? ['Terreinverharding', hard] : ['Onverhard', 1];
  if (c === 'begroeidterreindeel') return /bos|houtwal|struik|heide/.test(v) ? ['Bos of struiken', 2.6] : ['Gras of groen', 1];
  return null;
}
const VOLG = ['begroeidterreindeel', 'onbegroeidterreindeel', 'ondersteunendwaterdeel', 'ondersteunendwegdeel', 'wegdeel', 'waterdeel', 'kunstwerkdeel_vlak', 'overigbouwwerk'];
export const sorteer = v => v.map(x => ({ ...x, o: ondergrond(x.c, x.p) })).filter(x => x.o).sort((a, b) => VOLG.indexOf(a.c) - VOLG.indexOf(b.c));
const inR = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const inV = (v, x, y) => x >= v.bb[0] && x <= v.bb[2] && y >= v.bb[1] && y <= v.bb[3] && v.rings.reduce((c, r) => inR(r, x, y) ? !c : c, false);

/* i: {A,B:[x,y], vlak, bag, assets:[ring], vrij:[ring], lijn:[{p,r,k}], bodem, per, wens, straal} */
export function zoekTrace(i) {
  const { A, B, wens = 'slim' } = i, d = Math.hypot(B[0] - A[0], B[1] - A[1]); if (d < .5) return null;
  /* rasterrichting: langste gevel in de buurt, anders A naar B */
  let hoek = Math.atan2(B[1] - A[1], B[0] - A[0]), bl = 4; const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  for (const b of i.bag) { if (b.bb[0] > M[0] + d || b.bb[2] < M[0] - d || b.bb[1] > M[1] + d || b.bb[3] < M[1] - d) continue; const r = b.rings[0]; r.forEach((p, k) => { const q = r[(k + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L > bl) { bl = L; hoek = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); }
  const cs = Math.cos(hoek), sn = Math.sin(hoek), naar = p => { const x = p[0] - A[0], y = p[1] - A[1]; return [x * cs + y * sn, -x * sn + y * cs]; }, terug = p => [A[0] + p[0] * cs - p[1] * sn, A[1] + p[0] * sn + p[1] * cs];
  const b = naar(B), m = Math.min(90, Math.max(22, d * .45)), x0 = Math.min(0, b[0]) - m, y0 = Math.min(0, b[1]) - m, BW = Math.abs(b[0]) + 2 * m, BH = Math.abs(b[1]) + 2 * m, c = Math.max(.4, Math.sqrt(BW * BH / 110000)), W = Math.ceil(BW / c), H = Math.ceil(BH / c), N = W * H;
  const K = new Float32Array(N).fill(1.5), dicht = new Uint8Array(N), ei = i.bag.filter(v => inV(v, ...A) || inV(v, ...B));
  const vul = (rings, f) => { const R = rings.map(r => r.map(p => { const q = naar(p); return [(q[0] - x0) / c, (q[1] - y0) / c]; })); let lo = 1e9, hi = -1e9; for (const r of R) for (const p of r) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } for (let y = Math.max(0, Math.floor(lo)); y < Math.min(H, hi + 1); y++) { const X = [], yy = y + .5; for (const r of R) for (let k = 0, j = r.length - 1; k < r.length; j = k++) if ((r[k][1] > yy) !== (r[j][1] > yy)) X.push(r[k][0] + (yy - r[k][1]) * (r[j][0] - r[k][0]) / (r[j][1] - r[k][1])); X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) for (let x = Math.max(0, Math.ceil(X[k] - .5)); x < Math.min(W, X[k + 1] - .5 + 1e-9); x++) f(y * W + x); } };
  const stempel = (p, r, f) => { const R = r / c, gezien = new Set(); for (let k = 1; k < p.length; k++) { const u = naar(p[k - 1]), v = naar(p[k]), L = Math.hypot(v[0] - u[0], v[1] - u[1]), n = Math.max(1, Math.ceil(L / c)); for (let j = 0; j <= n; j++) { const X = (u[0] + (v[0] - u[0]) * j / n - x0) / c, Y = (u[1] + (v[1] - u[1]) * j / n - y0) / c; if (X < -R || Y < -R || X > W + R || Y > H + R) continue; for (let y = Math.max(0, Math.floor(Y - R)); y <= Math.min(H - 1, Y + R); y++) for (let x = Math.max(0, Math.floor(X - R)); x <= Math.min(W - 1, X + R); x++) if (Math.hypot(x + .5 - X, y + .5 - Y) <= R + .3) gezien.add(y * W + x); } } gezien.forEach(f); };
  const macht = wens === 'kort' ? .3 : 1, extra = (w, naam) => Math.pow(w, macht) * (wens === 'groen' && w > 1.3 && !/Water|Bos/.test(naam) ? 2 : 1);
  for (const v of i.vlak) vul(v.rings, k => { K[k] = extra(v.o[1], v.o[0]); });
  const eigen = i.per.filter(v => inV(v, ...A) || inV(v, ...B)); const marge = i.marge || 0, bij = p => Math.min(Math.hypot(p[0] - A[0], p[1] - A[1]), Math.hypot(p[0] - B[0], p[1] - B[1]));
  /* erfgrens is hard: alleen de percelen waar A en B op liggen */
  if (eigen.length) { const bin = new Uint8Array(N); for (const v of eigen) vul(v.rings, k => { bin[k] = 1; }); for (let k = 0; k < N; k++) if (!bin[k]) dicht[k] = 1; if (marge && eigen.length === 1) for (const r of eigen[0].rings) stempel([...r, r[0]], marge, k => { dicht[k] = 1; }); }
  for (const v of i.bodem) vul(v.rings, k => { K[k] *= 2; });
  for (const r of i.vrij) vul([r], k => { K[k] *= 1.6; });
  for (const l of i.lijn) if (!l.eigen) stempel(l.p, l.r, k => { K[k] += l.k; });
  /* eigen kabels: ernaast in dezelfde sleuf is goedkoop, eroverheen duur */
  { const band = new Set(), kern = new Set(); for (const l of i.lijn) if (l.eigen) { stempel(l.p, l.r + marge + .9, k => band.add(k)); stempel(l.p, l.r + marge + .1, k => kern.add(k)); } for (const k of band) { const q = terug([x0 + (k % W + .5) * c, y0 + (((k / W) | 0) + .5) * c]), d = bij(q); if (d < 1.2) continue; if (kern.has(k)) K[k] += 60; else K[k] *= .75; } }
  for (const r of i.zelf || []) vul([r], k => { K[k] = Math.max(K[k], 14); });
  for (const v of i.bag) { const e = ei.includes(v); for (const r of v.rings) stempel([...r, r[0]], .6, k => { if (!dicht[k]) K[k] *= e ? 1 : 2; }); vul(v.rings, k => { if (e) K[k] = Math.max(K[k], 9); else dicht[k] = 1; }); }
  for (const r of i.assets) { vul([r], k => { dicht[k] = 1; }); stempel([...r, r[0]], .25 + marge, k => { dicht[k] = 1; }); }
  const cel = p => { const q = naar(p); return Math.min(H - 1, Math.max(0, Math.floor((q[1] - y0) / c))) * W + Math.min(W - 1, Math.max(0, Math.floor((q[0] - x0) / c))); }, s = cel(A), e = cel(B), ex = e % W, ey = (e / W) | 0; dicht[s] = dicht[e] = 0;
  /* open maken rond begin en eind als een ander object er vlak naast staat */
  let kl = 1e9; for (let k = 0; k < N; k++) if (!dicht[k] && K[k] < kl) kl = K[k];
  const G = new Float32Array(N * 8).fill(Infinity), V = new Int32Array(N * 8).fill(-1), Q = [], F = [], duw = (n, f) => { let j = Q.length; Q.push(n); F.push(f); while (j) { const p = (j - 1) >> 1; if (F[p] <= f) break; Q[j] = Q[p]; F[j] = F[p]; j = p; } Q[j] = n; F[j] = f; }, pak = () => { const r = Q[0], n = Q.pop(), f = F.pop(); if (Q.length) { let j = 0; for (;;) { let k = 2 * j + 1; if (k >= Q.length) break; if (k + 1 < Q.length && F[k + 1] < F[k]) k++; if (F[k] >= f) break; Q[j] = Q[k]; F[j] = F[k]; j = k; } Q[j] = n; F[j] = f; } return r; };
  const h = k => { const x = Math.abs(k % W - ex), y = Math.abs(((k / W) | 0) - ey); return (Math.max(x, y) + .4142 * Math.min(x, y)) * c * kl; }, af = new Uint8Array(N * 8), bocht = [0, 1.6, 2.6, 9, 40];
  for (let r = 0; r < 8; r++) { G[s * 8 + r] = 0; duw(s * 8 + r, h(s)); }
  let eind = -1; while (Q.length) { const n = pak(); if (af[n]) continue; af[n] = 1; const k = n >> 3, r = n & 7; if (k === e) { eind = n; break; } const x = k % W, y = (k / W) | 0; for (let q = 0; q < 8; q++) { let t = Math.abs(q - r); t = Math.min(t, 8 - t); if (t > 3) continue; const X = x + D8[q][0], Y = y + D8[q][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const z = Y * W + X; if (dicht[z] || (q & 1 && (dicht[y * W + X] || dicht[Y * W + x]))) continue; const w = G[n] + (q & 1 ? 1.4142 : 1) * c * (K[k] + K[z]) / 2 + (k === s ? 0 : bocht[t]), o = z * 8 + q; if (w < G[o]) { G[o] = w; V[o] = n; duw(o, w + h(z)); } } }
  if (eind < 0) return null;
  let P = []; for (let n = eind; n >= 0; n = V[n]) { const k = n >> 3; if (!P.length || P.at(-1)[2] !== k) P.push([x0 + (k % W + .5) * c, y0 + (((k / W) | 0) + .5) * c, k]); } P.reverse(); P[0] = [0, 0]; P[P.length - 1] = b;
  const kost = (u, v) => { const L = Math.hypot(v[0] - u[0], v[1] - u[1]), n = Math.max(1, Math.ceil(L / c * 1.5)); let t = 0; for (let j = 0; j <= n; j++) { const X = Math.floor((u[0] + (v[0] - u[0]) * j / n - x0) / c), Y = Math.floor((u[1] + (v[1] - u[1]) * j / n - y0) / c); if (X < 0 || Y < 0 || X >= W || Y >= H) return Infinity; const k = Y * W + X; if (dicht[k]) return Infinity; t += K[k]; } return t / (n + 1) * L; };
  /* eerst rechte stukken samenvoegen, dan bochten weghalen die niets opleveren */
  let R = [P[0]]; for (let k = 1; k < P.length - 1; k++) { const p = R.at(-1), q = P[k], z = P[k + 1]; if (Math.abs((q[0] - p[0]) * (z[1] - q[1]) - (q[1] - p[1]) * (z[0] - q[0])) > 1e-6 * c) R.push(q); } R.push(P.at(-1));
  const min = Math.max(1, 2.2 * (i.straal || 0)); for (let ronde = 0; ronde < 6; ronde++) { let weg = false; for (let k = 1; k < R.length - 1; k++) { const oud = kost(R[k - 1], R[k]) + kost(R[k], R[k + 1]), nw = kost(R[k - 1], R[k + 1]), kort = Math.min(Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]), Math.hypot(R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1])) < min; if (nw <= oud * (kort ? 1.12 : 1.015) + (kort ? 3 : 1)) { R.splice(k, 1); k--; weg = true; } } if (!weg) break; }
  /* te korte stukken tussen twee bochten: buren doortrekken tot hun snijpunt, zodat de buigradius past */
  const len = (u, v) => Math.hypot(v[0] - u[0], v[1] - u[1]); for (let k = 1; k + 2 < R.length; k++) { const [a, p, q, z] = R.slice(k - 1, k + 3); if (len(p, q) > min) continue; const d1 = [p[0] - a[0], p[1] - a[1]], d2 = [z[0] - q[0], z[1] - q[1]], n = d1[0] * d2[1] - d1[1] * d2[0]; if (Math.abs(n) < 1e-6) continue; const t = ((q[0] - a[0]) * d2[1] - (q[1] - a[1]) * d2[0]) / n, u = ((q[0] - a[0]) * d1[1] - (q[1] - a[1]) * d1[0]) / n; if (t < 1 || u > 0 || (t - 1) * len(a, p) > 3) continue; const x = [a[0] + t * d1[0], a[1] + t * d1[1]], oud = kost(a, p) + kost(p, q) + kost(q, z), nw = kost(a, x) + kost(x, z); if (nw < oud * 1.35 + 5) { R.splice(k, 2, x); k = Math.max(0, k - 2); } }
  return { pts: R.map(terug), cel: c };
}
