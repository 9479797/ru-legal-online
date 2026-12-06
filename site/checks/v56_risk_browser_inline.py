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
 def result(red=False):
  page.locator('[data-open-result]').dispatch_event('click');dlg=page.locator('dialog[open]');assert dlg.locator('[data-study-warning]').count()==1,dlg.inner_text();assert 'undefined' not in dlg.inner_text()
  if red: assert 'Не запускайте такое размещение' in dlg.inner_text()
  dlg.locator('[data-save="print"]').dispatch_event('click');txt=page.locator('#print').text_content();assert 'Условия маршрута требуют проверки' in txt or 'Рекламное размещение запрещено — только учебный разбор' in txt
  if red: assert 'Не запускайте такое размещение' in txt
  close()
 fixed=0;page.locator('#goal').select_option('book');g='book'
 targets=page.evaluate("window.SCHEMA.start.book.flatMap(a=>a.children.filter(b=>b.dest?.length&&['telegram','youtube','tiktok'].includes(b.publicationPlatform)).map(b=>[a.id,b.id,b.dest]))")
 for aid,mid,dests in targets:
  pick(0,aid);pick(1,mid);assert page.locator('#step-3 [data-study-warning]').count()==1,(aid,mid)
  for did in dests: pick(2,did);result();fixed+=1
 assert fixed==20,fixed;print('PASS restored destinations',fixed,flush=True)
 affected=page.evaluate("Object.entries(window.SCHEMA.start).flatMap(([g,groups])=>groups.flatMap(a=>a.children.filter(b=>b.dest?.length&&(g==='book'?a.id==='bloggers'&&['bl-paid','bl-barter','bl-partner'].includes(b.id):window.PromotionAudit.requiresPublisher(g,a,b))).map(b=>[g,a.id,b.id,b.dest[0]])))")
 redCount=0;conditionalCount=0
 for g,aid,mid,did in affected:
  page.locator('#goal').select_option(g);pick(0,aid);pick(1,mid);pub=page.locator('#publisher' if g=='book' else '#actual-blog-publisher');assert pub.count()==1,(g,mid)
  for state in ['', 'other']:
   pub.select_option(state);assert page.locator('#step-3 [data-study-warning]').count()==1,(g,mid,state);pick(2,did);result();conditionalCount+=1
  pub.select_option('instagram');assert page.locator('#step-3 [data-study-risk]').count()==1,(g,mid);assert page.locator('#step-3 [data-pick="2"]').count()==0,(g,mid)
  page.locator('#step-3 [data-study-risk]').dispatch_event('click');pick(2,did);result(red=True);redCount+=1
  other='course' if g!='course' else 'book';page.locator('#goal').select_option(other);page.locator('#goal').select_option(g);assert page.locator('[data-open-result]').count()==1,(g,mid);result(red=True)
 assert not errors,errors;print('PASS explicit red study',redCount,'conditional publisher',conditionalCount,'errors',errors,flush=True);b.close()
