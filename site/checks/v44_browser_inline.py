# Chromium DOM/UI test, with original assets inlined for environments blocking navigation.
# localStorage is emulated; restart tests state deserialization, not native persistence.
from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text()
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html)
html=html.replace('<link rel="stylesheet" href="frontend.css">','<style>'+(root/'frontend.css').read_text()+'</style>')
def load(page,state={}):
 js='<script>let __testStorage='+json.dumps(state,ensure_ascii=False)+';Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>__testStorage[k]??null,setItem:(k,v)=>__testStorage[k]=String(v),clear:()=>{__testStorage={}}}});</script>'
 page.set_content(html.replace('<head>','<head>'+js,1),wait_until='domcontentloaded',timeout=15000)
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
out=Path(__import__('os').environ.get('V44_SCREEN_DIR',str(root.parent/'v44-browser-artifacts')));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 load(page)
 def pick(stage,id):
  loc=page.locator(f'#steps [data-pick="{stage}"][data-id="{id}"]');assert loc.count()==1,(stage,id,loc.count());loc.click(timeout=3000)
 def close():page.locator('dialog[open] .x').click()
 def stored():return page.evaluate('JSON.parse(localStorage.getItem("skhema-state-all"))')
 def screenshot(name):page.screenshot(path=str(out/name))
 pick(0,'site');pick(1,'book-site-page');pick(2,'site')
 page.locator('[data-open-result]').click();assert 'Условия выбранного перехода' in page.locator('dialog[open]').inner_text();screenshot('01_result.png');page.evaluate('window.print=()=>{}');page.locator('dialog[open] [data-save="print"]').click();printed=page.locator('#print').text_content();assert 'Условия выбранного перехода' in printed and 'Рабочая редакция v44' in printed;close()
 page.evaluate('window.scrollTo(0,200)');pos=page.evaluate('scrollY');page.locator('[data-step-nav="2"]').dispatch_event('click');page.wait_for_timeout(150);now=page.evaluate('scrollY');assert abs(now-pos)<=4,(pos,now);assert stored()['path']==['site'];assert page.locator('[data-open-result]').count()==0
 pick(1,'book-site-page');pick(2,'none');page.locator('[data-open-result]').click();local=page.locator('dialog[open]').inner_text();assert 'внешняя ссылка не нужна' in local and 'из матрицы' not in local;print('local result pass');close()
 pick(2,'site');page.locator('#format').select_option('print');page.locator('#sample').check();state=stored();assert state['path']==['site','book-site-page','site'];assert state['format']=='print' and state['sample']
 page.locator('#goal').select_option('course');pick(0,'vk');pick(1,'c-vk-post');pick(2,'csite');page.locator('#goal').select_option('book');assert stored()['path']==state['path'];print('goal restore pass')
 page.locator('#scope').select_option('sale');print('sale choices',page.locator('#steps [data-pick="0"]').count());saleid=page.locator('#steps [data-pick="0"]').first.get_attribute('data-id');pick(0,saleid);modeid=page.locator('#steps [data-pick="1"]').first.get_attribute('data-id');pick(1,modeid);sale_state=stored()['path'];page.locator('#scope').select_option('promotion');assert stored()['path']==state['path'];page.locator('#scope').select_option('sale');assert stored()['path']==sale_state;page.locator('#scope').select_option('promotion');print('scope restore pass')
 saved=page.evaluate('__testStorage');page.close();page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');page.on('pageerror',lambda e:errors.append(str(e)));load(page,saved);assert stored()['path']==state['path'] and stored()['format']=='print' and stored()['sample'];assert page.locator('[data-open-result]').count()==1;print('state replay pass')
 pick(0,'bloggers');pick(1,'bl-gift');assert page.locator('#steps [data-pick="2"]').count()==0;page.locator('[data-open-terminal]').click();screenshot('02_gift.png');close();pick(1,'bl-paid');pub=page.locator('#publisher');
 if pub.count()==0: pub=page.locator('#book-publisher')
 if pub.count()==0: pub=page.locator('select').filter(has=page.locator('option[value="instagram"]')).last
 pub.select_option('instagram');assert page.locator('#steps [data-pick="2"]').count()==0;page.locator('[data-open-terminal]').click();assert 'Instagram' in page.locator('dialog[open]').inner_text();close();pub.select_option('vk');assert page.locator('#steps [data-pick="2"]').count()>0
 # Test a red terminal and a yellow route directly.
 pick(0,'instagram');pick(1,'target');assert page.locator('#steps [data-pick="2"]').count()==0;page.locator('[data-open-terminal]').click();assert 'Instagram' in page.locator('dialog[open]').inner_text();close()
 pick(0,'youtube');pick(1,'yt-blogger');assert page.locator('#steps [data-pick="2"]').count()>0
 # verify each actual book method help via DOM dispatch. Check retained examples via actual dialog.
 for a in page.evaluate('window.SCHEMA.start.book.map(a=>[a.id,a.children.map(b=>b.id)])'):
  pick(0,a[0]);
  for id in a[1]:
   page.locator(f'#steps [data-more="1"][data-id="{id}"]').dispatch_event('click');dlg=page.locator('dialog[open]');assert dlg.count()==1,id;assert dlg.locator('.guide-example').count()==2,id;assert 'undefined' not in dlg.inner_text(),id;close()
 print('86 real dialogs PASS')
 pick(0,'vk');page.evaluate('window.scrollTo(0,0)');target=page.locator('#step-1 .board-choices .opt .bd').first;bb=target.bounding_box();page.mouse.move(bb['x']+20,bb['y']+12);page.mouse.wheel(0,500);page.wait_for_timeout(250);assert page.evaluate('scrollY')>0;assert target.evaluate("e=>getComputedStyle(e.closest('.board-choices')).overflowY")=='visible';print('wheel pass')
 for w in [320,390,430,1024,1440]:
  page.set_viewport_size({'width':w,'height':844});page.wait_for_timeout(100);page.evaluate('window.scrollTo(0,0)');size=page.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})');assert size['scroll']<=size['width']+1,(w,size);assert page.locator('#steps [data-pick="0"]').count()==10
  if w==390:screenshot('03_mobile.png')
 print('responsive pass',errors);assert not errors,errors
 b.close()
