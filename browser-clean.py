"""In-memory Chromium UI checks; no live providers, hosting, or real microphone.
Storage and media capability are mocked. Network requests are not required.
"""
from pathlib import Path
import json, math, re, hashlib
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'public/index.html').read_text()
OUT=ROOT/'screenshots';OUT.mkdir(exist_ok=True)
results=[]
def ok(name):
 results.append(name);print('PASS:',name,flush=True)
INIT="""seed=>{for(const key of ['localStorage','sessionStorage']){const m=new Map(Object.entries(key==='localStorage'?seed:{}));Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()},configurable:true});}Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{throw new DOMException('Test permission denied','NotAllowedError')}},configurable:true});}"""
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block')
 errors=[]
 def page_for(seed=None,width=390):
  page=context.new_page();page.set_default_timeout(4000);page.set_viewport_size({'width':width,'height':844})
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.evaluate(INIT,seed or {})
  page.set_content(HTML,wait_until='domcontentloaded',timeout=10000)
  expect(page.locator('[data-flow=start]')).to_be_visible()
  return page
 def open_details(page,sel):
  d=page.locator(sel)
  if d.get_attribute('open') is None:d.locator('summary').first.click()
 def screenshot(page,name,full=False):
  page.wait_for_function("!document.querySelector('.toast-container')?.textContent.trim()",timeout=6000)
  page.evaluate('window.scrollTo(0,0)');page.screenshot(path=str(OUT/name),full_page=full,animations='disabled')
 page=page_for()
 assert 'cb-motion-sprite' not in HTML
 assert page.locator('.cb-motion-sprite').count()==0
 assert page.title()=='Cookie Break'
 ok('App loads; warped sprite data and overlay are removed')
 # The approved drawing is byte-identical to the shipped drawing.
 new_art=re.search(r'window\.ApprovedCookie=(\{.*?\});',HTML,re.S)
 assert new_art and hashlib.sha256(new_art.group(1).encode()).hexdigest()=='7aedb3dfbb860a628dbbee9db5d0f2af2357153e7bfd36aec7224adb33bc5a1d'
 ok('Approved Cookie artwork is byte-identical to the previous version')
 art=page.locator('.comic-home-art > .approved-art')
 expect(art).to_be_visible()
 assert art.evaluate('e=>getComputedStyle(e).animationName')=='cb-cookie-idle'
 def check_rigid(times):
  matrices=[]
  for time in times:
   m=art.evaluate('''(e,t)=>{const a=e.getAnimations()[0];a.pause();a.currentTime=t;const m=new DOMMatrix(getComputedStyle(e).transform);return [m.a,m.b,m.c,m.d,m.e,m.f];}''',time)
   assert abs(math.hypot(m[0],m[1])-1)<0.00002,m
   assert abs(math.hypot(m[2],m[3])-1)<0.00002,m
   assert abs(m[0]*m[2]+m[1]*m[3])<0.00002,m
   matrices.append(m)
  return matrices
 matrices=check_rigid([0,800,1760,2400,3200,7800])
 assert any(abs(m[-1])>1 for m in matrices),matrices
 ok('Idle motion visibly translates the intact image without scale or skew')
 page.locator('.comic-home-art').click()
 assert art.evaluate('e=>getComputedStyle(e).animationName')=='cb-cookie-pat'
 check_rigid([0,150,250,500,750,1000])
 assert page.locator('.comic-home-art').evaluate("e=>getComputedStyle(e,'::after').animationName")=='cb-cookie-heart'
 assert page.locator('.toast-container').inner_text()==''
 page.wait_for_timeout(1250)
 assert art.evaluate('e=>getComputedStyle(e).animationName')=='cb-cookie-idle'
 page.locator('.comic-home-art').click();assert page.locator('.cookie-patted').count()==1
 ok('Repeat taps use a rigid lift and heart, then return to idle without a toast')
 page.locator('[data-cookie-motion=toggle]').click()
 assert page.evaluate('PracticeDebug.getState().settings.quiet')
 assert art.evaluate('e=>getComputedStyle(e).animationName')=='none'
 page.locator('.comic-home-art').click();assert art.evaluate('e=>getComputedStyle(e).animationName')=='none'
 page.locator('[data-cookie-motion=toggle]').click()
 page.emulate_media(reduced_motion='reduce');assert art.evaluate('e=>getComputedStyle(e).animationName')=='none'
 page.emulate_media(reduced_motion='no-preference')
 ok('Quiet mode and system Reduce Motion disable all Cookie motion')
 # Use the actual meeting planner UI; sample-only internal context.
 page.locator('[data-act=pack]:visible').first.click()
 page.locator('#pack-title').fill('Team priorities')
 page.locator('#pack-meeting-type').select_option('internal')
 page.locator('#pack-audience').fill('Leadership team')
 page.locator('#pack-objective').fill('Agree on priorities and owners for the next quarter.')
 page.locator('#pack-agenda').fill('our priorities\nresourcing\nnext steps')
 page.locator('[data-act=save-pack]').click()
 expect(page.locator('.next-meeting')).to_contain_text('Leadership team')
 state=page.evaluate('PracticeDebug.getState()')
 seed={'practice.workspace.v1':json.dumps(state)}
 screenshot(page,'home.png')
 ok('Meeting planner still saves internal audience, objective, and agenda')
 page.locator('[data-flow=start]').click()
 expect(page.locator('.clean-brief')).to_be_visible()
 expect(page.locator('.clean-brief')).to_contain_text('Team priorities')
 assert page.locator('.clean-route').inner_text().startswith('Open')
 assert not page.locator('.clean-brief .clean-help').get_attribute('open')
 screenshot(page,'brief.png',True)
 page.locator('[data-conversation=begin]').click()
 assert page.evaluate('FlowDebug.get().ids.length')==3
 expect(page.locator('.dialogue-cue')).to_contain_text('Colleague')
 expect(page.locator('.flow-phrase')).to_contain_text('our priorities')
 assert page.locator('.up-next,.flow-coach,.delivery-key,.flow-resume-note').count()==0
 assert page.locator('.clean-help').get_attribute('open') is None
 assert page.locator('.flow-options').get_attribute('open') is None
 assert page.locator('.voice-change').count()==0
 assert page.locator('[data-flow=speak]').bounding_box()['y']<844
 screenshot(page,'listen.png',True)
 ok('Opening retains internal dialogue; primary action visible without explanatory panels')
 open_details(page,'.clean-help');expect(page.locator('.clean-help')).to_contain_text('not an assessment of your voice')
 page.locator('.clean-help > summary').click()
 open_details(page,'.flow-options');expect(page.locator('#flow-access')).to_be_visible();expect(page.locator('#flow-audio-source')).to_have_value('cloud')
 page.locator('.flow-options > summary').click()
 ok('Optional delivery help and existing ElevenLabs settings remain accessible')
 page.locator('[data-flow=speak]').click()
 assert page.locator('.flow-mini-cookie').evaluate('e=>getComputedStyle(e).animationName')=='none'
 assert page.locator('.clean-input-options').get_attribute('open') is None
 expect(page.locator('[data-stt-toggle]')).not_to_be_checked()
 expect(page.locator('.stt-opt')).to_contain_text('Sends audio to ElevenLabs. Usage charges apply.')
 screenshot(page,'speak.png',True)
 page.locator('[data-stt-toggle]').check();expect(page.locator('[data-stt-toggle]')).to_be_checked()
 assert page.evaluate("sessionStorage.getItem('cookie.stt.consent.v1')")=='yes'
 page.locator('[data-stt-toggle]').uncheck()
 ok('Speaking uses static Cookie and preserves explicit transcription opt-in')
 # Microphone denial remains actionable; do not silently remove errors.
 page.locator('[data-flow=record]').click()
 page.wait_for_timeout(150)
 assert page.locator('.toast-container').inner_text()
 ok('Microphone errors remain visible')
 for i in range(3):
  if i>0:page.locator('[data-flow=speak]').click()
  open_details(page,'.clean-input-options')
  page.locator('#voice-transcript').fill('Thanks for making time. We need discuss the priorities before deciding on the next steps.')
  page.locator('[data-flow=review-text]').click()
  expect(page.locator('.clean-wording-feedback')).to_contain_text('need to discuss')
  assert page.locator('.up-next').count()==0
  assert 'Continuing saves' not in page.locator('.flow-shell').inner_text()
  if i==0:
   screenshot(page,'review.png',True)
   page.locator('[data-flow=edit-words]').click();expect(page.locator('#voice-transcript')).to_be_visible()
   page.locator('#voice-transcript').fill('We need to discuss the priorities before deciding on next steps.')
   page.locator('[data-flow=check-words]').click()
   expect(page.locator('.stt-panel blockquote')).to_contain_text('need to discuss')
  page.locator('[data-flow=next]').click()
 expect(page.locator('.clean-done')).to_be_visible()
 assert page.evaluate('FlowDebug.get().answers.length')==3
 assert page.evaluate('PracticeDebug.getRewards().balance')>=5
 screenshot(page,'done.png',True)
 page.locator('[data-flow=finish]').click()
 ok('Three connected exercises, transcript edits, feedback, and completion rewards work')
 # Real planner selection for focus sessions.
 page.locator('[data-session=duration][data-minutes="30"]').click()
 page.locator('[data-flow=start]').click();page.locator('[data-conversation=begin]').click()
 assert page.evaluate('FlowDebug.get().ids.length')==6
 page.locator('[data-flow=pause]').last.click()
 page.locator('[data-flow=start]').click()
 assert page.evaluate('FlowDebug.get().ids.length')==6
 assert page.locator('.flow-resume-note').count()==0
 page.locator('[data-flow=speak]').click();open_details(page,'.clean-input-options')
 page.locator('#voice-transcript').fill('Saved practice response.')
 page.locator('[data-flow=pause]').last.click()
 page.locator('[data-flow=start]').click()
 open_details(page,'.clean-input-options');expect(page.locator('#voice-transcript')).to_have_value('Saved practice response.')
 ok('30-minute route and save/resume retain answers without repeated notes')
 # Responsive screenshots from fresh in-memory pages.
 for width in [320,390,430,1440]:
  pg=page_for(seed,width)
  def no_overflow():assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  no_overflow()
  im=pg.locator('.comic-home-art > img'); dims=im.evaluate('e=>[e.clientWidth,e.clientHeight,e.naturalWidth,e.naturalHeight]')
  assert abs(dims[0]/dims[1]-dims[2]/dims[3])<.015,dims
  pg.locator('[data-flow=start]').click();pg.locator('[data-conversation=begin]').click();no_overflow()
  pg.locator('[data-flow=speak]').click();no_overflow()
  if width==1440:
   pg.locator('[data-flow=back]').click();screenshot(pg,'desktop.png',True)
  pg.close()
 ok('No horizontal overflow at 320, 390, 430, or 1440px; artwork proportions remain intact')
 assert not errors,errors
 ok('No JavaScript page errors across the tested flows')
 browser.close()
(ROOT/'CLEAN-BROWSER-RESULTS.json').write_text(json.dumps({'checks':len(results),'passed':results,'mode':'In-memory Chromium, mocked storage and microphone capability; no provider calls or physical iPhone test.'},indent=2))
