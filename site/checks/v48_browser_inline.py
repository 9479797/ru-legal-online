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
out=Path(__import__('os').environ.get('V48_SCREEN_DIR',str(root.parent/'v48-browser-artifacts')));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 load(page)
 def pick(stage,id):
  loc=page.locator(f'#steps [data-pick="{stage}"][data-id="{id}"]');assert loc.count()==1,(stage,id,loc.count());loc.dispatch_event("click")
 def close():page.locator('dialog[open] .x').dispatch_event('click')
 def stored():return page.evaluate('JSON.parse(localStorage.getItem("skhema-state-all"))')
 def screenshot(name):page.screenshot(path=str(out/name))
 page.locator('#goal').select_option('club')
 inventory=page.evaluate('window.SCHEMA.start.club.map(a=>[a.id,a.children.map(b=>[b.id,b.dest||[]])])')
 methods=routes=terminals=0
 for aid,items in inventory:
  pick(0,aid)
  for mid,dests in items:
   page.locator(f'#steps [data-more="1"][data-id="{mid}"]').dispatch_event('click');dlg=page.locator('dialog[open]');assert dlg.locator('.guide-example').count()==2,mid;assert 'undefined' not in dlg.inner_text(),mid;close();methods+=1
   pick(1,mid)
   if aid=='bloggers' and dests:
    page.locator('#actual-blog-publisher').select_option('instagram');assert page.locator('#steps [data-pick="2"]').count()==0,mid;assert 'Instagram' in page.locator('[data-route-blocked]').inner_text();page.locator('#actual-blog-publisher').select_option('vk')
   if not dests:
    assert page.locator('#steps [data-pick="2"]').count()==0;page.locator('[data-open-terminal]').dispatch_event('click');assert 'undefined' not in page.locator('dialog[open]').inner_text();
    if mid=='cl-tg-bot':assert '54-ФЗ' in page.locator('dialog[open]').inner_text()
    close();terminals+=1
   for did in dests:
    pick(2,did);page.locator('[data-open-result]').dispatch_event('click');text=page.locator('dialog[open]').inner_text();assert 'undefined' not in text,(mid,did);assert 'Исходная площадка' in text,(mid,did)
    if aid=='bloggers':assert 'Фактическая площадка блогера: VK' in text,(mid,did)
    if mid=='cl-tg-site' and did=='clubtg':assert 'Доступ после внешней покупки' in text and 'Дополнительная проверка подписки' not in text
    if mid=='cl-base-course':assert 'Реклама действующим клиентам' in text and 'п. 4.2 ст. 16.1' in text
    if mid=='cl-vk-donut':screenshot('club-donut.png')
    if did=='boosty':assert '11,7%' not in text
    page.evaluate('window.print=()=>{}');page.locator('dialog[open] [data-save="print"]').dispatch_event('click');printed=page.locator('#print').text_content();assert 'Рабочая редакция v48' in printed;assert 'Исходная площадка' in printed;close();routes+=1
 assert (methods,routes,terminals)==(35,63,9),(methods,routes,terminals)
 pick(0,'bloggers');pick(1,'club-bl-partner');page.locator('#actual-blog-publisher').select_option('youtube');pick(2,'clubsite');page.locator('[data-open-result]').dispatch_event('click');assert '31.12.2026' in page.locator('dialog[open]').inner_text();close();state=stored()['path'];page.locator('#goal').select_option('book');page.locator('#goal').select_option('club');assert stored()['path']==state
 page.locator('#actual-blog-publisher').select_option('instagram');assert len(stored()['path'])==2 and page.locator('[data-open-result]').count()==0
 print('V48 browser PASS',methods,routes,terminals,errors);assert not errors,errors
 b.close()
