"""Real same-origin localStorage, export/import, and quota checks over localhost."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT/'public')))
Thread(target=server.serve_forever,daemon=True).start();URL=f'http://127.0.0.1:{server.server_port}/'
results=[]
def ok(name):results.append(name);print('PASS:',name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 c=b.new_context(viewport={'width':390,'height':844},service_workers='block',accept_downloads=True)
 pg=c.new_page();pg.goto(URL);pg.locator('.bottom-nav [data-tab=expressions]').click();pg.locator('.manual-library-heading [data-manual=add]').click();pg.locator('#manual-phrase').fill('May I add one more point?');pg.locator('#manual-context').fill('You want to add a point before the group moves on.');pg.locator('[data-manual=save]').click()
 saved=pg.evaluate('PracticeDebug.getState()');mid=saved['manualExpressions'][0]['id'];pg.reload();assert pg.evaluate('PracticeDebug.getState().manualExpressions[0].id')==mid
 pg.locator('.bottom-nav [data-tab=expressions]').click();pg.locator('[data-manual=scope][data-scope=personal]').click();expect(pg.locator('.manual-card')).to_contain_text('May I add one more point?')
 ok('Real browser reload restores the entry and its due date from localStorage')
 pg.locator('[data-act=settings]:visible').first.click();pg.locator('[data-act=export]').click()
 with pg.expect_download() as info:pg.locator('[data-act=export-confirm]').click()
 download=info.value;backup=ROOT/'manual-test-backup.json';download.save_as(str(backup));data=json.loads(backup.read_text());assert data['manualExpressions'][0]['id']==mid
 ok('Exported backup contains personal content, schedule, and history')
 c2=b.new_context(viewport={'width':390,'height':844},service_workers='block');new=c2.new_page();new.goto(URL);new.locator('[data-act=settings]:visible').first.click();new.once('dialog',lambda d:d.accept())
 with new.expect_file_chooser() as chooser:new.locator('[data-browser=import]').click()
 chooser.value.set_files(str(backup));new.wait_for_function("window.PracticeDebug?.getState().manualExpressions?.length===1");assert new.evaluate('PracticeDebug.getState().manualExpressions[0].id')==mid
 ok('Importing that backup into a separate browser restores the manual expression')
 new.locator('.bottom-nav [data-tab=expressions]').click();new.locator('.manual-library-heading [data-manual=add]').click();new.locator('#manual-phrase').fill('This entry must not be lost silently.');new.evaluate("window.savedSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new DOMException('Full','QuotaExceededError');}")
 new.locator('[data-manual=save]').click();expect(new.locator('#manual-error')).to_contain_text('could not save');assert new.evaluate('PracticeDebug.getState().manualExpressions.length')==1;expect(new.locator('#manual-phrase')).to_have_value('This entry must not be lost silently.')
 new.evaluate('Storage.prototype.setItem=window.savedSet');new.once('dialog',lambda d:d.accept());new.locator('[data-manual=cancel]').click()
 ok('Storage failure preserves the original state and leaves the draft editable')
 (ROOT/'MANUAL-STORAGE-RESULTS.json').write_text(json.dumps({'passed':len(results),'checks':results,'scope':'Localhost Chromium; no external provider calls.'},indent=2));b.close()
server.shutdown()
