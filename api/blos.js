// BLOS Excel load flow tool (Netbeheer Nederland / DNV) voor type B-netcode. Staat versleuteld in private/blos.enc
// (AES-256-GCM, sleutel TEAM_DATA_KEY), omdat de repo openbaar is en de tool niet gedeeld mag worden buiten
// type B-compliance. Alleen downloadbaar met de cookie van de Fudura-toegangscode (zelfde sessie als middleware.js).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CODE_HASH = 'ce8457d59078a699acb70416f88155a96a906b7b7aad43708402e3a3bcc8a4b4';
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const SESSIE = sha('fudura-sessie:' + CODE_HASH + ':' + (process.env.SESSIE_GEHEIM || ''));
const NAAM = 'BLOS_Excel_load_flow_tool_versie_08-08-2026.xlsm';

module.exports = (req, res) => {
  const cookies = (req.headers.cookie || '').split(/;\s*/);
  if(!cookies.includes('fudura_toegang=' + SESSIE)){ res.statusCode = 401; res.end('Geen toegang: log eerst in op de site.'); return; }
  if(!process.env.TEAM_DATA_KEY){ res.statusCode = 503; res.end('Sleutel ontbreekt (TEAM_DATA_KEY in Vercel).'); return; }
  try {
    const key = Buffer.from(process.env.TEAM_DATA_KEY, 'base64');
    const buf = fs.readFileSync(path.join(process.cwd(), 'private', 'blos.enc'));
    const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12)); d.setAuthTag(buf.subarray(12, 28));
    const data = Buffer.concat([d.update(buf.subarray(28)), d.final()]);
    res.setHeader('content-type', 'application/vnd.ms-excel.sheet.macroEnabled.12');
    res.setHeader('content-disposition', 'attachment; filename="' + NAAM + '"');
    res.setHeader('cache-control', 'private, no-store');
    res.end(data);
  } catch(e) { res.statusCode = 500; res.end('Bestand niet beschikbaar.'); }
};
