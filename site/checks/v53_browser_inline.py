from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,os
root=Path(__file__).resolve().parents[1]
G="partner";V=53;N={"groups": 4, "methods": 11, "routes": 9, "terminals": 4}
html=(root/'index.html').read_text();html=re.sub(r'<script src="([^\"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="frontend.css">','<style>'+(root/'frontend.css').read_text()+'</style>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 js='<script>let __testStorage={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>__testStorage[k]??null,setItem:(k,v)=>__testStorage[k]=String(v),clear:()=>{__testStorage={}}}});</script>'
 page.set_content(html.replace('<head>','<head>'+js,1),wait_until='domcontentloaded',timeout=15000)
 page.locator('#goal').select_option(G);inventory=page.evaluate('g=>window.SCHEMA.start[g].map(a=>[a.id,a.children.map(b=>[b.id,b.dest||[]])])',G)
 def pick(stage,id):
  loc=page.locator(f'#steps [data-pick="{stage}"][data-id="{id}"]');assert loc.count()==1,(G,stage,id,loc.count());loc.dispatch_event('click')
 def close():page.locator('dialog[open] .x').dispatch_event('click')
 methods=routes=terminals=0
 for aid,items in inventory:
  pick(0,aid)
  for mid,dests in items:
   page.locator(f'#steps [data-more="1"][data-id="{mid}"]').dispatch_event('click');dlg=page.locator('dialog[open]');assert dlg.locator('.guide-example').count()==2,(aid,mid);assert 'undefined' not in dlg.inner_text();close();methods+=1
   pick(1,mid)
   if mid in ['pt-link','pt-promo','pc-public'] and dests:
    page.locator('#actual-blog-publisher').select_option('instagram');assert page.locator('#steps [data-pick="2"]').count()==0;page.locator('#actual-blog-publisher').select_option('vk')
   if not dests:
    assert page.locator('#steps [data-pick="2"]').count()==0;page.locator('[data-open-terminal]').dispatch_event('click');assert 'undefined' not in page.locator('dialog[open]').inner_text();close();terminals+=1
   for did in dests:
    pick(2,did);page.locator('[data-open-result]').dispatch_event('click');text=page.locator('dialog[open]').inner_text();assert 'undefined' not in text,(aid,mid,did);assert 'Проверка места назначения' in text,(aid,mid,did)
    page.evaluate('window.print=()=>{}');page.locator('dialog[open] [data-save="print"]').dispatch_event('click');assert f'Рабочая редакция v{V}' in page.locator('#print').text_content();close();routes+=1
 assert (methods,routes,terminals)==(N['methods'],N['routes'],N['terminals']),(methods,routes,terminals);assert not errors,errors;print('browser PASS',G,methods,routes,terminals);b.close()
