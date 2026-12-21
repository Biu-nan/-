import express from 'express';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const origin = 'http://127.0.0.1:8770';
const api = 'https://www.workbuddy.cn/openapi/v2/';
const prefix = '/api/workbuddy';
const scopes = 'user.localassistant.readable user.localassistant.invokable';
const callback = origin + prefix + '/callback';
const expected = { total:8, delivered:6, pending:2 };
const digest = (s) => createHash('sha256').update(s).digest('hex');
const now = () => new Date().toISOString();

export function installWorkBuddyProbe(app, { directory, env = process.env, request = fetch } = {}) {
  mkdirSync(directory, {recursive:true});
  const db = new DatabaseSync(path.join(directory,'probe.sqlite'));
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS probe (
      slot INTEGER PRIMARY KEY CHECK(slot=1), ticket TEXT NOT NULL, stage TEXT NOT NULL,
      created TEXT NOT NULL, sent TEXT, returned TEXT, account TEXT, msg TEXT, reply TEXT, outcome TEXT
    );`);
  const current = () => db.prepare('SELECT * FROM probe WHERE slot=1').get();
  const configured = Boolean(env.YIKUA_WORKBUDDY_CLIENT_ID && env.YIKUA_WORKBUDDY_CLIENT_SECRET);
  // This setting describes a provider-enforced block on all incremental charges.
  // It must only be set after that restriction has independently been verified.
  const noCharge = env.YIKUA_WORKBUDDY_VERIFIED_NO_CHARGE === '1';
  const budgetControl = noCharge ? 'no-charge' : env.YIKUA_WORKBUDDY_SPEND_CONTROL === 'verified-shared-cny-50-hard-cap' ? 'shared-cap' : null;
  let pendingAuth, session;
  function access() { return session && session.until > Date.now() ? session : null; }
  function status() {
    const row = current();
    return {configured, authorized:Boolean(access()), budgetControl, callback,
      item:row ? {id:row.ticket,stage:row.stage,created:row.created,sent:row.sent,returned:row.returned,
        messageId:row.msg, replyId:row.reply, result:row.outcome ? JSON.parse(row.outcome) : null} : null};
  }
  async function remote(suffix, options = {}) {
    const r = await request(api+suffix,{...options,redirect:'error',signal:AbortSignal.timeout(12000)});
    if (!r.ok) throw new Error('REMOTE_ERROR');
    const body = await r.json();
    if (body.code !== undefined && body.code !== 0) throw new Error('REMOTE_ERROR');
    return body.data ?? body;
  }
  function prompt(ticket) {
    return '一跨双向通信测试。以下为合成数据。仅作答，不使用任何工具。8 笔待履约订单中有 6 笔取得交运凭证。请计算交运和未结数量，仅回复一行 JSON，字段为 ticket、total、delivered、pending。ticket 原样使用 '+ticket+'。';
  }
  const router = express.Router();
  router.use((req,res,next) => {
    res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
    if (req.method === 'POST' && (req.get('Origin') !== origin || !req.is('application/json')))
      return res.sendStatus(403);
    next();
  });
  router.use(express.json({limit:512}));
  router.get('/status',(_req,res)=>res.json(status()));
  router.get('/authorize',(_req,res)=>{
    if (!configured) return res.status(409).json({error:'CONFIG_REQUIRED'});
    const nonce = randomBytes(32).toString('hex');
    pendingAuth = {nonce,until:Date.now()+600000};
    res.cookie('wb_probe_state',nonce,{httpOnly:true,sameSite:'lax',path:prefix+'/callback',maxAge:600000});
    const query = new URLSearchParams({response_type:'code',client_id:env.YIKUA_WORKBUDDY_CLIENT_ID,
      redirect_uri:callback,scope:scopes,state:nonce});
    res.redirect(api+'authorize?'+query);
  });
  router.get('/callback',async(req,res)=>{
    const saved=pendingAuth;
    const cookie = (req.get('Cookie') ?? '').split(';').map(x=>x.trim()).find(x=>x.startsWith('wb_probe_state='));
    if (!saved || saved.until<Date.now() || req.query.state!==saved.nonce || cookie!=='wb_probe_state='+saved.nonce)
      return res.status(403).send('授权状态无效，请从一跨重新授权。');
    pendingAuth=null;
    res.clearCookie('wb_probe_state',{path:prefix+'/callback',httpOnly:true,sameSite:'lax'});
    if (typeof req.query.code!=='string' || !req.query.code) return res.redirect('/index.html#workbuddy-bridge');
    try {
      const token=await remote('token',{method:'POST',body:new URLSearchParams({grant_type:'authorization_code',
        code:req.query.code,redirect_uri:callback,client_id:env.YIKUA_WORKBUDDY_CLIENT_ID,client_secret:env.YIKUA_WORKBUDDY_CLIENT_SECRET})});
      if (typeof token.access_token!=='string' || !token.open_id || !(Number(token.expires_in)>0)
        || !scopes.split(' ').every(s=>String(token.scope).split(' ').includes(s))) throw new Error('INVALID_AUTH');
      session={headers:{Authorization:'Bearer '+token.access_token},account:digest(token.open_id),until:Date.now()+Number(token.expires_in)*1000};
      res.redirect('/index.html#workbuddy-bridge');
    } catch {res.status(502).send('未取得本地助理所需授权。请返回一跨核对应用配置及权限。');}
  });
  router.post('/prepare',(req,res)=>{
    if (Object.keys(req.body??{}).length) return res.sendStatus(400);
    db.prepare("INSERT OR IGNORE INTO probe(slot,ticket,stage,created) VALUES(1,?,'prepared',?)").run(randomUUID(),now());
    res.json(status());
  });
  router.post('/send',async(req,res)=>{
    const row=current(), auth=access();
    if (!auth || !budgetControl) return res.status(409).json({error:!auth?'AUTH_REQUIRED':'BUDGET_UNVERIFIED'});
    if (!row || row.ticket!==req.body?.id) return res.sendStatus(409);
    if (row.stage!=='prepared') return res.json(status());
    try {
      const check=await remote('localassistant',{headers:auth.headers});
      if (check.online!==true) return res.status(409).json({error:'OFFLINE'});
    } catch {return res.status(502).json({error:'STATUS_UNAVAILABLE'});}
    // Reserve before the HTTP send. An uncertain result is never automatically resent.
    const reserved=db.prepare("UPDATE probe SET stage='unconfirmed',account=? WHERE slot=1 AND stage='prepared'").run(auth.account);
    if (!reserved.changes) return res.json(status());
    try {
      const ack=await remote('localassistant/message',{method:'POST',headers:{...auth.headers,'Content-Type':'application/json'},
        body:JSON.stringify({msg_type:'text',content:prompt(row.ticket)})});
      if (typeof ack.message_id!=='string' || !ack.message_id) throw new Error('UNKNOWN');
      db.prepare("UPDATE probe SET stage='accepted',msg=?,sent=? WHERE slot=1").run(ack.message_id,now());
    } catch {return res.status(502).json({error:'DELIVERY_UNKNOWN'});}
    res.json(status());
  });
  router.post('/sync',async(req,res)=>{
    const row=current(), auth=access();
    if (!row || row.ticket!==req.body?.id || !auth || row.account!==auth.account) return res.sendStatus(409);
    if (!['accepted','unconfirmed'].includes(row.stage)) return res.json(status());
    try {
      // Recover a lost send acknowledgement only from the exact original user message.
      let cursor=row.msg;
      if (!cursor) {
        const history=await remote('localassistant/message?limit=100&offset=0',{headers:auth.headers});
        const original=history.messages.find(m=>m.role==='user' && m.msg_type==='text' && m.content?.length===1 && m.content[0]===prompt(row.ticket));
        if (!original?.message_id) return res.json(status());
        cursor=original.message_id;
        db.prepare("UPDATE probe SET stage='accepted',msg=?,sent=? WHERE slot=1 AND stage='unconfirmed'").run(cursor,now());
      }
      const stream=await remote('localassistant/message?message_id='+encodeURIComponent(cursor),{headers:auth.headers});
      for (const m of stream.messages) {
        if (m.role!=='assistant' || m.msg_type!=='text' || !m.message_id || !Array.isArray(m.content)) continue;
        let answer;
        try {answer=JSON.parse(m.content.join('').trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi,''));} catch {continue;}
        if (answer?.ticket!==row.ticket || !Object.entries(expected).every(([k,v])=>answer[k]===v)) continue;
        const outcome={total:answer.total,delivered:answer.delivered,pending:answer.pending};
        db.prepare("UPDATE probe SET stage='returned',reply=?,returned=?,outcome=? WHERE slot=1 AND stage='accepted'")
          .run(m.message_id,now(),JSON.stringify(outcome));
        break;
      }
      res.json(status());
    } catch {res.status(502).json({error:'READBACK_UNAVAILABLE'});}
  });
  app.use(prefix,router);
  return {close:()=>db.close()};
}

