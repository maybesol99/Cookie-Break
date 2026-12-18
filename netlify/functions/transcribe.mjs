/** Transcribe a single, explicitly authorized practice recording.
 * Never log or persist the recording or provider response on this server.
 * The provider's own retention and billing terms apply.
 */
import { authorize, response } from './_shared/voice-config.mjs';

const MAX_AUDIO = 4_000_000; // Below Netlify's buffered binary upload limit.
const ALLOWED = new Map([
 ['audio/mp4','m4a'], ['audio/x-m4a','m4a'], ['audio/m4a','m4a'],
 ['audio/webm','webm'], ['audio/ogg','ogg'], ['audio/opus','opus'],
 ['audio/mpeg','mp3'], ['audio/mp3','mp3'], ['audio/wav','wav'], ['audio/x-wav','wav'],
 ['audio/aac','aac'], ['audio/x-aac','aac'], ['audio/flac','flac'], ['video/mp4','mp4'],
]);
const buckets = new Map();
export default async function handler(request, context={}) {
 if(request.method!=='POST') return response(405,{error:'Use POST to transcribe a recording.'});
 const denied=authorize(request); if(denied)return denied;
 const type=(request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 if(!ALLOWED.has(type))return response(415,{error:'Use a supported audio recording: M4A, WebM, MP3, WAV, AAC or Ogg.'});
 if(Number(request.headers.get('content-length')||0)>MAX_AUDIO)return response(413,{error:'This recording is too large to transcribe. Use a clip under 4 MB.'});
 let bytes;
 try{bytes=await request.arrayBuffer();}catch{return response(400,{error:'Could not read the recording.'});}
 if(bytes.byteLength===0)return response(400,{error:'No audio was received. Record a new take.'});
 if(bytes.byteLength>MAX_AUDIO)return response(413,{error:'This recording is too large to transcribe. Use a clip under 4 MB.'});
 const id=context.ip||request.headers.get('x-nf-client-connection-ip')||'instance';
 const now=Date.now();for(const [key,value] of buckets)if(now-value.start>=600000)buckets.delete(key);
 const bucket=buckets.get(id)||{start:now,count:0};
 if(bucket.count>=30||buckets.size>2000)return response(429,{error:'Too many transcription requests. Please wait or use manual wording review.'});
 bucket.count++;buckets.set(id,bucket);
 const form=new FormData();
 form.append('file',new Blob([bytes],{type}),`practice.${ALLOWED.get(type)}`);
 form.append('model_id','scribe_v2');
 form.append('language_code','en');
 form.append('tag_audio_events','false');
 form.append('timestamps_granularity','none');
 // Keep filler words and false starts; this is feedback on the spoken attempt,
 // not an edited or polished version of what the learner said.
 form.append('no_verbatim','false');
 try{
  const result=await fetch('https://api.elevenlabs.io/v1/speech-to-text',{
   method:'POST',headers:{'xi-api-key':process.env.ELEVENLABS_API_KEY,'Accept':'application/json'},
   body:form,signal:AbortSignal.timeout(45000)
  });
  if(result.status===401||result.status===403)return response(502,{error:'ElevenLabs rejected transcription. Check that the existing API key has Speech to Text access, and that your plan allows it.'});
  if(result.status===429||result.status===402)return response(429,{error:'ElevenLabs has reached a usage or billing limit. Check your account or enter the transcript manually.'});
  if(!result.ok)return response(502,{error:'ElevenLabs could not transcribe this recording. Try a shorter take, or enter your wording manually.'});
  const data=await result.json();
  if(typeof data?.text!=='string')return response(502,{error:'The transcription service returned an unexpected response. Please try again.'});
  const text=data.text.trim();
  if(!text)return response(422,{error:'No speech was recognized. Check your microphone or try again.'});
  // Do not silently truncate or otherwise rewrite the learner's words.
  if(text.length>4000)return response(422,{error:'The transcript is longer than this exercise supports. Try a shorter take.'});
  return response(200,{text,source:'elevenlabs_scribe_v2'});
 }catch(error){return response(error?.name==='TimeoutError'||error?.name==='AbortError'?504:502,{error:'Transcription could not finish. Your recording is still available for playback; retry or type your wording.'});}
}

export const config={path:'/.netlify/functions/transcribe',rateLimit:{windowLimit:6,windowSize:60,aggregateBy:['ip','domain']}};
