import json,re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'organic.html').read_text();s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script>','<\\/script>')+'</script>',s);s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(root/m[1]).read_text()+'</style>',s)
errors=[];results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1360,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(s,wait_until='domcontentloaded');assert page.locator('#formats article').count()==6
 for f in page.locator('[data-select="format"]').all():
  # locators are refreshed at each selection
  f.click();assert page.locator('#models article').count()>0
 page.locator('[data-select="format"][data-id="education"]').click();page.locator('[data-select="model"][data-id="order"]').click();assert page.locator('#proposal').is_visible();page.locator('[data-detail="model"][data-id="order"]').click();assert page.locator('#detail').is_visible();page.locator('#detail .close').click();results['model_preview']=True
 page.select_option('[data-mode="mode"]','public');page.select_option('#use [data-use="platform"]','youtube');page.locator('#add').click();page.select_option('#use [data-use="platform"][data-idx="1"]','vk');
 for k,v in {'result':'yes','pay':'work','rights':'yes','profession':'ordinary','object':'ordinary'}.items():page.select_option('[data-fact="'+k+'"]',v)
 for i in [0,1]:
  for k,v in {'purpose':'info' if i==0 else 'promote','obligation':'publish','sponsor':'no','accent':'no','editorial':'yes','resource':'clear','registry':'clear','medimage':'clear'}.items():page.select_option('#facts [data-use="'+k+'"][data-idx="'+str(i)+'"]',v)
 page.click('#evaluate');assert page.locator('#result .result-head').count()==5;assert 'Автор → YouTube' in page.locator('#result').inner_text();assert 'Заказчик → ВКонтакте' in page.locator('#result').inner_text();results['separate_placements']=True
 page.select_option('#facts [data-use="sponsor"][data-idx="0"]','promo');assert page.locator('#result').is_hidden();page.click('#evaluate');assert page.locator('#result .result-head.r').count()==1;results['sponsor_red']=True
 page.select_option('[data-fact="profession"]','medical');page.select_option('[data-fact="company"]','regulated');page.select_option('[data-fact="medwork"]','other');page.click('#evaluate');assert page.locator('#result .result-head.r').count()==2;results['medical_red']=True
 page.screenshot(path='/mnt/data/v103-r2-desktop.png',full_page=True);page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2');page.click('#reset');page.locator('[data-select="format"][data-id="ugc"]').click();page.locator('[data-select="model"][data-id="production"]').click();page.select_option('[data-mode="mode"]','private');assert page.locator('.publication').count()==0;page.click('#evaluate');assert page.locator('#result').is_visible();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2');page.screenshot(path='/mnt/data/v103-r2-mobile.png',full_page=True);results['mobile_private_reset']=True;b.close()
assert not errors,errors;print(json.dumps({**results,'js_errors':errors,'method':'inline resources'},ensure_ascii=False,indent=2))
