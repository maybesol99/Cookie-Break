/* Cache only the public app shell. Never cache API, transcript or audio requests. */
'use strict';
const ROOT=new URL('./',self.location.href);
const PREFIX='cookie-shell-'+ROOT.pathname.replace(/[^a-z0-9]/gi,'_')+'-';
const CACHE=PREFIX+'contextual-responses-v2-1-2';
const FILES=['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
const SHELL=new Set(FILES.map(f=>new URL(f,ROOT).href));
const INDEX=new URL('index.html',ROOT).href;
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(new URL(f,ROOT).href,{cache:'reload'})))));
 // Do not force a new worker into an active recording or practice session.
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);url.hash='';url.search='';
 if(req.method!=='GET'||url.origin!==ROOT.origin||req.headers.has('authorization'))return;
 const page=req.mode==='navigate'&&(url.href===ROOT.href||url.href===INDEX);
 if(page){
  event.respondWith((async()=>{
   try{const response=await fetch(req);if(response.ok)return response;}catch{}
   return (await caches.open(CACHE)).match(INDEX).then(r=>r||Response.error());
  })());return;
 }
 if(!SHELL.has(url.href))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);return (await cache.match(url.href))||fetch(req);})());
});
