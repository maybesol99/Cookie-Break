"""Local Chromium UI tests. Synthetic storage and network/media mocks; no providers called."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json
ROOT=Path(__file__).resolve().parents[1]; HTML=(ROOT/'public/index.html').read_text();OUT=ROOT/'screenshots-manual';OUT.mkdir(exist_ok=True)
INIT="""seed=>{for(const key of ['localStorage','sessionStorage']){const m=new Map(Object.entries(key==='localStorage'?seed:{}));Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()},configurable:true});}}"""
results=[]
def ok(name):results.append(name);print('PASS:',name,flush=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block')
 errors=[]
 def open_page(seed=None):
  pg=ctx.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.route('**/*',lambda route:route.abort())
  pg.evaluate(INIT,seed or {});pg.set_content(HTML,wait_until='domcontentloaded');expect(pg.locator('[data-flow=start]')).to_be_visible();return pg
 def nav(pg):pg.locator('.bottom-nav [data-tab=expressions]').click()
 def state(pg):return pg.evaluate('PracticeDebug.getState()')
 def shot(pg,name):
  pg.wait_for_function("!document.querySelector('#toast-root')?.textContent.trim()",timeout=6000)
  pg.screenshot(path=str(OUT/name),full_page=True,animations='disabled')
 pg=open_page();nav(pg)
 pg.locator('[data-manual=scope][data-scope=personal]').click()
 expect(pg.locator('.manual-empty')).to_contain_text('Make room for your own words')
 pg.locator('.manual-library-heading [data-manual=add]').click()
 expect(pg.locator('#manual-form')).to_be_visible();expect(pg.locator('#manual-review')).to_be_checked()
 pg.locator('[data-manual=save]').click();assert not state(pg)['manualExpressions']
 ok('Personal collection, accessible editor, and blank-phrase validation work')
 phrase='Could we take a step back and look at the bigger picture?'
 context='The team is focused on details. Bring the discussion back to the main goal.'
 pg.locator('#manual-phrase').fill(phrase);pg.locator('#manual-context').fill(context)
 shot(pg,'add-mobile.png')
 pg.locator('[data-manual=save]').click()
 expect(pg.locator('.manual-expression')).to_contain_text(phrase)
 saved=state(pg);id=saved['manualExpressions'][0]['id'];assert id in saved['saved'];assert saved['reviews'][id]['repetitions']==0
 assert pg.evaluate('PracticeDebug.getRewards().balance')==0
 ok('Saving registers expression, makes it due, and awards no mangoes')
 pg.locator('[data-act=close-modal]').click();shot(pg,'library-mobile.png')
 pg.locator('.manual-card [data-act=lesson]').click();pg.locator('[data-manual=practice]').click()
 expect(pg.locator('.flow-phrase')).to_contain_text(phrase)
 expect(pg.locator('.dialogue-cue')).to_contain_text('Your context')
 assert 'Banker' not in pg.locator('.flow-shell').inner_text()
 shot(pg,'practice-mobile.png')
 pg.locator('[data-flow=speak]').click();expect(pg.locator('[data-stt-toggle]')).to_be_visible()
 pg.locator('.clean-input-options summary').click() if pg.locator('.clean-input-options').get_attribute('open') is None else None
 pg.locator('#voice-transcript').fill(phrase);pg.locator('[data-flow=review-text]').click()
 expect(pg.locator('.flow-wording')).to_be_visible();pg.locator('[data-flow=next]').click();expect(pg.locator('.flow-done')).to_be_visible();pg.locator('[data-flow=finish]').click()
 assert any(a.get('step',{}).get('lessonId')==id for s in state(pg)['sessions'] for a in s['answers'])
 ok('Manual phrase enters Listen/Speak/Review, retains transcription toggle, and saves practice')
 nav(pg);pg.locator('.manual-card [data-act=lesson]').click();pg.locator('#modal-root [data-manual=edit]').click()
 pg.locator('#manual-context').fill(context+' Keep the tone constructive.');pg.locator('[data-manual=save]').click()
 assert state(pg)['reviews'][id]['dueAt']==saved['reviews'][id]['dueAt']
 pg.locator('[data-act=close-modal]').click()
 # Reload into a fresh browser context and validate installed manual content.
 snapshot=state(pg);new=open_page({'practice.workspace.v1':json.dumps(snapshot)});nav(new);new.locator('[data-manual=scope][data-scope=personal]').click()
 expect(new.locator('.manual-card')).to_have_count(1);assert state(new)['manualExpressions'][0]['phrase']==phrase
 ok('Context-only edits preserve schedule and reopening restores expressions and history')
 new.locator('.manual-library-heading [data-manual=add]').click();new.locator('#manual-phrase').fill(phrase.upper())
 new.locator('[data-manual=save]').click();expect(new.locator('#manual-error')).to_contain_text('already in your library');assert len(state(new)['manualExpressions'])==1
 new.locator('[data-manual=open-duplicate]').click();expect(new.locator('.manual-expression')).to_contain_text(phrase)
 ok('Duplicate prevention opens the existing expression without another review card')
 new.locator('#modal-root [data-manual=edit]').click();new.locator('#manual-phrase').fill('Could we step back for a moment?');expect(new.locator('#manual-review-change')).to_be_visible();new.locator('[data-manual=save]').click();assert state(new)['manualExpressions'][0]['revision']==2
 new.locator('[data-act=close-modal]').click()
 ok('Wording edits explicitly restart the review schedule')
 new.locator('.manual-library-heading [data-manual=add]').click();new.locator('#manual-phrase').fill('Thanks for bringing that up.');new.locator('#manual-review').uncheck();new.locator('[data-manual=save]').click();library_only=state(new)['manualExpressions'][1]['id'];assert library_only not in state(new)['saved'];new.locator('[data-act=close-modal]').click()
 ok('Library-only saving does not enter the active review queue')
 # Actual recall flow: start with just a manual due item in isolated fixture.
 seed=state(new);seed['saved']=[id];seed['reviews'][id]['dueAt']=0
 recall=open_page({'practice.workspace.v1':json.dumps(seed)});nav(recall);recall.locator('[data-act=review-start]').click()
 expect(recall.locator('.review-prompt')).to_contain_text('The team is focused on details')
 assert 'Could we step back for a moment?' not in recall.locator('.modal-body').inner_text()
 recall.locator('[data-act=review-reveal]').click();expect(recall.locator('.review-answer')).to_contain_text('Could we step back for a moment?')
 recall.locator('[data-act=review-rate][data-rating=easy]').click();assert state(recall)['reviews'][id]['repetitions']==1
 ok('Recall hides the phrase until reveal, then schedules the next review')
 # Stored user strings render as text, not HTML, including detail and practice pages.
 new.bring_to_front()
 new.locator('.manual-library-heading [data-manual=add]').click();attack='<img src=x onerror="window.injected=true"> Thank you.'
 new.locator('#manual-phrase').fill(attack);new.locator('[data-manual=save]').click();expect(new.locator('.manual-expression')).to_contain_text(attack);assert new.evaluate('window.injected') is None
 new.locator('[data-manual=delete]').click();new.locator('[data-manual=delete-confirm]').click();assert len(state(new)['manualExpressions'])==2
 ok('Literal markup stays text, and confirmed deletion removes only the chosen item')
 # Editing cancellation protects against accidental losses.
 new.locator('.manual-library-heading [data-manual=add]').click();new.locator('#manual-phrase').fill('Unsaved words')
 new.once('dialog',lambda d:d.dismiss());new.locator('[data-manual=cancel]').click();expect(new.locator('#manual-form')).to_be_visible()
 new.once('dialog',lambda d:d.accept());new.locator('[data-manual=cancel]').click();expect(new.locator('#manual-form')).to_have_count(0)
 ok('Unsaved changes require confirmation before closing')
 for width in (320,390,430,1440):
  new.set_viewport_size({'width':width,'height':844});assert new.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  new.locator('.manual-library-heading [data-manual=add]').click();assert new.evaluate('document.documentElement.scrollWidth<=innerWidth+1');new.locator('[data-manual=cancel]').click()
 new.set_viewport_size({'width':1440,'height':1000});shot(new,'library-desktop.png')
 ok('Expression collection and editor fit 320/390/430/1440-pixel layouts')
 assert not errors,errors;ok('No uncaught browser errors')
 (ROOT/'MANUAL-BROWSER-RESULTS.json').write_text(json.dumps({'passed':len(results),'checks':results,'limits':'Chromium emulation only. No live cloud voice, microphone, physical iPhone, or Safari test.'},indent=2))
 browser.close()
