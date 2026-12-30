// Bodemgegevens voor de Tracétekenaar: GeoTOP (TNO, blokken van 100 x 100 x 0,5 m) en Bodemloket (Rijkswaterstaat)
const BL = 'https://gis.gdngeoservices.nl/standalone/rest/services/blk_gdn/lks_blk_rd_v1/MapServer/';
const haal = async (u, json) => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(r.status); return json ? r.json() : r.text(); };

async function geotop(b) {
  const i = (v, o, n) => Math.max(0, Math.min(n, Math.floor((v - o) / 100)));
  const t = await haal(`https://www.dinodata.nl/opendap/GeoTOP/geotop.nc.ascii?lithok[${i(b[0], 13600, 2645)}:1:${i(b[2], 13600, 2645)}][${i(b[1], 338500, 2810)}:1:${i(b[3], 338500, 2810)}][0:1:312]`);
  const uit = [];
  for (const m of t.matchAll(/\[lithok\.x=([\d.]+)\]\[lithok\.y=([\d.]+)\],([^\n]*)/g)) {
    const v = m[3].split(',').map(Number); let k = v.length - 1; while (k >= 0 && v[k] === -127) k--;
    if (k < 0) continue; // buiten het model
    uit.push({ x: +m[1], y: +m[2], mv: -50 + (k + 1) * 0.5, l: v.slice(Math.max(0, k - 49), k + 1).reverse() });
  }
  return uit;
}
async function loket(b) {
  const p = 'inSR=28992&outSR=28992&spatialRel=esriSpatialRelIntersects&f=json&geometry=';
  const [d, g] = await Promise.all([
    haal(`${BL}0/query?${p}${b.join(',')}&geometryType=esriGeometryEnvelope&outFields=TYPE_CD,VERVOLG_WBB,STATUSVER,STATUS_OORD,ADMINISTRATOR_NM&returnGeometry=true`, true),
    haal(`${BL}1/query?${p}${(b[0] + b[2]) / 2},${(b[1] + b[3]) / 2}&geometryType=esriGeometryPoint&outFields=AUTHORITY_NM,DOSSIER_BLN,WEBSITE_URL&returnGeometry=false`, true)]);
  if (d.error || g.error) throw Error('bodemloket');
  return { locaties: d.features.map(f => ({ ...f.attributes, rings: f.geometry ? f.geometry.rings : [] })), bron: g.features[0] ? g.features[0].attributes : null };
}
module.exports = async (req, res) => {
  const b = String(req.query.bbox || '').split(',').map(Number);
  if (b.length !== 4 || b.some(v => !Number.isFinite(v)) || b[2] <= b[0] || b[3] <= b[1] || b[2] - b[0] > 1000 || b[3] - b[1] > 1000) return res.status(400).json({ error: 'ongeldige bbox' });
  const [g, l] = await Promise.allSettled([geotop(b), loket(b)]);
  const ok = g.status === 'fulfilled' && l.status === 'fulfilled';
  res.setHeader('Cache-Control', ok ? 's-maxage=86400, max-age=3600' : 'no-store');
  res.status(200).json({ geotop: ok || g.status === 'fulfilled' ? g.value : null, loket: l.status === 'fulfilled' ? l.value : null });
};
