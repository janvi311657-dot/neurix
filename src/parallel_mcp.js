// Anonymous, free-tier Parallel MCP connector. No key and no paid endpoints.
const net=require('node:net');
const ENDPOINT = 'https://mcp.parallel.ai/mcp';
function isPrivateHost(hostname) {
  const host=String(hostname||'').toLowerCase().replace(/^\[|\]$/g,'').replace(/\.$/,'');
  if(!host||host==='localhost'||host.endsWith('.localhost')||host.endsWith('.local')||host.endsWith('.lan')||host.endsWith('.internal')||host.endsWith('.intranet')||host.endsWith('.corp')||host.endsWith('.private')||host.endsWith('.home')||host.endsWith('.home.arpa')||host.endsWith('.test')||host.endsWith('.invalid')||host.endsWith('.example'))return true;
  const family=net.isIP(host);
  if(family===4){
    const [a,b,c]=host.split('.').map(Number);
    return a===0||a===10||a===127||a>=224||
      (a===100&&b>=64&&b<=127)||(a===169&&b===254)||
      (a===172&&b>=16&&b<=31)||
      (a===192&&(b===168||(b===0&&(c===0||c===2))||(b===88&&c===99)))||
      (a===198&&(b===18||b===19||b===51&&c===100))||
      (a===203&&b===0&&c===113);
  }
  if(family===6){
    const ip=host;
    if(ip.startsWith('::ffff:')||ip==='::'||ip==='::1'||ip.startsWith('fc')||ip.startsWith('fd')||/^fe[89ab]/.test(ip)||ip.startsWith('ff')||ip.startsWith('2001:0:')||ip.startsWith('2001:10:')||ip.startsWith('2001:20:')||ip.startsWith('2001:db8:')||ip.startsWith('2002:')||ip.startsWith('64:ff9b:'))return true;
    const first=parseInt(ip.split(':')[0]||'0',16);
    return !Number.isFinite(first)||(first&0xe000)!==0x2000;
  }
  return !host.includes('.');
}
let nextId = 1;
function parseMessage(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (s.startsWith('event:') || s.startsWith('data:')) {
    const data = s.split(/\r?\n/).filter(x => x.startsWith('data:')).map(x => x.slice(5).trim()).join('\n');
    if (!data) return null;
    try { return JSON.parse(data); } catch { return null; }
  }
  try { return JSON.parse(s); } catch { return null; }
}
async function rpc(method, params, session) {
  const id = nextId++;
  const headers = { 'Content-Type':'application/json', 'Accept':'application/json, text/event-stream', 'MCP-Protocol-Version':'2025-03-26' };
  if (session) headers['Mcp-Session-Id'] = session;
  const response = await fetch(ENDPOINT, { method:'POST', headers, body:JSON.stringify({jsonrpc:'2.0',id,method,params}), signal:AbortSignal.timeout(25000) });
  const sid = response.headers.get('mcp-session-id') || session || null;
  const raw = await response.text();
  if (!response.ok) throw new Error('Parallel MCP HTTP '+response.status+': '+raw.slice(0,500));
  const message = parseMessage(raw);
  if (message?.error) throw new Error(message.error.message || 'Parallel MCP error');
  return { result:message?.result, session:sid, status:response.status };
}
async function notify(method, params, session) {
  const headers = { 'Content-Type':'application/json', 'Accept':'application/json, text/event-stream', 'MCP-Protocol-Version':'2025-03-26' };
  if (session) headers['Mcp-Session-Id'] = session;
  const r = await fetch(ENDPOINT,{method:'POST',headers,body:JSON.stringify({jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(15000)});
  if (!r.ok && r.status !== 202) throw new Error('Parallel MCP notification failed: '+r.status);
}
async function callTool(name, args) {
  const init = await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'NEURIX',version:'0.14'}},null);
  const session = init.session;
  await notify('notifications/initialized',{},session);
  const listed = await rpc('tools/list',{},session);
  const tool = (listed.result?.tools || []).find(t => t.name === name);
  if (!tool) throw new Error('Parallel free tool unavailable: '+name);
  const called = await rpc('tools/call',{name,arguments:args},session);
  if (called.result?.isError) throw new Error((called.result.content || []).map(x=>x.text||'').join('\n') || 'Parallel tool failed.');
  const blocks = called.result?.content || [];
  return blocks.map(x => x.text || '').filter(Boolean).join('\n\n').trim() || JSON.stringify(called.result || {});
}
async function search(objective, queries) {
  const topic = typeof objective === 'string' ? objective.trim().slice(0,1000) : '';
  const q = Array.isArray(queries) ? queries
    .filter(x=>typeof x==='string')
    .map(x=>x.trim().slice(0,300))
    .filter(Boolean)
    .slice(0,5) : [];
  if (!topic || !q.length) throw new Error('Research objective and at least one non-empty search query are required.');
  return callTool('web_search',{objective:topic,search_queries:q});
}
async function fetchPages(urls, objective) {
  if (!Array.isArray(urls) || !urls.length || urls.length>5) throw new Error('Provide 1–5 page URLs.');
  const cleanUrls=urls.map(value=>{
    if(typeof value!=='string'||!value.trim())throw new Error('Each page URL must be a non-empty HTTP or HTTPS URL.');
    let parsed;
    try{parsed=new URL(value.trim())}catch{throw new Error('A page URL is invalid.');}
    if(!['http:','https:'].includes(parsed.protocol)||!parsed.hostname||parsed.username||parsed.password||isPrivateHost(parsed.hostname))
      throw new Error('Only public HTTP or HTTPS page URLs without embedded credentials are allowed.');
    return parsed.toString();
  });
  const task=typeof objective==='string'?objective.trim().slice(0,200):'';
  return callTool('web_fetch',{urls:cleanUrls,objective:task});
}
module.exports = { search, fetchPages };

[executed on device: DESKTOP-FJBG8PK (75789f18-24ae-46b2-9742-713c64310576)]