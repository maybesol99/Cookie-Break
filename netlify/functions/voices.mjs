import {registry,authorize,response,configurationRevision,audioAccessInfo} from './_shared/voice-config.mjs';
export default async function handler(request){
 if(request.method!=='GET')return response(405,{error:'Use GET to list configured voices.'});
 // Non-sensitive setup discovery: no provider call, IDs, key or password.
 if(new URL(request.url).searchParams.get('access')==='1')return response(200,audioAccessInfo());
 const denied=authorize(request);if(denied)return denied;
 try{const voices=registry();if(!voices.length)return response(503,{error:'No authorized voices have been configured.'});return response(200,{voices:voices.map(({key,label,description})=>({key,label,description})),synthetic:true,revision:configurationRevision()});}
 catch{return response(503,{error:'The site owner needs to fix the voice configuration.'});}
}

export const config={path:'/.netlify/functions/voices',rateLimit:{windowLimit:60,windowSize:60,aggregateBy:['ip','domain']}};
