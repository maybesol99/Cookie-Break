/** Protected, opt-in example generation. No learner recording is accepted.
 * Deployment: Node 22+ Netlify Functions; secrets are server-side environment vars.
 * The in-memory limiter is per instance, not an account-wide billing quota.
 */
import { registry } from './_shared/voice-config.mjs';
import { timingSafeEqual } from 'node:crypto';
const buckets = new Map();
function json(status, error) {return new Response(JSON.stringify({error}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
function equal(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export default async function handler(request, context={}) {
 if(request.method!=='POST')return json(405,'Use POST to request an example.');
 const apiKey=process.env.ELEVENLABS_API_KEY, access=process.env.COOKIE_VOICE_ACCESS;
 let voices;try{voices=registry();}catch{return json(503,'The server voice registry is not valid.');}
 let voiceId=voices[0]?.id;
 if(!apiKey||!voiceId||!access||access.length<16)return json(503,'Natural voice is not configured. The site owner needs to set up the included voice service.');
 if(!/^[a-zA-Z0-9_-]{6,120}$/.test(voiceId))return json(503,'The server voice ID is not valid.');
 const authorization=request.headers.get('authorization')||'';
 if(!equal(authorization,'Bearer '+access))return json(401,'The site access passphrase is missing or incorrect.');
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return json(403,'Only requests from this site are accepted.');
 if(!(request.headers.get('content-type')||'').includes('application/json'))return json(415,'Send a JSON object containing the phrase.');
 let raw;try{raw=await request.text();}catch{return json(400,'The request could not be read.');}
 if(raw.length>7000)return json(413,'The phrase request is too large.');
 let body;try{body=JSON.parse(raw);}catch{return json(400,'The request is not valid JSON.');}
 if(!body||typeof body.text!=='string'||body.text.trim().length<2||body.text.length>2500)return json(400,'Use a phrase between 2 and 2500 characters.');
 if(Object.keys(body).some(k=>!['text','voice','delivery'].includes(k)))return json(400,'Only phrase text and configured voice/delivery choices are accepted. Do not send recordings, keys or meeting files.');
 if(body.voice!==undefined&&typeof body.voice!=='string')return json(400,'Invalid voice choice.');
 const choice=body.voice?voices.find(v=>v.key===body.voice):voices[0];
 if(!choice)return json(400,"This voice is not in the site owner's authorized list.");
 voiceId=choice.id;
 const delivery=body.delivery||'natural';
 if(!['natural','explain','question'].includes(delivery))return json(400,'Invalid delivery choice.');
 const id=context.ip||request.headers.get('x-nf-client-connection-ip')||'instance', now=Date.now();
 for(const [k,v] of buckets)if(now-v.start>600000)buckets.delete(k);
 const bucket=buckets.get(id)||{start:now,count:0};
 if(bucket.count>=30||buckets.size>2000)return json(429,'Too many new examples. Replay a saved example, or try again later.');
 bucket.count++;buckets.set(id,bucket);
 const model=process.env.ELEVENLABS_MODEL_ID||'eleven_v4';
 if(!['eleven_v4','eleven_v3','eleven_multilingual_v2'].includes(model))return json(503,'The configured model is not supported by this example service.');
 // Use an ordinary licensed/default voice. No cloning or identity imitation.
 // Delivery tags do not change the sentence. Review generated clips before
 // treating them as instructional recordings; exact intonation is not guaranteed.
 const tag=delivery==='explain'?'[thoughtful] ':delivery==='question'?'[curious] ':'';
 const text=model==='eleven_multilingual_v2'?body.text.trim():tag+body.text.trim();
 try{
  const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,{
   method:'POST',headers:{'xi-api-key':apiKey,'Content-Type':'application/json','Accept':'audio/mpeg'},
   body:JSON.stringify({text,model_id:model,voice_settings:{stability:0.5,similarity_boost:0.75}}),signal:AbortSignal.timeout(25000)
  });
  if(!response.ok)return json(response.status===429?429:502,response.status===429?'The voice provider has reached a usage limit. Try a saved example.':'The voice provider could not generate this example. Check the server account, model and voice settings.');
  const contentType=response.headers.get('Content-Type')||'';
  if(!contentType.startsWith('audio/'))return json(502,'The voice provider did not return playable audio.');
  const audio=await response.arrayBuffer();
  if(audio.byteLength>6000000)return json(502,'The generated example is unexpectedly large.');
  return new Response(audio,{status:200,headers:{'Content-Type':'audio/mpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Audio-Source':'AI-generated'}});
 }catch(error){return json(error.name==='TimeoutError'||error.name==='AbortError'?504:502,'The voice service did not respond. No device-voice fallback was played automatically.');}
}
