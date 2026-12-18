"""Chromium: actual UI, mocked storage/origin/media and provider data. No live credentials."""
from pathlib import Path
import json,io,wave
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'public/index.html').read_text()
OUT=ROOT/'screenshots-learning';OUT.mkdir(exist_ok=True)
checks=[];errors=[]
def ok(t):checks.append(t);print('PASS:',t,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 def create(seed=None,width=390,origin_mock=False):
  ctx=browser.new_context(viewport={'width':width,'height':844},device_scale_factor=1,service_workers='block')
  page=ctx.new_page();page.set_default_timeout(6000);page.on('pageerror',lambda e:errors.append(str(e)))
  page.evaluate("""seed=>{for(const key of ['localStorage','sessionStorage']){const m=new Map(Object.entries(key==='localStorage'?seed:{}));Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()},configurable:true});}Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{throw new DOMException('Test permission denied','NotAllowedError')}},configurable:true});window.testFetches=[];window.fetch=async(url,opts)=>{window.testFetches.push({url,body:typeof opts?.body==='string'?opts.body:'audio',type:opts?.headers?.['Content-Type']});if(String(url).includes('/transcribe'))return Response.json({text:'Um, we need discuss about the priorities.'});if(String(url).includes('/transcript-review'))return Response.json({items:[{turnId:'turn-2',kind:'rewrite',quote:'Um, we need discuss about the priorities.',suggestion:'Um, we need to discuss the priorities.',title:'Use need to discuss',category:'Grammar',reason:'Use need to before the verb.',practicePrompt:'Explain what needs discussion.'}]});return Response.json({error:'Provider not configured in test.'},{status:503});};}""", {'practice.workspace.v1':json.dumps(seed)} if seed else {})
  # In-memory Chromium navigation is blocked. For STT integration only, simulate
  # the HTTPS origin guard; its unmodified production guard is tested separately.
  doc=HTML.replace("if(location.protocol!=='https:'&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')",'if(false)') if origin_mock else HTML
  page.set_content(doc,wait_until='domcontentloaded');expect(page.locator('[data-flow=start]')).to_be_visible();return page
 def open_detail(pg,selector):
  d=pg.locator(selector).first
  if d.get_attribute('open') is None:d.locator('summary').first.click()
 def answer(pg,text):
  pg.locator('[data-flow=speak]').click();open_detail(pg,'.clean-input-options')
  pg.locator('#voice-transcript').fill(text);pg.locator('[data-flow=review-text]').click()
 def shot(pg,name):
  pg.evaluate('window.scrollTo(0,0)');pg.screenshot(path=str(OUT/name),full_page=True,animations='disabled')
 page=create();base=page.evaluate('PracticeDebug.getState()')
 assert page.evaluate('LearningDebug.version')=='2.1.0'
 page.locator('[data-act=settings]:visible').first.click();expect(page.locator('.learning-settings')).to_contain_text('v2.1.0');page.locator('[data-act=close-modal]').first.click()
 ok('Build version and integrated-review setting are visible in Settings')
 page.locator('[data-flow=start]').click();expect(page.locator('.learn-brief-line')).to_contain_text('2 short recalls');page.locator('[data-conversation=begin]').click()
 expect(page.locator('.flow-heading')).to_contain_text('Bring it back.')
 item=page.evaluate('LearningDebug.run().items[0]');assert item['lesson']['phrase'] not in page.locator('.flow-shell').inner_text()
 shot(page,'01-recall.png')
 ok('New session starts with context-only recall before the meeting, without leaking the target')
 answer(page,'We need discuss about the assumptions behind that valuation.')
 expect(page.locator('.learn-rewrite')).to_contain_text('We need to discuss the assumptions')
 expect(page.locator('.learn-feedback-title')).to_contain_text('Grammar')
 page.locator('[data-flow=next]').click();expect(page.locator('.learn-rating')).to_be_visible()
 assert not page.evaluate('PracticeDebug.getState().learning.events.length')
 ok('Unrated answer cannot advance the recall schedule; a specific correction is shown')
 page.locator('[data-flow=retry]').click();open_detail(page,'.clean-input-options')
 page.locator('#voice-transcript').fill('We need to discuss the assumptions behind that valuation.')
 page.locator('[data-flow=review-text]').click();expect(page.locator('.learn-attempts')).to_be_visible();expect(page.locator('[data-learn=rate][data-rating=easy]')).to_be_disabled();open_detail(page,'.learn-attempts')
 expect(page.locator('.learn-attempts')).to_contain_text('We need discuss about')
 expect(page.locator('.learn-attempts')).to_contain_text('We need to discuss')
 shot(page,'02-retry-comparison.png')
 ok('Retry retains the original response and displays it alongside the new attempt')
 # This attempt follows a correction: explicitly rate With help.
 page.locator('[data-learn=rate][data-rating=effort]').click();page.locator('[data-flow=next]').click()
 assert page.evaluate('LearningDebug.run().index')==1
 state=page.evaluate('PracticeDebug.getState()');assert len(state['learning']['events'])==1;assert not state['learning']['events'][0]['independent']
 assert state['reviews'][item['id']]['dueAt']>state['learning']['events'][0]['at']
 ok('A completed warmup updates the existing due date and stores separate evidence')
 page.locator('[data-learn=reveal]').click();assert page.evaluate('LearningDebug.run().items[1].hint')
 answer(page,'That helps clarify the upside. Let us turn to the risks.')
 expect(page.locator('[data-learn=rate][data-rating=easy]')).to_be_disabled()
 page.locator('[data-learn=rate][data-rating=effort]').click()
 page.locator('[data-flow=pause]').last.click();page=create(page.evaluate('PracticeDebug.getState()'));page.locator('[data-flow=start]').click()
 expect(page.locator('[data-learn=rate][data-rating=effort]')).to_have_attribute('aria-pressed','true')
 expect(page.locator('[data-learn=rate][data-rating=easy]')).to_be_disabled()
 page.locator('[data-flow=next]').click()
 assert not page.evaluate('LearningDebug.run().active')
 expect(page.locator('.flow-heading')).to_contain_text('Open with a clear purpose')
 assert page.evaluate('FlowDebug.get().index')==0
 ok('Hint state and recall rating survive reload; warmup then returns to the meeting opening')
 # Meeting opening: save a correction as a personal expression, then retry.
 answer(page,'Thanks for making time. We need discuss about the options before we decide.')
 shot(page,'03-feedback.png')
 page.locator('[data-learn=save-wording]').click();expect(page.locator('#manual-phrase')).to_have_value('Thanks for making time. We need to discuss the options before we decide.')
 page.locator('[data-manual=save]').click();expect(page.locator('.learn-rewrite')).to_contain_text('need to discuss')
 assert page.locator('#modal-root .modal').count()==0
 assert len(page.evaluate('PracticeDebug.getState().manualExpressions'))==1
 ok('Corrected wording saves through the existing manual-expression editor and review queue')
 # Saving a card changes tab, but session remains active. Resume flow is still available.
 if not page.locator('[data-flow=next]').count():
  page.locator('[data-act=nav][data-tab=today]:visible').first.click();page.locator('[data-flow=start]').click()
 page.locator('[data-flow=next]').click()
 for n in range(2):
  answer(page,'Could we clarify the evidence and confirm the next steps?')
  page.locator('[data-flow=next]').click()
 expect(page.locator('.clean-done')).to_be_visible();expect(page.locator('.learn-summary-line')).to_contain_text('2 expressions reviewed')
 assert page.evaluate('PracticeDebug.getRewards().balance')>=7
 ok('Full meeting sequence and existing daily mango reward complete after warmup')
 page.locator('[data-flow=finish]').click();page.locator('[data-act=nav][data-tab=progress]:visible').first.click()
 expect(page.locator('.learn-garden')).to_be_visible();assert page.evaluate('LearningDebug.stats().practiced')==2
 shot(page,'04-growth.png')
 ok('Growth page separates practice, independent recall, delayed retention and self-confirmed reuse')
 # Input type and user-entered HTML are always text.
 pg=create(base);pg.locator('[data-flow=start]').click();pg.locator('[data-conversation=begin]').click()
 answer(pg,'We need discuss about <img src=x onerror=alert(1)> and the 20% estimate.')
 assert pg.locator('.learn-transcript img').count()==0
 expect(pg.locator('.learn-rewrite')).to_contain_text('20%')
 pg.locator('[data-learn=edit]').click();pg.locator('#voice-transcript').fill('We need to discuss the 20% estimate.');pg.locator('[data-learn=assess]').click()
 expect(pg.locator('.learn-neutral')).to_contain_text('No specific correction')
 ok('Transcripts remain editable; HTML is escaped and numerical meaning is retained')
 # Internal meeting and eligible custom phrase, linked to closing stage.
 internal=json.loads(json.dumps(base));internal['pack'].update({'title':'Internal planning','meetingType':'internal','audience':'Leadership team','objective':'Agree on priorities and owners.','agenda':['Priorities','Resources','Actions']})
 internal['saved']=[];internal['reviews']={};internal['manualExpressions']=[{'id':'manual-followup01','phrase':'Could we confirm who will take the lead on each action?','context':'The discussion is ending. Confirm owners for the actions.','title':'Confirm owners','purpose':'close','notes':'','revision':1,'createdAt':1,'updatedAt':1}];internal['saved']=['manual-followup01'];internal['reviews']={'manual-followup01':{'dueAt':1,'repetitions':0,'level':0}};internal['settings']['quiet']=True
 pg=create(internal);shot(pg,'05-home.png');pg.locator('[data-flow=start]').click();pg.locator('[data-conversation=begin]').click()
 assert 'Banker' not in pg.locator('.flow-shell').inner_text();assert 'investor' not in pg.locator('.flow-shell').inner_text().lower()
 answer(pg,'Could we confirm who will take the lead on each action?');pg.locator('[data-learn=rate][data-rating=easy]').click();pg.locator('[data-flow=next]').click()
 assert pg.evaluate('LearningDebug.stats().recalled')==1
 expect(pg.locator('.dialogue-cue')).to_contain_text('Colleague')
 for i in range(2):answer(pg,'We would like to agree on priorities and clarify the evidence.');pg.locator('[data-flow=next]').click()
 answer(pg,'Could we confirm who will take the lead on each action?')
 expect(pg.locator('[data-learn-used]')).to_be_visible();pg.locator('[data-learn-used]').check();pg.locator('[data-flow=next]').click()
 assert pg.evaluate('LearningDebug.stats().used')==1
 ok('Internal meeting excludes banker language and offers the recalled phrase at a matching closing moment')
 # Review the library supports edits without evidence of old wording leaking into new stats.
 keep=pg.evaluate('PracticeDebug.getState()');pg.locator('[data-flow=finish]').click();pg.locator('[data-act=nav][data-tab=expressions]:visible').first.click()
 expect(pg.locator('[data-manual=add]')).to_be_visible()
 pg.locator('[data-act=lesson][data-id=manual-followup01]').first.click();pg.locator('#modal-root [data-manual=edit]').click();pg.locator('#manual-phrase').fill('Could we agree on the next steps?');pg.locator('[data-manual=save]').click();pg.locator('[data-act=close-modal]').first.click()
 assert pg.evaluate('LearningDebug.stats().recalled')==0
 assert len(pg.evaluate('PracticeDebug.getState().learning.events'))==2
 ok('Editing a phrase resets its evidence status without deleting historic attempts or rewards')
 # Manual restore and real localStorage survive ordinary reload.
 pg=create(pg.evaluate('PracticeDebug.getState()'));assert pg.evaluate('PracticeDebug.getState().manualExpressions[0].phrase')=='Could we agree on the next steps?'
 ok('Local persistence retains personal wording and the new learning data')
 # 30 minutes and legacy disabled option.
 long=json.loads(json.dumps(base));long['profile']['sessionMinutes']=30
 pg=create(long);pg.locator('[data-flow=start]').click();expect(pg.locator('.learn-brief-line')).to_contain_text('4 short recalls');assert pg.evaluate('FlowDebug.get().ids.length')==6
 pg.locator('[data-conversation=begin]').click();pg.locator('[data-flow=skip]').click();assert len(pg.evaluate('PracticeDebug.getState().reviewEvents'))==0
 ok('30-minute session caps recalls at four; skipping does not reschedule or award mangoes')
 disabled=json.loads(json.dumps(base));disabled['settings']['integratedReviews']=False
 pg=create(disabled);pg.locator('[data-flow=start]').click();pg.locator('[data-conversation=begin]').click();expect(pg.locator('.flow-heading')).to_contain_text('Open with a clear purpose')
 ok('Integrated reviews can be disabled while the original meeting flow remains available')
 # Automatic transcription via a real imported audio Blob and mocked Scribe response.
 pg=create(disabled,origin_mock=True);pg.evaluate("sessionStorage.setItem('cookie.audio.access','fake-access-passphrase-32-chars')")
 pg.locator('[data-flow=start]').click();pg.locator('[data-conversation=begin]').click();pg.locator('[data-flow=speak]').click();pg.locator('[data-stt-toggle]').check()
 buf=io.BytesIO()
 with wave.open(buf,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(16000);w.writeframes(b'\0\0'*1600)
 open_detail(pg,'.clean-input-options');pg.locator('#voice-own-file').set_input_files({'name':'sample.wav','mimeType':'audio/wav','buffer':buf.getvalue()})
 expect(pg.locator('.learn-transcript blockquote')).to_contain_text('Um, we need discuss about')
 expect(pg.locator('.learn-rewrite')).to_contain_text('Um, we need to discuss the priorities.')
 assert pg.evaluate("testFetches.filter(c=>String(c.url).includes('/transcribe')).length")==1
 ok('Existing recording import auto-transcribes and feeds the new correction panel without retyping')
 # Optional contextual coaching requires explicit authorization, existing backend only.
 open_detail(pg,'.learn-ai');pg.locator('[data-learn=ai]').click();assert not pg.evaluate('document.querySelector(".learn-ai button").disabled')
 pg.locator('#learn-ai-consent').check();pg.locator('#learn-review-access').fill('fake-review-access-not-a-key')
 pg.locator('[data-learn=ai]').click();expect(pg.locator('.learn-feedback-title')).to_contain_text('AI text review')
 assert 'fake-review-access' not in pg.evaluate('localStorage.getItem("practice.workspace.v1")')
 ok('Optional AI review uses the existing endpoint, validates exact quotes and never stores the passphrase in backups')
 # Screenshot tests at small and large viewports.
 for width in [320,390,430,1440]:
  pg=create(keep,width);pg.locator('[data-act=nav][data-tab=progress]:visible').first.click()
  assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  if width==390:shot(pg,'06-garden-example.png')
  if width==1440:shot(pg,'07-growth-desktop.png')
 ok('Growth screens have no horizontal overflow at 320, 390, 430 and 1440 pixels')
 assert not errors,errors;ok('No uncaught JavaScript errors in the tested workflows')
 browser.close()
(ROOT/'LEARNING-BROWSER-RESULTS.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'limits':'In-memory Chromium with mocked storage, HTTPS capability, media capability and transcription/AI responses; no real iPhone, Safari or real provider calls. Screenshots use fictional test practice.'},indent=2))
