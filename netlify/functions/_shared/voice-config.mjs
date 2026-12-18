/** Server-only authorized voice registry. No provider IDs or secrets are sent to the browser. */
import { timingSafeEqual, createHash } from 'node:crypto';
// User-selected voice ID. This is an identifier, not an API credential.
export const DEFAULT_VOICE_ID = 'nia4v8gpciXL8QXq9Q3K';
export function response(status,data){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
export function registry(){
 let raw=[];
 if(process.env.COOKIE_VOICES_JSON){try{raw=JSON.parse(process.env.COOKIE_VOICES_JSON);}catch{throw Error('Invalid voice configuration.');}}
 else raw=[{key:'default',label:'Your selected ElevenLabs voice',id:(process.env.ELEVENLABS_VOICE_ID||'').trim()||DEFAULT_VOICE_ID}];
 if(!Array.isArray(raw)||raw.length>12)throw Error('Invalid voice configuration.');
 const voices=raw.map(v=>({key:String(v.key||''),label:String(v.label||'Example voice').slice(0,80),description:String(v.description||'Licensed AI-generated example').slice(0,180),id:String(v.id||'')}));
 if(voices.some(v=>!/^[a-zA-Z0-9_-]{1,50}$/.test(v.key)||!/^[a-zA-Z0-9_-]{6,120}$/.test(v.id))||new Set(voices.map(v=>v.key)).size!==voices.length)throw Error('Invalid voice configuration.');
 return voices;
}
/** Public audio is an explicit owner opt-in, never enabled by deleting a password.
 * Origin/client-header checks reduce cross-site browser abuse; they are NOT login.
 * Public callers can spend credits. Enforce an ElevenLabs key credit quota too.
 */
export function audioAccessMode(){
 return (process.env.COOKIE_AUDIO_ACCESS_MODE||'').trim().toLowerCase()==='public'?'public':'passphrase';
}
export function audioAccessInfo(){
 const api=String(process.env.ELEVENLABS_API_KEY||'').trim();
 return {accessMode:audioAccessMode(),configured:!!api&&(audioAccessMode()==='public'||String(process.env.COOKIE_VOICE_ACCESS||'').length>=16)};
}
export function authorize(request){
 const mode=audioAccessMode(),token=process.env.COOKIE_VOICE_ACCESS||'';
 if(!audioAccessInfo().configured)return response(503,{error:'Natural voice is not configured on this site. Ask the site owner to check the server audio settings.'});
 if(mode==='passphrase'){
  const got=Buffer.from(request.headers.get('authorization')||''),expected=Buffer.from('Bearer '+token);
  if(got.length!==expected.length||!timingSafeEqual(got,expected))return response(401,{error:'The site access passphrase is missing or incorrect.'});
 }
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return response(403,{error:'Only requests from this site are accepted.'});
 if(mode==='public'){
  const site=request.headers.get('sec-fetch-site');
  if(site&&site!=='same-origin'&&site!=='none')return response(403,{error:'Open Cookie Break itself to use audio.'});
  if(request.headers.get('x-cookie-client')!=='cookie-break')return response(403,{error:'Open the updated Cookie Break app to use audio.'});
 }
 return null;
}

/** Changes cache identity when the site voice, model, or explicit revision changes. */
export function configurationRevision(){
 return createHash('sha256').update(JSON.stringify({voices:registry(),model:process.env.ELEVENLABS_MODEL_ID||'eleven_v4',revision:process.env.COOKIE_VOICE_REVISION||'1'})).digest('hex').slice(0,20);
}
