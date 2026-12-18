"""Chromium UI with in-memory storage, origin capability and provider stubs.
Navigation is blocked in this environment, so no live site is tested.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import io, wave, json, base64
ROOT=Path(__file__).resolve().parents[1]
checks=[]
def ok(name):checks.append(name);print('PASS:',name,flush=True)
buf=io.BytesIO()
with wave.open(buf,'wb') as wav:
 wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(16000);wav.writeframes(b'\x00\x00'*3200)
AUDIO=buf.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 def create(mode='public',seed=None):
  ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
  page=ctx.new_page();page.set_default_timeout(7000);errors=[];consents=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def dialog(d):consents.append(d.message);d.accept()
  page.on('dialog',dialog)
  page.evaluate('''({mode,audio,seed})=>{
   for(const key of ['localStorage','sessionStorage']){const m=new Map(Object.entries(key==='localStorage'?seed:{}));Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()},configurable:true});}
   window.testCalls=[];const bytes=Uint8Array.from(atob(audio),c=>c.charCodeAt(0));
   window.fetch=async(url,opts={})=>{
    const u=String(url),headers=opts.headers||{};testCalls.push({url:u,headers,method:opts.method||'GET'});
    if(u.includes('access=1'))return Response.json({accessMode:mode,configured:true});
    if(mode==='passphrase'&&headers.Authorization!=='Bearer mock-private-access-passphrase-32')return Response.json({error:'The site access passphrase is missing or incorrect.'},{status:401});
    if(mode==='public'&&headers['X-Cookie-Client']!=='cookie-break')return Response.json({error:'Missing client header'},{status:403});
    if(u.includes('/voices'))return Response.json({voices:[{key:'default',label:'Selected site voice'}],revision:'test-voice-v1'});
    if(u.includes('/speech'))return new Response(bytes,{headers:{'Content-Type':'audio/wav'}});
    if(u.includes('/transcribe'))return Response.json({text:'Um, we need discuss about the options.',source:'elevenlabs_scribe_v2'});
    return Response.json({error:'Unknown mock endpoint'},{status:404});
   };
   const saved=new Map();
   const database={createObjectStore(){},transaction(){const tx={objectStore(){return {get(key){const r={};setTimeout(()=>{r.result=saved.get(key);r.onsuccess?.();},0);return r;},put(item){saved.set(item.key,item);setTimeout(()=>tx.oncomplete?.(),0);},clear(){saved.clear();setTimeout(()=>tx.oncomplete?.(),0);}};}};return tx;}};
   Object.defineProperty(window,'indexedDB',{value:{open(){const r={result:database};setTimeout(()=>{r.onupgradeneeded?.();r.onsuccess?.();},0);return r;}},configurable:true});
  }''',{'mode':mode,'audio':base64.b64encode(AUDIO).decode(),'seed':seed or {}})
  doc=(ROOT/'public/index.html').read_text().replace("if(location.protocol!=='https:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')",'if(false)')
  page.set_content(doc,wait_until='domcontentloaded')
  page.evaluate("FlowDebug.start(['valuation-1'],'single')")
  page.locator('.flow-options > summary').click()
  return ctx,page,errors,consents
 ctx,page,errors,consents=create()
 expect(page.locator('.cookie-audio-access-panel')).to_contain_text('No password needed')
 assert page.locator('#flow-access').count()==0
 assert not page.evaluate("sessionStorage.getItem('cookie.audio.access')")
 ok('Public-mode voice settings contain no password field or stored audio credential')
 page.locator('[data-flow=play]').first.click()
 page.wait_for_function("document.querySelector('#flow-audio-status')?.textContent.includes('AI-generated')")
 page.wait_for_timeout(350)
 speech=page.evaluate("testCalls.filter(c=>c.url.includes('/speech'))")
 assert len(speech)==1 and 'Authorization' not in speech[0]['headers']
 assert speech[0]['headers'].get('X-Cookie-Client')=='cookie-break' and len(consents)==1
 ok('Example flow requests valid mock audio after consent, without an access password')
 page.locator('[data-flow=play]').first.click();page.wait_for_timeout(500)
 assert page.evaluate("testCalls.filter(c=>c.url.includes('/speech')).length")==1
 ok('Replaying a saved example avoids another generation request with storage available')
 page.locator('[data-flow=speak]').click();page.locator('[data-stt-toggle]').check()
 d=page.locator('.clean-input-options').first
 if d.get_attribute('open') is None:d.locator('summary').click()
 page.locator('#voice-own-file').set_input_files({'name':'sample.wav','mimeType':'audio/wav','buffer':AUDIO})
 expect(page.locator('.learn-transcript blockquote')).to_contain_text('Um, we need discuss about the options.')
 trans=page.evaluate("testCalls.filter(c=>c.url.includes('/transcribe'))")
 assert len(trans)==1 and 'Authorization' not in trans[0]['headers'] and trans[0]['headers'].get('X-Cookie-Client')=='cookie-break'
 ok('Consented take auto-transcribes without password input and stays available for editing')
 assert not errors,errors
 ok('No uncaught JavaScript errors in the mocked listen/speak/review flow')
 seed=page.evaluate("({'practice.workspace.v1':localStorage.getItem('practice.workspace.v1')})")
 ctx.close();ctx,page,errors,consents=create(seed=seed)
 expect(page.locator('.cookie-audio-access-panel')).to_contain_text('No password needed')
 assert not page.evaluate("sessionStorage.getItem('cookie.audio.access')") and page.evaluate('LearningDebug.version')=='2.1.1'
 ok('Fresh browser session discovers public mode with saved progress and no credential')
 for width in [320,390,430,1440]:
  page.set_viewport_size({'width':width,'height':844})
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 ok('Audio settings fit 320, 390, 430 and 1440 pixel layouts')
 ctx.close();ctx,page,errors,consents=create('passphrase')
 expect(page.locator('#flow-access')).to_be_visible()
 page.locator('#flow-access').fill('mock-private-access-passphrase-32');page.locator('[data-flow=save-access]').click()
 page.locator('[data-flow=play]').first.click();page.wait_for_function("document.querySelector('#flow-audio-status')?.textContent.includes('AI-generated')")
 speech=page.evaluate("testCalls.filter(c=>c.url.includes('/speech'))")
 assert speech[0]['headers']['Authorization']=='Bearer mock-private-access-passphrase-32'
 assert not errors,errors
 ok('Existing private mode still accepts the original passphrase and requests audio')
 ctx.close();browser.close()
(ROOT/'tests/password-free-browser-results.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'limits':'Chromium with in-memory storage/origin capability/provider stubs. No live Netlify, iPhone or real ElevenLabs calls.'},indent=2))
