"""Chromium with inlined local resources; direct HTTP blocked in this environment."""
import json,re,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
from v79_collaboration_browser import boot,storage_script
root=Path(__file__).resolve().parents[1]
def organic(page,initial={}):
    s=(root/'organic.html').read_text(encoding='utf-8')
    s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text(encoding='utf-8').replace('</script>','<\\/script>')+'</script>',s)
    s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(root/m[1]).read_text(encoding='utf-8')+'</style>',s)
    page.set_content(s.replace('<body>','<body>'+storage_script(initial),1),wait_until='domcontentloaded')
errors=[];results={}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1360,'height':1000})
    page.on('pageerror',lambda e: errors.append(str(e)))
    boot(page);assert page.locator('#organic-entry a').get_attribute('href')=='organic.html';organic(page);assert page.locator('#formats article').count()==6;assert page.locator('#platforms article').count()==11
    results['main_link_href']=True
    for k in ('format','platform'):
      items=page.locator(f'[data-detail="{k}"]')
      for i in range(items.count()):
        items.nth(i).click();assert page.locator('#detail').is_visible();assert len(page.locator('#detail-body').inner_text())>50;page.locator('#detail .close').click()
    results['detail_dialogs']=17
    page.locator('[data-select="format"][data-id="ugc"]').click();page.locator('[data-select="platform"][data-id="vk"]').click();
    vals={'distribution':'client','content':'neutral','pay':'work','obligation':'none','sponsor':'no','object':'ordinary','profession':'ordinary','resource':'clear','registry':'clear','checked':'yes'}
    for key,val in vals.items():page.select_option('#f-'+key,val)
    page.click('#evaluate');assert page.locator('.result-head.g').is_visible();assert 'маркировка' in page.locator('#result').inner_text().lower();results['neutral_green']=True
    page.locator('[data-select="platform"][data-id="tg"]').click();assert page.locator('#f-resource').input_value()=='unknown';assert page.locator('#f-checked').input_value()=='unknown';page.select_option('#f-content','promote');page.click('#evaluate');assert page.locator('.result-head.r').is_visible();assert '01.01.2027' in page.locator('#result').inner_text();results['telegram_red']=True
    page.locator('[data-select="platform"][data-id="private"]').click();page.select_option('#f-distribution','private');page.select_option('#f-content','neutral');page.select_option('#f-checked','yes');page.click('#evaluate');assert page.locator('.result-head.g').is_visible();assert page.locator('#f-resource').count()==0;results['private_green']=True
    page.select_option('#f-profession','medical');assert page.locator('#result').is_hidden();page.click('#evaluate');assert page.locator('.result-head.y').is_visible();results['medical_yellow']=True
    saved=page.evaluate("localStorage.getItem('organic-v103')");organic(page,{'organic-v103':saved});assert page.locator('[data-select="platform"][data-id="private"]').get_attribute('aria-pressed')=='true';assert page.locator('#f-profession').input_value()=='medical';results['persistence']=True
    page.click('#reset');assert page.locator('#facts').is_hidden();assert page.locator('#evaluate').is_disabled();assert page.locator('#result').is_hidden();results['reset']=True;results['verified_fields_reset_on_platform_change']=True
    page.evaluate('window.scrollTo(0,0)');page.screenshot(path='/mnt/data/v103_desktop.png',full_page=True)
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2');page.click('[data-select="format"][data-id="interview"]');page.click('[data-select="platform"][data-id="instagram"]');page.click('#evaluate');assert page.locator('.result-head.y').is_visible();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2');results['mobile']=True
    page.screenshot(path='/mnt/data/v103_mobile.png',full_page=True)
    assert page.locator('header a[href="index.html"]').count()==1;results['return_link_href']=True
    browser.close()
results['js_errors']=errors;results['method']='inline resources; storage mock if unavailable; direct HTTP blocked; links checked by href' 
assert not errors,errors
print(json.dumps(results,ensure_ascii=False,indent=2))
