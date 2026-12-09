// Interne downloads (achter de Fudura-toegangscode). Bestanden staan versleuteld in private/*.enc
// (AES-256-GCM, sleutel TEAM_DATA_KEY), omdat de repo openbaar is. Aanroep: /werkinstructies/bestand/<id>/
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CODE_HASH = 'ce8457d59078a699acb70416f88155a96a906b7b7aad43708402e3a3bcc8a4b4';
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const SESSIE = sha('fudura-sessie:' + CODE_HASH + ':' + (process.env.SESSIE_GEHEIM || ''));
const BESTANDEN = {
  'blos': { enc: 'blos.enc', naam: 'BLOS_Excel_load_flow_tool_versie_08-08-2026.xlsm', type: 'application/vnd.ms-excel.sheet.macroEnabled.12' },
  'inspectie-nen1010': { enc: 'inspectie-nen1010.enc', naam: 'Fudura template - Inspectierapport eerste inspectie NEN 1010 (concept).docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
};

module.exports = (req, res) => {
  const id = String((req.query && req.query.id) || '').toLowerCase();
  const b = BESTANDEN[id];
  if(!b){ res.statusCode = 404; res.end('Onbekend bestand.'); return; }
  const cookies = (req.headers.cookie || '').split(/;\s*/);
  if(!cookies.includes('fudura_toegang=' + SESSIE)){ res.statusCode = 401; res.end('Geen toegang: log eerst in op de site.'); return; }
  if(!process.env.TEAM_DATA_KEY){ res.statusCode = 503; res.end('Sleutel ontbreekt (TEAM_DATA_KEY in Vercel).'); return; }
  try {
    const key = Buffer.from(process.env.TEAM_DATA_KEY, 'base64');
    const buf = fs.readFileSync(path.join(process.cwd(), 'private', b.enc));
    const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12)); d.setAuthTag(buf.subarray(12, 28));
    const data = Buffer.concat([d.update(buf.subarray(28)), d.final()]);
    res.setHeader('content-type', b.type);
    res.setHeader('content-disposition', 'attachment; filename="' + b.naam.replace(/"/g, '') + '"; filename*=UTF-8\'\'' + encodeURIComponent(b.naam));
    res.setHeader('cache-control', 'private, no-store');
    res.end(data);
  } catch(e) { res.statusCode = 500; res.end('Bestand niet beschikbaar.'); }
};
