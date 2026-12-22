import json,re,os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=(root/'organic.html').read_text();s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text().replace('</script>','<\\/script>')+'</script>',s);s=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(root/m[1]).read_text()+'</style>',s)
# Inline loading is used because browser environment blocks file://. Store is emulated on about:blank.
s=s.replace('<head>','<head><script>window.__storage=window.__storage||{};Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>window.__storage[k]??null,setItem:(k,v)=>window.__storage[k]=String(v)}});</script>',1)
results={};errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1360,'height':1000});page.set_default_timeout(5000);page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(s,wait_until='domcontentloaded')
 def click(sel):page.locator(sel).click()
 def select(k,v,idx=None,scope='fact',area=None):
  loc=page.locator((area+' ' if area else '')+f'[data-{scope}="{k}"]'+(f'[data-idx="{idx}"]' if idx is not None else ''));loc.select_option(v)
 def val(k,idx=None,scope='fact',area=None):return page.locator((area+' ' if area else '')+f'[data-{scope}="{k}"]'+(f'[data-idx="{idx}"]' if idx is not None else '')).input_value()
 def fmt(f):click(f'[data-select="format"][data-id="{f}"]')
 def mdl(m):click(f'[data-select="model"][data-id="{m}"]')
 def use(k,v,i=0,area='#facts'):select(k,v,i,'use',area)
 def show(i,k):
  el=page.locator(f'details[data-extra="{k}-{i}"]')
  if el.count() and not el.evaluate('(e)=>e.open'):el.locator('summary').click()
 assert page.locator('#formats article').count()==6 and page.locator('#reset-top').is_visible();assert not page.locator('.guide').evaluate('(e)=>e.open')
 fmt('education');mdl('order');assert page.locator('#models .primary-model').count()>0;assert page.locator('#evaluate').is_disabled();click('[data-detail="model"][data-id="order"]');assert page.locator('#detail').is_visible();click('#detail .close');assert page.locator('[data-detail="model"][data-id="order"]').evaluate('(e)=>e===document.activeElement');results['details_focus']=True
 select('mode','public',scope='mode');assert page.locator('#evaluate').is_disabled();use('platform','youtube',area='#use');assert page.locator('#evaluate').is_enabled()
 for k,v in {'result':'yes','pay':'work','rights':'yes','profession':'ordinary','object':'ordinary'}.items():select(k,v)
 use('purpose','info');use('obligation','publish');use('sponsor','no');show(0,'content');use('accent','no');use('editorial','yes');show(0,'resource');use('resource','clear');use('registry','clear');assert page.locator('[data-use="medimage"]').count()==0
 click('#add');assert page.locator('#evaluate').is_disabled();use('platform','vk',1,'#use');use('purpose','promote',1);use('obligation','publish',1);use('sponsor','no',1);assert page.locator('details[data-extra="content-1"]').count()==0;show(1,'resource');use('resource','clear',1);use('registry','clear',1);use('medimage','clear',1)
 click('#evaluate');assert page.locator('#result .result-head').count()==5;assert page.locator('#result .status-label').count()==5;assert 'Заказчик → ВКонтакте' in page.locator('#result').inner_text();results['separate_results_labels']=True
 use('platform','rutube',0,'#use');assert val('resource',0,'use','#facts')=='unknown' and val('registry',0,'use','#facts')=='unknown';assert val('resource',1,'use','#facts')=='clear';assert val('purpose',0,'use','#facts')=='info';assert page.locator('#use [data-use="platform"][data-idx="0"]').evaluate('(e)=>e===document.activeElement');assert page.locator('#result').is_hidden();assert 'повторно' in page.locator('#conditions-status').inner_text();results['platform_reset_only_affected']=True
 use('resource','clear');use('registry','clear');use('who','client',0,'#use');assert val('resource',0,'use','#facts')=='unknown';assert val('registry',0,'use','#facts')=='unknown';results['publisher_reset']=True
 sel=page.locator('#use [data-use="platform"][data-idx="0"]');sel.scroll_into_view_if_needed();oldy=page.evaluate('window.scrollY');sel.select_option('dzen');assert abs(page.evaluate('window.scrollY')-oldy)<=5;sel.select_option('rutube');results['no_forced_scroll']=True
 # scenario memory, previous model, mode history and refresh
 mdl('license');select('mode','private',scope='mode');select('result','no');mdl('order');assert val('result')=='yes';assert val('platform',1,'use','#use')=='vk';mdl('license');assert val('result')=='no';mdl('order');results['same_format_model_history']=True
 fmt('ugc');mdl('production');select('mode','private',scope='mode');select('result','no');fmt('education');assert page.locator('[data-select="model"][data-id="order"]').get_attribute('aria-pressed')=='true';assert val('platform',0,'use','#use')=='rutube';assert val('result')=='yes';select('mode','private',scope='mode');assert page.locator('.publication').count()==0;select('mode','public',scope='mode');assert val('platform',1,'use','#use')=='vk';fmt('ugc');assert val('result')=='no';assert val('mode',scope='mode')=='private';results['scenario_history']=True
 saved=page.evaluate('window.__storage');page2=b.new_page(viewport={'width':1360,'height':1000});page2.on('pageerror',lambda e:errors.append(str(e)));page2.set_content(s.replace('window.__storage=window.__storage||{}','window.__storage='+json.dumps(saved,ensure_ascii=False),1));assert page2.locator('[data-select="format"][data-id="ugc"]').get_attribute('aria-pressed')=='true';assert page2.locator('[data-fact="result"]').input_value()=='no';page2.close();results['storage_restore']=True
 fmt('education');use('platform','youtube',0,'#use');use('sponsor','promo');click('#evaluate');assert page.locator('#result .result-head.r').count()==1;select('profession','medical');assert page.locator('[data-fact="profession"]').evaluate('(e)=>e===document.activeElement');select('company','regulated');select('medwork','other');click('#evaluate');assert page.locator('#result .result-head.r').count()==2;results['legal_regression']=True
 page.emulate_media(media='print');assert page.locator('#print-result').is_hidden();assert page.locator('#result').is_visible();page.emulate_media(media='screen');results['print']=True
 click('[data-remove="1"]');click('[data-remove="0"]');assert page.locator('#evaluate').is_disabled();assert page.locator('#result').is_hidden();results['empty_placement_guard']=True
 click('#reset-top');assert page.locator('#status').inner_text()=='Выбор сброшен.';fmt('ugc');assert page.locator('#status').is_hidden();assert page.locator('[data-select="model"][aria-pressed="true"]').count()==0;results['global_reset_clears_history']=True
 for w in [320,390,600,768,940,1024,1360,1920]:
  page.set_viewport_size({'width':w,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+2'),w
 results['widths']=[320,390,600,768,940,1024,1360,1920]
 page.set_viewport_size({'width':390,'height':844});click('#reset-top');page.evaluate('window.scrollTo(0,0)');click('[data-theme="light"]');page.evaluate('window.scrollTo(0,0)');assert page.locator('#formats article').first.bounding_box()['y']<844;fmt('education');page.evaluate('window.scrollTo(0,0)');page.screenshot(path='/mnt/data/v103-r3-mobile.png');click('[data-theme="dark"]');assert page.locator('html').get_attribute('data-theme')=='dark';page.set_viewport_size({'width':1360,'height':900});mdl('order');page.evaluate('window.scrollTo(0,0)');page.screenshot(path='/mnt/data/v103-r3-dark.png');click('[data-theme="light"]');page.evaluate('window.scrollTo(0,0)');page.screenshot(path='/mnt/data/v103-r3-desktop.png');results['themes_mobile_first_card']=True
 b.close()
assert not errors,errors
print(json.dumps({**results,'js_errors':errors,'method':'inline actual HTML/CSS/JS; emulated localStorage; direct file:// blocked'},ensure_ascii=False,indent=2))
