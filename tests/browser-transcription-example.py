# Optional browser integration test; not passed in the build environment because navigation was blocked.
from playwright.sync_api import sync_playwright, expect
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
from threading import Thread
import json, io, wave
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(Path('public').resolve())))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
# Actual valid but silent WAV, used only with mocked provider.
buf=io.BytesIO()
with wave.open(buf,'wb') as wav:
 wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(16000);wav.writeframes(b'\0\0'*1600)
file={'name':'practice.wav','mimeType':'audio/wav','buffer':buf.getvalue()}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block',permissions=['microphone'])
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 calls=[];mode=['ok'];held=[]
 def reply(route):
  calls.append({'type':route.request.headers.get('content-type'),'size':len(route.request.post_data_buffer or b''),'authorization':route.request.headers.get('authorization')})
  if mode[0]=='hold':held.append(route);return
  if mode[0]=='fail':route.fulfill(status=502,json={'error':'Check Speech to Text access.'});return
  route.fulfill(status=200,json={'text':'Um, we need discuss the assumptions.','source':'elevenlabs_scribe_v2'})
 page.route('**/.netlify/functions/transcribe',reply)
 page.goto(url);expect(page.locator('[data-flow=start]')).to_be_visible();assert not errors,errors
 page.evaluate("sessionStorage.setItem('cookie.audio.access','fake-access-passphrase-32-chars')")
 page.locator('[data-flow=start]').click();page.locator('[data-conversation=begin]').click();page.locator('[data-flow=speak]').click()
 expect(page.locator('[data-stt-toggle]')).not_to_be_checked()
 page.locator('#voice-own-file').set_input_files(file)
 expect(page.locator('[data-stt=start]')).to_be_visible();assert not calls
 page.once('dialog',lambda d:d.accept());page.locator('[data-stt=start]').click()
 expect(page.locator('#voice-transcript')).to_have_value('Um, we need discuss the assumptions.');assert len(calls)==1 and calls[0]['type']=='audio/wav';assert calls[0]['authorization'].startswith('Bearer fake-')
 print('PASS: explicit consent, original recording upload, editable transcript')
 page.locator('#voice-transcript').fill('We need discuss the assumptions.');page.locator('[data-flow=check-words]').click();expect(page.locator('.stt-panel blockquote')).to_contain_text('We need discuss');page.screenshot(path='/mnt/data/cookie-transcription-review.png',full_page=True)
 print('PASS: editable transcript and existing feedback')
 page.locator('[data-flow=retry]').click();expect(page.locator('[data-stt-toggle]')).to_be_checked()
 page.locator('#voice-own-file').set_input_files(file);expect(page.locator('#voice-transcript')).to_have_value('Um, we need discuss the assumptions.');assert len(calls)==2
 print('PASS: later takes automatically transcribed')
 page.locator('[data-flow=next]').click();page.locator('[data-flow=speak]').click()
 # Actual MediaRecorder flow with Chromium fake microphone; response remains mocked.
 page.locator('[data-flow=record]').click();expect(page.locator('[data-flow=record]')).to_have_attribute('aria-label','Stop recording');page.wait_for_timeout(850);page.locator('[data-flow=record]').click();expect(page.locator('#voice-transcript')).to_have_value('Um, we need discuss the assumptions.',timeout=12000);assert len(calls)==3 and calls[-1]['size']>0
 print('PASS: microphone stop triggers transcription')
 page.locator('[data-flow=retry]').click();mode[0]='fail';page.locator('#voice-own-file').set_input_files(file);expect(page.locator('.stt-error')).to_contain_text('Check Speech to Text access.');assert len(calls)==4;page.locator('#voice-transcript').fill('This is manual fallback.');page.locator('[data-flow=check-words]').click();expect(page.locator('.stt-panel blockquote')).to_contain_text('manual fallback')
 print('PASS: provider failure leaves recording and manual feedback available')
 page.locator('[data-flow=retry]').click();mode[0]='hold';page.locator('#voice-own-file').set_input_files(file);expect(page.locator('.stt-status')).to_contain_text('Transcribing');page.locator('[data-stt=cancel]').click();expect(page.locator('#voice-transcript')).not_to_have_attribute('readonly','');page.locator('#voice-transcript').fill('Manual edit after cancellation.');
 if held:
  try: held[-1].fulfill(status=200,json={'text':'Stale response'})
  except Exception: pass
 page.wait_for_timeout(300);expect(page.locator('#voice-transcript')).to_have_value('Manual edit after cancellation.');assert not errors,errors
 print('PASS: cancel and stale result protection')
 page.locator('[data-flow=retry]').click();page.locator('[data-stt-toggle]').uncheck();mode[0]='ok';before=len(calls);page.locator('#voice-own-file').set_input_files(file);expect(page.locator('[data-stt=start]')).to_be_visible();assert len(calls)==before;assert not errors,errors
 print('PASS: opt-out prevents automatic upload')
 browser.close()
server.shutdown()
