// Haalt 3DBAG op en stuurt alleen LoD 2.2 door (scheelt ca. 60% data)
module.exports = async (req, res) => {
  const b = String(req.query.bbox || '').split(',').map(Number), o = parseInt(req.query.offset, 10) || 1;
  if (b.length !== 4 || b.some(v => !Number.isFinite(v)) || b[2] - b[0] > 1000 || b[3] - b[1] > 1000 || b[2] <= b[0] || b[3] <= b[1])
    return res.status(400).json({ error: 'ongeldige bbox' });
  try {
    const r = await fetch(`https://api.3dbag.nl/collections/pand/items?bbox=${b.join(',')}&limit=50&offset=${o}`);
    if (!r.ok) return res.status(502).json({ error: '3DBAG ' + r.status });
    const d = await r.json();
    for (const f of d.features || []) for (const c of Object.values(f.CityObjects)) c.geometry = (c.geometry || []).filter(g => g.lod === '2.2');
    res.setHeader('Cache-Control', 's-maxage=604800, max-age=86400');
    res.status(200).json({ features: d.features, metadata: d.metadata, numberMatched: d.numberMatched });
  } catch (e) { res.status(502).json({ error: '3DBAG niet bereikbaar' }); }
};
