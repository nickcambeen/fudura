// Feedback uit Puls: altijd opslaan in de database (pb_feedback) en, als TODOIST_TOKEN in de Vercel-omgeving staat,
// ook als taak in Todoist (project Fudura, sectie "7. Verbeteringen Puls"). Alleen met de cookie van de site-toegangscode.
const crypto = require('crypto');
const CODE_HASH = 'ce8457d59078a699acb70416f88155a96a906b7b7aad43708402e3a3bcc8a4b4';
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const SESSIE = sha('fudura-sessie:' + CODE_HASH + ':' + (process.env.SESSIE_GEHEIM || ''));
const SB_URL = 'https://mhvooofmvijbumkokaoe.supabase.co';
const SB_KEY = 'sb_publishable_g9cdjL2pPMJRVhp9ROIRNw_SCDI0cDp';
const TODOIST_PROJECT = '6hw6VRG3qx6cGgrf', TODOIST_SECTION = '6jC6fwwH8WW2Mj6f';

function body(req){
  if(req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise(ok => { let s = ''; req.on('data', c => s += c); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch(e) { ok({}); } }); });
}
const kort = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

module.exports = async (req, res) => {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'private, no-store');
  const cookies = (req.headers.cookie || '').split(/;\s*/);
  if(!cookies.includes('fudura_toegang=' + SESSIE)){ res.statusCode = 401; res.end('{"error":"bad"}'); return; }
  if(req.method !== 'POST'){ res.statusCode = 405; res.end('{"error":"method"}'); return; }
  const b = await body(req);
  const d = { text: kort(b.text, 2000), soort: kort(b.soort, 20), naam: kort(b.naam, 80), rol: kort(b.rol, 40), scherm: kort(b.scherm, 120), project: kort(b.project, 120) };
  if(d.text.length < 3){ res.statusCode = 400; res.end('{"error":"leeg"}'); return; }
  let opgeslagen = false, todoist = false;
  try {
    const p_code = sha('pb:' + (process.env.TEAM_DATA_KEY || ''));
    const r = await fetch(SB_URL + '/rest/v1/rpc/pb_feedback_add', { method: 'POST', headers: { apikey: SB_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_code, p_data: d }) });
    opgeslagen = r.ok && !(await r.json()).error;
  } catch(e) {}
  if(process.env.TODOIST_TOKEN){
    try {
      const r = await fetch('https://api.todoist.com/api/v1/tasks', { method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.TODOIST_TOKEN, 'content-type': 'application/json' },
        body: JSON.stringify({ project_id: TODOIST_PROJECT, section_id: TODOIST_SECTION,
          content: (d.soort ? d.soort + ': ' : '') + kort(d.text, 120),
          description: `${d.text}\n\nVan: ${d.naam || 'onbekend'}${d.rol ? ' (' + d.rol + ')' : ''}\nScherm: ${d.scherm || '-'}${d.project ? '\nProject: ' + d.project : ''}\nVia de feedbackknop in Puls` }) });
      todoist = r.ok;
    } catch(e) {}
  }
  res.statusCode = opgeslagen || todoist ? 200 : 502;
  res.end(JSON.stringify({ ok: opgeslagen || todoist, opgeslagen, todoist }));
};
