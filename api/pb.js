// Doorgeefluik voor het projectmanagement systeem (/projecten/) naar de Supabase-functies pb_*.
// Alleen met de cookie van de Fudura-toegangscode; de servercode voor de database wordt hier afgeleid
// van TEAM_DATA_KEY (Vercel-omgeving), zodat er in de browser geen tweede code nodig is.
const crypto = require('crypto');

const CODE_HASH = 'ce8457d59078a699acb70416f88155a96a906b7b7aad43708402e3a3bcc8a4b4';
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const SESSIE = sha('fudura-sessie:' + CODE_HASH + ':' + (process.env.SESSIE_GEHEIM || ''));
const SB_URL = 'https://mhvooofmvijbumkokaoe.supabase.co';
const SB_KEY = 'sb_publishable_g9cdjL2pPMJRVhp9ROIRNw_SCDI0cDp';
const TOEGESTAAN = new Set(['pb_check', 'pb_list', 'pb_save', 'pb_delete', 'pb_log_list', 'pb_log_add', 'pb_register', 'pb_login', 'pb_me', 'pb_logout', 'pb_names', 'pb_emails']);

function body(req){
  if(req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise(ok => { let s = ''; req.on('data', c => s += c); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch(e) { ok({}); } }); });
}

module.exports = async (req, res) => {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'private, no-store');
  const cookies = (req.headers.cookie || '').split(/;\s*/);
  if(!cookies.includes('fudura_toegang=' + SESSIE)){ res.statusCode = 401; res.end('{"error":"bad"}'); return; }
  if(req.method !== 'POST'){ res.statusCode = 405; res.end('{"error":"method"}'); return; }
  if(!process.env.TEAM_DATA_KEY){ res.statusCode = 503; res.end('{"error":"sleutel ontbreekt"}'); return; }
  const { fn, args } = await body(req);
  if(!TOEGESTAAN.has(fn)){ res.statusCode = 400; res.end('{"error":"onbekend"}'); return; }
  const p_code = sha('pb:' + process.env.TEAM_DATA_KEY);
  try {
    const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: SB_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ ...(args || {}), p_code })
    });
    res.statusCode = r.ok ? 200 : 502;
    res.end(await r.text());
  } catch(e) { res.statusCode = 502; res.end('{"error":"server"}'); }
};
