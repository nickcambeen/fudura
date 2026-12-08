// Teamoverzicht engineering (namen, rol, cluster, vaardigheden): staat versleuteld in private/team.enc (AES-256-GCM),
// zodat er geen namen in de openbare repo staan. Sleutel alleen in de Vercel-omgevingsvariabele TEAM_DATA_KEY.
// Alleen met de cookie van de Fudura-toegangscode (zelfde sessie als middleware.js).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CODE_HASH = 'ce8457d59078a699acb70416f88155a96a906b7b7aad43708402e3a3bcc8a4b4';
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const SESSIE = sha('fudura-sessie:' + CODE_HASH + ':' + (process.env.SESSIE_GEHEIM || ''));

let DATA = null;
function laad(){
  if(DATA) return DATA;
  const key = Buffer.from(process.env.TEAM_DATA_KEY || '', 'base64');
  const buf = fs.readFileSync(path.join(process.cwd(), 'private', 'team.enc'));
  const iv = buf.subarray(0, 12), tag = buf.subarray(12, 28), enc = buf.subarray(28);
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(tag);
  DATA = Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  return DATA;
}

module.exports = (req, res) => {
  const cookies = (req.headers.cookie || '').split(/;\s*/);
  if(!cookies.includes('fudura_toegang=' + SESSIE)){ res.statusCode = 401; res.end('{"fout":"geen toegang"}'); return; }
  if(!process.env.TEAM_DATA_KEY){ res.statusCode = 503; res.end('{"fout":"sleutel ontbreekt"}'); return; }
  try {
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'private, no-store');
    res.end(laad());
  } catch(e) { res.statusCode = 500; res.end('{"fout":"data niet beschikbaar"}'); }
};
