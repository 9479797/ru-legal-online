"""Release regression: three scope choices, unchanged original primary selector row."""
from v79_collaboration_browser import boot
from playwright.sync_api import sync_playwright
import json,shutil
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']);pg=b.new_page(viewport={'width':1024,'height':900});boot(pg)
 results=[];errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
 assert pg.locator('#scope option').evaluate_all('(xs)=>xs.map(x=>x.value)')==['promotion','sale','collaboration']
 for scope in ['promotion','sale']:
  pg.select_option('#scope',scope);pg.select_option('#goal','book')
  for w in [1024,1280,1440]:
   pg.set_viewport_size({'width':w,'height':900})
   for product in ['material','site_access']:
    pg.select_option('#product',product)
    geo=pg.evaluate('''() => {const fields=document.querySelector('.hero .fields'),bounds=fields.getBoundingClientRect();const visible=['#form','#goal','#product'].every(id=>{const r=document.querySelector(id).getBoundingClientRect();return r.width>0&&r.left>=bounds.left-2&&r.right<=bounds.right+2});const excerpt=document.querySelector('#book-settings .sample-with-help').getBoundingClientRect();const main=['#form','#goal'].map(id=>document.querySelector(id).getBoundingClientRect());return {noHorizontalClip:fields.scrollWidth<=fields.clientWidth+2,visibleControls:visible,excerptVisible:excerpt.right<=bounds.right+2,primarySingleRow:Math.max(...main.map(r=>r.y))-Math.min(...main.map(r=>r.y))<=2}}''')
    assert all(geo.values()),(scope,w,product,geo);results.append([scope,w,product])
 pg.select_option('#scope','collaboration');assert pg.locator('.collab-modes').count()==1
 assert not errors,errors
 print(json.dumps({'checks':results,'count':len(results),'scope_choices':3,'page_errors':len(errors)},ensure_ascii=False));b.close()
