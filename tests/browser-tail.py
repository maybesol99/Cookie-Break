"""Tail-only rendering checks; screenshots are actual Chromium frames.
No external service calls. Not a physical iPhone or Safari test.
"""
from pathlib import Path
import io,json,math,re,hashlib
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'public/index.html').read_text()
OUT=ROOT/'screenshots-tail';OUT.mkdir(exist_ok=True)
INIT="""()=>{for(const key of ['localStorage','sessionStorage']){const m=new Map();Object.defineProperty(window,key,{value:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()},configurable:true});}}"""
checks=[];errors=[];pixels=[]
def ok(s):checks.append(s);print('PASS:',s,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def create(width=390,scale=2):
  page=b.new_page(viewport={'width':width,'height':844},device_scale_factor=scale)
  page.set_default_timeout(6000)
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/*',lambda r:r.abort());page.evaluate(INIT)
  page.set_content(HTML,wait_until='load')
  expect(page.locator('.cb-tail-wag')).to_be_visible()
  return page
 def frame(page,ms):
  page.locator('.cb-tail-wag').evaluate('(e,t)=>{const a=e.getAnimations()[0];a.pause();a.currentTime=t}',ms)
  return Image.open(io.BytesIO(page.locator('.comic-home-art').screenshot())).convert('RGB')
 def check_same_face(a,c):
  d=ImageChops.difference(a,c);box=d.getbbox()
  assert box is not None,'Tail did not move'
  # The whole right 75% (body, face, eyes, paws and mango) must be byte-identical.
  assert box[2]<=math.ceil(a.width*114/467)+2,box
  assert box[1]>=math.floor(a.height*134/281)-2,box
  assert box[3]<=math.ceil(a.height*233/281)+2,box
  assert not ImageChops.difference(a.crop((int(a.width*.25),0,a.width,a.height)),c.crop((int(c.width*.25),0,c.width,c.height))).getbbox()
  return box
 pg=create();base=frame(pg,0);peak=frame(pg,560);box=check_same_face(base,peak)
 base.save(OUT/'tail-rest.png');peak.save(OUT/'tail-wag.png')
 ok('Tail visibly moves; face, eyes, paws, mango and speech bubble remain pixel-identical')
 assert pg.locator('.comic-home-art > .approved-art').evaluate('e=>[getComputedStyle(e).animationName,getComputedStyle(e).transform]')==['none','none']
 original=re.search(r'window\.ApprovedCookie=(\{.*?\});',HTML,re.S)
 assert hashlib.sha256(original.group(1).encode()).hexdigest()=='7aedb3dfbb860a628dbbee9db5d0f2af2357153e7bfd36aec7224adb33bc5a1d'
 ok('Original image data unchanged; static illustration has no animation or transform')
 for t in [0,280,560,840,1120,1680,2240,2799]:
  m=pg.locator('.cb-tail-wag').evaluate('(e,t)=>{const a=e.getAnimations()[0];a.pause();a.currentTime=t;const m=new DOMMatrix(getComputedStyle(e).transform);return [m.a,m.b,m.c,m.d]}',t)
  assert abs(math.hypot(m[0],m[1])-1)<.00002 and abs(math.hypot(m[2],m[3])-1)<.00002
  assert abs(m[0]*m[2]+m[1]*m[3])<.00002
 ok('Tail rotates without scale, skew or mesh distortion at eight points in its cycle')
 pg.locator('.cb-tail-wag').evaluate('e=>e.getAnimations().forEach(a=>a.cancel())')
 pg.locator('.comic-home-art').click()
 assert pg.locator('.cb-tail-wag').evaluate('e=>getComputedStyle(e).animationName')=='cb-tail-hello'
 pg.locator('.comic-home-art').evaluate('e=>clearTimeout(e.cbPatTimer)')
 a=frame(pg,0);c=frame(pg,300);check_same_face(a,c)
 pg.locator('.cb-tail-wag').evaluate('e=>e.getAnimations().forEach(a=>a.cancel())')
 pg.locator('.comic-home-art').click()
 assert pg.locator('.comic-home-art').evaluate("e=>getComputedStyle(e,'::after').content")=='none'
 pg.wait_for_timeout(1300)
 assert pg.locator('.cb-tail-wag').evaluate('e=>getComputedStyle(e).animationName')=='cb-tail-wag'
 pg.locator('.comic-home-art').click();assert pg.locator('.comic-home-art.cookie-patted').count()==1
 ok('Repeated taps wag only the tail; no head bounce or heart effect remains')
 pg.locator('[data-cookie-motion=toggle]').click();expect(pg.locator('.cb-tail-overlay')).not_to_be_visible()
 assert pg.evaluate('PracticeDebug.getState().settings.quiet')
 pg.locator('.comic-home-art').click();expect(pg.locator('.cb-tail-overlay')).not_to_be_visible()
 pg.locator('[data-cookie-motion=toggle]').click();expect(pg.locator('.cb-tail-overlay')).to_be_visible()
 pg.emulate_media(reduced_motion='reduce');expect(pg.locator('.cb-tail-overlay')).not_to_be_visible();expect(pg.locator('.cb-motion-reduced')).to_be_visible()
 pg.emulate_media(reduced_motion='no-preference');expect(pg.locator('.cb-tail-overlay')).to_be_visible()
 ok('Pause, saved Quiet preference, and system Reduce Motion suppress the tail layer')
 # Screenshots at multiple widths test the boundary after responsive scaling.
 for width in [320,390,430,1440]:
  page=create(width)
  x=frame(page,0);y=frame(page,560);boundary=check_same_face(x,y)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  pixels.append({'viewport':width,'imagePixels':x.size,'changedBounds':boundary,'faceChangedPixels':0})
  if width==390:
   page.locator('.cb-tail-wag').evaluate('e=>e.getAnimations()[0].currentTime=0')
   page.screenshot(path=str(OUT/'home-mobile.png'))
  if width==1440:page.screenshot(path=str(OUT/'home-desktop.png'))
  page.close()
 ok('Pixel-lock verified at 320, 390, 430 and 1440px with no horizontal overflow')
 pg.locator('[data-flow=start]').click();pg.locator('[data-conversation=begin]').click()
 assert pg.locator('.cb-tail-overlay').count()==0
 for e in pg.locator('.approved-art').all():
  assert e.evaluate('e=>[getComputedStyle(e).animationName,getComputedStyle(e).transform]')==['none','none']
 pg.locator('[data-flow=speak]').click();expect(pg.locator('[data-stt-toggle]')).to_be_visible()
 assert pg.locator('.cb-tail-overlay').count()==0
 ok('Listening/speaking illustrations stay static and transcription control is retained')
 assert not errors,errors;ok('No uncaught JavaScript errors')
 b.close()
(ROOT/'TAIL-BROWSER-RESULTS.json').write_text(json.dumps({'passed':len(checks),'checks':checks,'pixelChecks':pixels,'limitations':'Chromium only. No real iPhone/Safari or external voice/transcription calls.'},indent=2))
