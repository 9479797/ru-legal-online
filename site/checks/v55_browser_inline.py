# Chromium integration: native navigation unavailable; actual HTML and JS inlined.
from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,os
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text();html=re.sub(r'<script src="([^\"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script','<\\/script')+'</script>',html);html=html.replace('<link rel="stylesheet" href="frontend.css">','<style>'+(root/'frontend.css').read_text()+'</style>')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.set_default_timeout(3000)
 js='<script>let __testStorage={};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>__testStorage[k]??null,setItem:(k,v)=>__testStorage[k]=String(v),clear:()=>{__testStorage={}}}});</script>'
 page.set_content(html.replace('<head>','<head>'+js,1),wait_until='domcontentloaded',timeout=15000)
 page.evaluate('window.print=()=>{}');inventory=page.evaluate('Object.fromEntries(Object.entries(window.SCHEMA.start).map(([g,groups])=>[g,groups.map(a=>[a.id,a.children.map(b=>[b.id,b.dest||[]])])]))')
 def pick(stage,id):
  loc=page.locator(f'#steps [data-pick="{stage}"][data-id="{id}"]');assert loc.count()==1,(g,aid,stage,id,loc.count());loc.dispatch_event('click')
 def close():page.locator('dialog[open] .x').dispatch_event('click')
 total=[0,0,0];blocked=[]
 for g,groups in inventory.items():
  page.locator('#goal').select_option(g);counts=[0,0,0]
  for aid,items in groups:
   pick(0,aid)
   for mid,dests in items:
    page.locator(f'#steps [data-more="1"][data-id="{mid}"]').dispatch_event('click');dlg=page.locator('dialog[open]');assert dlg.locator('.guide-example').count()==2,(g,aid,mid);assert 'undefined' not in dlg.inner_text();close();counts[0]+=1
    pick(1,mid)
    if dests:
     pub=page.locator('#actual-blog-publisher')
     if g=='book':pub=page.locator('#publisher')
     if pub.count():pub.select_option('vk')
    if not dests:
     assert page.locator('#steps [data-pick="2"]').count()==0,(g,aid,mid);page.locator('[data-open-terminal]').dispatch_event('click');assert 'undefined' not in page.locator('dialog[open]').inner_text();close();counts[2]+=1
    for did in dests:
     loc=page.locator(f'#steps [data-pick="2"][data-id="{did}"]')
     if not loc.count():
      assert g=='book' and page.locator('[data-open-terminal]').count()==1,(g,aid,mid,did);blocked.append([g,aid,mid,did]);continue
     pick(2,did);page.locator('[data-open-result]').dispatch_event('click');text=page.locator('dialog[open]').inner_text();assert 'undefined' not in text,(g,aid,mid,did);page.locator('dialog[open] [data-save="print"]').dispatch_event('click');assert len(page.locator('#print').text_content())>100;close();counts[1]+=1
  total=[a+b for a,b in zip(total,counts)];print(g,counts,flush=True)
 assert total[0]==400 and total[1]+len(blocked)==529 and total[2]==83,(total,blocked);assert not errors,errors;print('PASS',total,'conditional blocked',json.dumps(blocked,ensure_ascii=False),flush=True);b.close()
