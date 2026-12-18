import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import speech,{config as speechConfig} from '../netlify/functions/speech.mjs';
import voices,{config as voicesConfig} from '../netlify/functions/voices.mjs';
import transcribe,{config as sttConfig} from '../netlify/functions/transcribe.mjs';
import review from '../netlify/functions/transcript-review.mjs';
import {audioAccessMode,audioAccessInfo,authorize} from '../netlify/functions/_shared/voice-config.mjs';
const origin='https://cookie.example';
const key='fake-provider-key-must-stay-on-server';
const password='fake-app-passphrase-at-least-32-chars';
function setup(mode='public'){
 process.env.COOKIE_AUDIO_ACCESS_MODE=mode;process.env.ELEVENLABS_API_KEY=key;
 process.env.COOKIE_VOICE_ACCESS=password;process.env.ELEVENLABS_MODEL_ID='eleven_multilingual_v2';
 delete process.env.COOKIE_VOICES_JSON;delete process.env.ELEVENLABS_VOICE_ID;
}
function req(path,body,extra={},method=body===undefined?'GET':'POST'){
 return new Request(origin+'/.netlify/functions/'+path,{method,headers:{Origin:origin,'X-Cookie-Client':'cookie-break','Sec-Fetch-Site':'same-origin',...(typeof body==='string'?{'Content-Type':'application/json'}:{}),...extra},...(body!==undefined?{body}:{})});
}
function mock(t,fn){const old=globalThis.fetch;globalThis.fetch=fn;t.after(()=>globalThis.fetch=old);}
test('password-free mode requires explicit server opt-in; deleting a password never opens access',()=>{
 setup('');delete process.env.COOKIE_VOICE_ACCESS;assert.equal(audioAccessMode(),'passphrase');assert.equal(authorize(req('voices')).status,503);
 for(const mode of ['false','true','anonymous','typo']){process.env.COOKIE_AUDIO_ACCESS_MODE=mode;assert.equal(audioAccessMode(),'passphrase');}
 process.env.COOKIE_AUDIO_ACCESS_MODE=' PUBLIC ';assert.equal(audioAccessMode(),'public');assert.equal(authorize(req('voices')),null);
});
test('mode discovery never exposes credentials, voice ID or makes a provider request',async(t)=>{
 setup();mock(t,()=>assert.fail('provider must not be called'));
 const r=await voices(req('voices?access=1'));assert.equal(r.status,200);const text=await r.text();assert.deepEqual(JSON.parse(text),{accessMode:'public',configured:true});
 for(const value of [key,password,'nia4v8gpciXL8QXq9Q3K'])assert.ok(!text.includes(value));assert.equal(r.headers.get('Cache-Control'),'no-store');
});
test('public mode still requires a configured API key',async(t)=>{
 setup();delete process.env.ELEVENLABS_API_KEY;mock(t,()=>assert.fail('no key: no call'));
 assert.equal((await speech(req('speech',JSON.stringify({text:'Hello there.'})))).status,503);
 assert.deepEqual(await (await voices(req('voices?access=1'))).json(),{accessMode:'public',configured:false});
});
test('public voice catalogue works without a password, never returns provider IDs',async()=>{
 setup();delete process.env.COOKIE_VOICE_ACCESS;const r=await voices(req('voices'));assert.equal(r.status,200);const body=await r.json();assert.ok(body.revision);assert.equal(body.voices[0].key,'default');assert.equal(body.voices[0].id,undefined);
});
test('password-free speech uses the chosen voice and server key, returns only audio',async(t)=>{
 setup();delete process.env.COOKIE_VOICE_ACCESS;let n=0;mock(t,async(url,opt)=>{n++;assert.ok(url.includes('/nia4v8gpciXL8QXq9Q3K?'));assert.equal(opt.headers['xi-api-key'],key);assert.equal(JSON.parse(opt.body).text,'Thanks for making time today.');return new Response(new Uint8Array([73,68,51]),{headers:{'Content-Type':'audio/mpeg'}});});
 const r=await speech(req('speech',JSON.stringify({text:'Thanks for making time today.',voice:'default',delivery:'natural'})),{ip:'public-success'});assert.equal(r.status,200);assert.equal(n,1);assert.equal(r.headers.get('Cache-Control'),'private, no-store');assert.equal((await r.arrayBuffer()).byteLength,3);
});
test('public audio rejects cross-origin requests and requests without the app header',async(t)=>{
 setup();mock(t,()=>assert.fail('reject before calling provider'));
 for(const headers of [{Origin:'https://other.example'},{'Sec-Fetch-Site':'cross-site'},{'Sec-Fetch-Site':'same-site'},{'X-Cookie-Client':''}]){
  assert.equal((await speech(req('speech',JSON.stringify({text:'Hello there.'}),headers))).status,403);
 }
});
test('public audio rejects arbitrary fields, voice overrides and long phrases',async(t)=>{
 setup();mock(t,()=>assert.fail('must validate before generation'));
 for(const body of [{text:'Hi there.',voice:'arbitraryVoice'},{text:'Hi there.',apiKey:'wrong'},{text:'x'.repeat(1201)}])assert.equal((await speech(req('speech',JSON.stringify(body)))).status,400);
});
test('public transcription uses the same opt-in and keeps spoken wording unchanged',async(t)=>{
 setup();delete process.env.COOKIE_VOICE_ACCESS;mock(t,async(url,opt)=>{assert.ok(url.endsWith('/speech-to-text'));assert.equal(opt.headers['xi-api-key'],key);assert.equal(opt.body.get('no_verbatim'),'false');return Response.json({text:'Um, we need discuss this.'});});
 const r=await transcribe(req('transcribe',new Uint8Array([1,2,3]),{'Content-Type':'audio/webm'}),{ip:'public-stt'});assert.equal(r.status,200);assert.equal((await r.json()).text,'Um, we need discuss this.');
});
test('private mode continues to require the existing passphrase',async(t)=>{
 setup('passphrase');mock(t,()=>assert.fail('must not call without password'));
 assert.equal((await speech(req('speech',JSON.stringify({text:'Hello there.'})))).status,401);
 assert.equal((await transcribe(req('transcribe',new Uint8Array([1,2]),{'Content-Type':'audio/mp4'}))).status,401);
 assert.equal((await voices(req('voices'))).status,401);
 assert.equal(authorize(req('voices',undefined,{Authorization:'Bearer '+password})),null);
});
test('opening audio does not open the separate transcript-review service',async(t)=>{
 setup();process.env.OPENAI_API_KEY='fake-separate-key';process.env.COOKIE_REVIEW_ACCESS=password;process.env.COOKIE_REVIEW_MODEL='fake-model';mock(t,()=>assert.fail('do not call contextual provider'));
 assert.equal((await review(req('transcript-review',JSON.stringify({units:[],target:'You',allExpressions:false})))).status,401);
});
test('supplemental speech instance limit blocks excessive generation',async(t)=>{
 setup();let n=0;mock(t,async()=>{n++;return new Response(new Uint8Array([1]),{headers:{'Content-Type':'audio/mpeg'}});});
 for(let i=0;i<30;i++)assert.equal((await speech(req('speech',JSON.stringify({text:'Hi there.'})),{ip:'limited-public'})).status,200);
 assert.equal((await speech(req('speech',JSON.stringify({text:'Hi there.'})),{ip:'limited-public'})).status,429);assert.equal(n,30);
});
test('all audio routes carry platform rate-limit configurations and preserve existing URLs',()=>{
 for(const [name,cfg,n]of [['speech',speechConfig,12],['voices',voicesConfig,60],['transcribe',sttConfig,6]]){
  assert.equal(cfg.path,'/.netlify/functions/'+name);assert.equal(cfg.rateLimit.windowLimit,n);assert.equal(cfg.rateLimit.windowSize,60);assert.deepEqual(cfg.rateLimit.aggregateBy,['ip','domain']);
 }
});
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
function clientHarness(mode='public',passwordValue=''){
 const start=html.indexOf('/* Password-free audio is enabled only');const end=html.indexOf('let cookieServerVoiceConfig=null',start);
 const h={location:{protocol:'https:'},Date,AbortSignal,document:{querySelector:()=>null},voiceAccess:()=>passwordValue,fetch:async()=>Response.json({accessMode:mode,configured:true})};vm.createContext(h);vm.runInContext(html.slice(start,end),h);return h;
}
test('client discovers public mode and sends only a non-secret client header',async()=>{
 const h=clientHarness();assert.equal((await h.cookieGetAudioAccess()).accessMode,'public');const headers=await h.cookieRequireAudio();assert.equal(headers.Authorization,undefined);assert.equal(headers['X-Cookie-Client'],'cookie-break');assert.ok(!h.cookieAudioAccessHTML().includes('type="password"'));
});
test('client displays a password field only when the site is private',async()=>{
 const h=clientHarness('passphrase');await assert.rejects(h.cookieRequireAudio(),/passphrase/);assert.match(h.cookieAudioAccessHTML(),/type="password"/);
});
test('older backend cannot accidentally enable public mode',async()=>{
 const h=clientHarness();h.fetch=async()=>Response.json({error:'private'},{status:401});await assert.rejects(h.cookieRequireAudio(),/passphrase/);assert.match(h.cookieAudioAccessHTML(),/Site access passphrase/);
});
test('no mode probe sends any private data or saved credential',async()=>{
 const h=clientHarness('public',password);let seen;h.fetch=async(u,o)=>{seen={u,o};return Response.json({accessMode:'public',configured:true});};await h.cookieRequireAudio();assert.equal(seen.u,'/.netlify/functions/voices?access=1');assert.equal(seen.o.method,undefined);assert.equal(seen.o.body,undefined);assert.equal(seen.o.headers.Authorization,undefined);
});
test('unconfigured site fails with a clear error, not a browser-key entry request',async()=>{
 const h=clientHarness();h.fetch=async()=>Response.json({accessMode:'public',configured:false});await assert.rejects(h.cookieRequireAudio(),/Netlify audio settings/);
});
test('speech and recording consent mechanisms remain present and independent',()=>{
 assert.match(html,/cookie\.cloud\.audio\.consent/);assert.match(html,/cookie\.stt\.consent\.v1/);assert.match(html,/if\(!sttCurrent\(job\)\|\|!sttEnabled\(\)\)return/);assert.match(html,/cookieRequireAudio\(\)/);
 for(const secret of [key,password])assert.ok(!html.includes(secret));
});
