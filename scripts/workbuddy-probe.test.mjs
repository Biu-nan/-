import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import express from 'express';
import {installWorkBuddyProbe} from './workbuddy-probe.mjs';

async function fixture(t, {lost=false, free=true}={}) {
  const directory=await mkdtemp(path.join(tmpdir(),'yikua-wb-test-'));
  const app=express();
  const state={sends:0,online:true,original:null,messages:[]};
  const env={YIKUA_WORKBUDDY_CLIENT_ID:'fixture',YIKUA_WORKBUDDY_CLIENT_SECRET:'test-only',YIKUA_WORKBUDDY_VERIFIED_NO_CHARGE:free?'1':'0'};
  async function request(raw,options) {
    const url=new URL(raw);
    assert.equal(url.origin,'https://www.workbuddy.cn');
    if (url.pathname.endsWith('/token')) return Response.json({scope:'user.localassistant.readable user.localassistant.invokable',access_token:'fixture-token',expires_in:300,open_id:'fixture-user'});
    if (url.pathname.endsWith('/localassistant')) return Response.json({code:0,data:{online:state.online}});
    if (options.method==='POST') {
      state.sends++;
      state.original={role:'user',msg_type:'text',message_id:'original',content:[JSON.parse(options.body).content]};
      if (lost) throw new Error('lost ack');
      return Response.json({code:0,data:{message_id:'original'}});
    }
    const messages=url.searchParams.has('offset')?[state.original].filter(Boolean):state.messages;
    return Response.json({code:0,data:{messages}});
  }
  const runtime=installWorkBuddyProbe(app,{directory,env,request});
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  t.after(async()=>{await new Promise(r=>server.close(r));runtime.close();await rm(directory,{recursive:true});});
  const base='http://127.0.0.1:'+server.address().port+'/api/workbuddy/';
  const get=(route,headers)=>fetch(base+route,{redirect:'manual',headers});
  const post=(route,body={},origin='http://127.0.0.1:8770')=>fetch(base+route,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  async function authorize(){
    const start=await get('authorize');
    const nonce=new URL(start.headers.get('location')).searchParams.get('state');
    assert.equal((await get('callback?state='+nonce+'&code=fixture')).status,403);
    const cookie=start.headers.get('set-cookie').split(';')[0];
    assert.equal((await get('callback?state='+nonce+'&code=fixture',{cookie})).status,302);
  }
  return {state,get,post,authorize};
}
test('正常、并发发送、无关消息和匹配的回复',async t=>{
  const {post,authorize,state}=await fixture(t);await authorize();
  const {item}=await (await post('prepare')).json(), body={id:item.id};
  assert.equal((await (await post('prepare')).json()).item.id,item.id);
  state.online=false;assert.equal((await post('send',body)).status,409);state.online=true;
  await Promise.all([post('send',body),post('send',body)]);assert.equal(state.sends,1);
  const message=(ticket,pending)=>({role:'assistant',msg_type:'text',message_id:'answer',content:[JSON.stringify({ticket,total:8,delivered:6,pending})]});
  state.messages=[message('other',2),message(item.id,3)];
  assert.equal((await (await post('sync',body)).json()).item.stage,'accepted');
  state.messages.push(message(item.id,2));
  const final=(await (await post('sync',body)).json()).item;
  assert.equal(final.stage,'returned');assert.equal(final.replyId,'answer');assert.equal(final.result.pending,2);
});
test('发送应答丢失，只按原消息恢复',async t=>{
  const {post,state,authorize}=await fixture(t,{lost:true});await authorize();
  const {item}=await (await post('prepare')).json(),body={id:item.id};
  assert.equal((await post('send',body)).status,502);
  assert.equal((await (await post('send',body)).json()).item.stage,'unconfirmed');
  assert.equal((await (await post('sync',body)).json()).item.stage,'accepted');assert.equal(state.sends,1);
});
test('来源、账号、费用阻断均不发送',async t=>{
  const {post,state,authorize}=await fixture(t,{free:false});
  assert.equal((await post('prepare',{},'http://other.local')).status,403);
  const {item}=await (await post('prepare')).json();
  assert.equal((await (await post('send',{id:item.id})).json()).error,'AUTH_REQUIRED');
  await authorize();assert.equal((await (await post('send',{id:item.id})).json()).error,'BUDGET_UNVERIFIED');
  assert.equal(state.sends,0);
});

