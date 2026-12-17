# In-memory browser checks. No navigation, external API, real microphone or storage.
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import io,wave
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':844});page.set_default_timeout(5000)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.evaluate('''()=>{for(const key of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()},configurable:true});}}''')
 page.set_content(Path('public/index.html').read_text(),wait_until='domcontentloaded',timeout=10000)
 art=page.locator('.comic-home-art .approved-art');expect(art).to_be_visible();assert art.evaluate('(e)=>getComputedStyle(e).animationName')=='cb-cookie-breathe'
 print('PASS: home has gentle animation')
 page.locator('.comic-home-art').click();assert art.evaluate('(e)=>getComputedStyle(e).animationName')=='cb-cookie-pat';assert page.locator('.comic-home-art').evaluate("e=>getComputedStyle(e,'::after').animationName")=='cb-cookie-heart'
 print('PASS: tap triggers reaction and heart')
 page.emulate_media(reduced_motion='reduce');assert art.evaluate('(e)=>getComputedStyle(e).animationName')=='none'
 page.emulate_media(reduced_motion='no-preference');page.evaluate("document.body.classList.add('quiet-mode')");assert art.evaluate('(e)=>getComputedStyle(e).animationName')=='none'
 page.evaluate("document.body.classList.remove('quiet-mode')")
 print('PASS: quiet mode and reduced motion suppress animation')
 page.locator('[data-flow=start]').click();page.locator('[data-conversation=begin]').click()
 for i in range(3):
  expect(page.locator('.flow-mini-cookie')).to_be_visible();assert page.locator('.flow-mini-cookie').evaluate('(e)=>getComputedStyle(e).animationName')=='cb-cookie-nod'
  page.locator('[data-flow=speak]').click();expect(page.locator('[data-stt-toggle]')).to_be_visible()
  # CSS state check; actual recording transition is covered by existing client logic tests.
  page.locator('.flow-mini-cookie').evaluate("e=>e.classList.add('cb-cookie-listening')")
  assert page.locator('.flow-mini-cookie').evaluate('(e)=>getComputedStyle(e).animationName')=='cb-cookie-listen'
  page.locator('#voice-transcript').fill('Thanks for making time. I would like to clarify the options and agree on the next steps.');page.locator('[data-flow=review-text]').click()
  expect(page.locator('[data-flow=next]')).to_be_visible();page.locator('[data-flow=next]').click()
 print('PASS: three exercises, transcription control and next-step flow retained')
 expect(page.locator('.flow-done-cookie')).to_be_visible();assert page.locator('.flow-done-cookie').evaluate('(e)=>getComputedStyle(e).animationName')=='cb-cookie-celebrate'
 print('PASS: session completion animates Cookie')
 assert not errors, errors
 b.close()
