import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import speech from '../netlify/functions/speech.mjs';
import voices from '../netlify/functions/voices.mjs';
import {configurationRevision, registry, DEFAULT_VOICE_ID} from '../netlify/functions/_shared/voice-config.mjs';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const secret='test-provider-key-not-real';
const access='test-access-passphrase-not-real';
function setup(){
 process.env.ELEVENLABS_API_KEY=secret;
 process.env.ELEVENLABS_VOICE_ID='exampleVoice123';
 process.env.ELEVENLABS_MODEL_ID='eleven_v4';
 process.env.COOKIE_VOICE_ACCESS=access;
 delete process.env.COOKIE_VOICES_JSON;
 delete process.env.COOKIE_VOICE_REVISION;
}
function req(body={text:'Thanks for making time today.',voice:'default',delivery:'natural'},overrides={}){
 const {token=access,origin='https://cookie.example',method='POST',...other}=overrides;
 return new Request('https://cookie.example/.netlify/functions/speech',{
 method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,Origin:origin},
 ...(method==='POST'?{body:JSON.stringify(body)}:{}),...other});
}

test('all inline application scripts parse',()=>{
 let count=0;
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(/type\s*=\s*['"](?:application\/(?:json|ld\+json)|importmap)/i.test(m[1]))continue;
  if(!m[2].trim())continue;
  new vm.Script(m[2],{filename:'inline-'+(++count)+'.js'});
 }
 assert.ok(count>3);console.log('Parsed inline scripts:',count);
});

test('first use chooses site voice without erasing practice or rewards',()=>{
 const start=html.indexOf('if(state.profile.cookieSiteVoiceVersion!==1)');
 const end=html.indexOf('function flowSourceLabel()',start);
 assert.ok(start>0&&end>start);
 const context={state:{profile:{audioSource:'device'},reviews:{lesson:4},mangoes:19},persist:()=>{}};
 vm.createContext(context);vm.runInContext(html.slice(start,end),context);
 assert.equal(context.state.profile.audioSource,'cloud');
 assert.equal(context.flowAudioSource(),'cloud');
 assert.equal(context.state.mangoes,19);assert.equal(context.state.reviews.lesson,4);
 context.state.profile.audioSource='recording';vm.runInContext(html.slice(start,end),context);
 assert.equal(context.flowAudioSource(),'recording');
});

test('unconfigured service fails closed',async()=>{
 setup();delete process.env.ELEVENLABS_API_KEY;
 assert.equal((await speech(req())).status,503);
});

test('missing access is not allowed to spend provider credits',async()=>{
 setup();assert.equal((await speech(req(undefined,{token:'wrong'}))).status,401);
});

test('other origins are rejected',async()=>{
 setup();assert.equal((await speech(req(undefined,{origin:'https://other.example'}))).status,403);
});

test('catalog contains default alias and revision but no provider secret or ID',async()=>{
 setup();const r=await voices(new Request('https://cookie.example/.netlify/functions/voices',{
 headers:{Authorization:'Bearer '+access}}));
 assert.equal(r.status,200);const j=await r.json();assert.equal(j.voices[0].key,'default');
 assert.match(j.revision,/^[a-f0-9]{20}$/);
 assert.ok(!JSON.stringify(j).includes(secret));assert.ok(!JSON.stringify(j).includes(process.env.ELEVENLABS_VOICE_ID));
});

test('voice/model changes invalidate the server cache identity',()=>{
 setup();const a=configurationRevision();process.env.ELEVENLABS_VOICE_ID='anotherVoice456';
 const b=configurationRevision();assert.notEqual(a,b);
 process.env.ELEVENLABS_MODEL_ID='eleven_v3';const c=configurationRevision();assert.notEqual(b,c);
 process.env.COOKIE_VOICE_REVISION='2';assert.notEqual(c,configurationRevision());
});

test('speech uses server voice ID and server key, returns audio',async(t)=>{
 setup();const original=globalThis.fetch;t.after(()=>{globalThis.fetch=original;});
 let seen;
 globalThis.fetch=async(url,options)=>{seen={url,options};return new Response(new Uint8Array([73,68,51]),{headers:{'Content-Type':'audio/mpeg'}});};
 const r=await speech(req(),{ip:'test-success'});
 assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'audio/mpeg');
 assert.ok(seen.url.includes('/exampleVoice123?'));assert.equal(seen.options.headers['xi-api-key'],secret);
 const body=JSON.parse(seen.options.body);assert.equal(body.model_id,'eleven_v4');
 assert.equal(body.text,'Thanks for making time today.');
 assert.equal(r.headers.get('X-Audio-Source'),'AI-generated');
});

test('arbitrary voice ID and learner audio are not accepted',async()=>{
 setup();assert.equal((await speech(req({text:'Hello there.',voice:'unapprovedVoice'}))).status,400);
 assert.equal((await speech(req({text:'Hello there.',recording:'pretend-audio'}))).status,400);
});

test('unknown model is rejected before provider request',async()=>{
 setup();process.env.ELEVENLABS_MODEL_ID='unknown-model';
 assert.equal((await speech(req(),{ip:'test-model'})).status,503);
});

test('provider error returns an error rather than a device-voice fallback',async(t)=>{
 setup();const original=globalThis.fetch;t.after(()=>{globalThis.fetch=original;});
 globalThis.fetch=async()=>new Response('no credits',{status:402});
 assert.equal((await speech(req(),{ip:'test-error'})).status,502);
});

test('client refreshes configuration and changes cache key after server voice change',async()=>{
 const start=html.indexOf('let cookieServerVoiceConfig=null');
 const end=html.indexOf('const audioBase=',start);
 let revision='version-a';let calls=0;let clock=1000;
 const context={voiceAccess:()=>access,cookieAudioInfo:{accessMode:'passphrase'},cookieRequireAudio:async()=>({Authorization:'Bearer '+access}),location:{protocol:'https:'},Date:{now:()=>clock},
  state:{profile:{neuralVoice:'default'}},flow:{},persist:()=>{},AbortSignal,
  fetch:async()=>{calls++;return new Response(JSON.stringify({voices:[{key:'default',label:'Configured example voice'}],revision}),{headers:{'Content-Type':'application/json'}});}};
 vm.createContext(context);vm.runInContext(html.slice(start,end),context);
 await context.cookieLoadSiteVoice();const keyA=context.flowVoiceVariant();assert.ok(keyA.includes('version-a'));
 await context.cookieLoadSiteVoice();assert.equal(calls,1);
 revision='version-b';clock+=61000;await context.cookieLoadSiteVoice();
 assert.notEqual(context.flowVoiceVariant(),keyA);assert.equal(calls,2);
});

test('service worker excludes private and API requests',()=>{
 const sw=fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');
 assert.ok(sw.includes("req.headers.has('authorization')"));
 assert.ok(sw.includes('if(!SHELL.has(url.href))return;'));
 assert.ok(!sw.includes("speech.mjs"));
});


test('user-selected voice is the default without any voice variable',()=>{
 setup();delete process.env.ELEVENLABS_VOICE_ID;
 assert.equal(DEFAULT_VOICE_ID,'nia4v8gpciXL8QXq9Q3K');
 assert.equal(registry()[0].id,DEFAULT_VOICE_ID);
 assert.equal(registry()[0].key,'default');
 process.env.ELEVENLABS_VOICE_ID='  ';
 assert.equal(registry()[0].id,DEFAULT_VOICE_ID);
});

test('explicit server overrides still work',()=>{
 setup();assert.equal(registry()[0].id,'exampleVoice123');
 process.env.COOKIE_VOICES_JSON=JSON.stringify([{key:'custom',label:'Chosen by owner',id:'anotherVoice456'}]);
 assert.equal(registry()[0].id,'anotherVoice456');
});

test('selected voice reaches the speech provider without a separate voice variable',async(t)=>{
 setup();delete process.env.ELEVENLABS_VOICE_ID;
 const original=globalThis.fetch;t.after(()=>{globalThis.fetch=original;});
 let seen;
 globalThis.fetch=async(url,options)=>{seen={url,options};return new Response(new Uint8Array([73,68,51]),{headers:{'Content-Type':'audio/mpeg'}});};
 const r=await speech(req(),{ip:'selected-voice'});
 assert.equal(r.status,200);
 assert.ok(seen.url.includes('/nia4v8gpciXL8QXq9Q3K?'));
 assert.equal(seen.options.headers['xi-api-key'],secret);
 assert.equal(JSON.parse(seen.options.body).text,'Thanks for making time today.');
});

test('preselecting a voice does not bypass missing account authorization',async(t)=>{
 setup();delete process.env.ELEVENLABS_VOICE_ID;delete process.env.ELEVENLABS_API_KEY;
 const original=globalThis.fetch;t.after(()=>{globalThis.fetch=original;});
 let called=false;globalThis.fetch=async()=>{called=true;throw Error('Must not call provider');};
 const r=await speech(req(),{ip:'no-provider-auth'});
 assert.equal(r.status,503);assert.equal(called,false);
});
