"""Exercise the full site in Chromium with the original relative assets inlined.
No network/file URL navigation. Storage on about:blank is simulated only if unavailable.
"""
from pathlib import Path
import json, re, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]

def inline(root):
    s=(root/'index.html').read_text(encoding='utf-8')
    s=re.sub(r'<script src="([^\"]+)"></script>',lambda m:'<script>'+ (root/m[1]).read_text(encoding='utf-8').replace('</script>','<\\/script>')+'</script>',s)
    return re.sub(r'<link rel="stylesheet" href="([^\"]+)">',lambda m:'<style>'+(root/m[1]).read_text(encoding='utf-8')+'</style>',s)

def storage_script(initial):
    return '<script>try { localStorage.setItem("__test__","1"); localStorage.removeItem("__test__"); } catch(e) {const data='+json.dumps(initial,ensure_ascii=False)+'; Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=String(v)},removeItem:k=>{delete data[k]}}}); window.__testStorage=data;}</script>'

def click(page,lv,id):
    page.locator(f'[data-pick="{lv}"][data-id="{id}"]').click()
def select(page,k,v):
    page.select_option('#collab-'+k,v)
def close(page):
    page.locator('#dlg .x').click()
def color(page,sel,prop):
    return page.locator(sel).evaluate('(el,p)=>getComputedStyle(el)[p]',prop)
def chosen(page):
    return page.locator('#steps [data-pick][aria-pressed=true]').evaluate_all('(xs)=>xs.map(x=>x.dataset.id)')
def boot(page,initial={}):
    s=inline(ROOT).replace('<body data-route-mode="all">','<body data-route-mode="all">'+storage_script(initial),1)
    page.set_content(s,wait_until='domcontentloaded',timeout=15000)
    assert page.locator('#scope').count()==1

def main():
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        page=browser.new_page(viewport={'width':1440,'height':1000},accept_downloads=True,reduced_motion="reduce")
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(5000)
        boot(page)
        page.locator('[data-theme-set="light"]').click()
        original=color(page,'.hero','backgroundImage')
        original_bg=color(page,'body','backgroundColor')
        # Preserve a real old-mode selection, then switch to collaboration.
        page.locator('#steps [data-pick="0"]').first.click(); promotion=chosen(page)
        assert promotion
        page.select_option('#scope','sale'); sale_palette=color(page,'.hero','backgroundImage')
        page.locator('#steps [data-pick="0"]').first.click(); sale=chosen(page)
        page.select_option('#scope','collaboration')
        assert color(page,'.hero','backgroundImage') not in [original,sale_palette]
        assert color(page,'body','backgroundColor')!=original_bg
        assert page.locator('.route-board > .step').count()==3
        assert 'repeat' not in color(page,'.route-board','gridTemplateColumns') # computed pixel tracks
        assert len(color(page,'.route-board','gridTemplateColumns').split())==3
        click(page,0,'ordinary'); click(page,1,'А01'); click(page,2,'vk')
        assert chosen(page)==['ordinary','А01','vk']
        # Repeated selection preserves the route and later inputs.
        select(page,'pay','fixed');click(page,1,'А01');assert chosen(page)==['ordinary','А01','vk'];assert page.input_value('#collab-pay')=='fixed'
        page.locator('[data-more="1"][data-id="А01"]').click(); assert page.locator('#dlg').evaluate('(d)=>d.open');close(page)
        page.locator('[data-fines="1"][data-id="А01"]').click(); assert 'Ответственность' in page.locator('#dlg').inner_text();close(page)
        page.locator('[data-open-result]').click();assert 'Недостаточно данных' in page.locator('#dlg').inner_text();close(page)
        page.select_option('#scope','promotion');assert chosen(page)==promotion;assert color(page,'.hero','backgroundImage')==original;assert color(page,'body','backgroundColor')==original_bg
        page.select_option('#scope','sale');assert chosen(page)==sale;assert color(page,'.hero','backgroundImage')==sale_palette
        page.select_option('#scope','collaboration');assert chosen(page)==['ordinary','А01','vk'];assert page.input_value('#collab-pay')=='fixed'
        # Back navigation does not jump to the beginning.
        page.evaluate('window.scrollTo(0,250)'); before=page.evaluate('window.scrollY');page.locator('[data-step-nav="3"]').evaluate('(el)=>el.click()');assert chosen(page)==['ordinary','А01'];assert abs(page.evaluate('window.scrollY')-before)<=2
        click(page,2,'instagram');select(page,'ad','yes');page.locator('[data-open-result]').click();assert 'Отказаться от предложенного варианта' in page.locator('#dlg').inner_text();close(page)
        # Combine two actions, including a prohibited route; preserve the worst verdict.
        page.locator('[data-collab-add]').click();page.select_option('#goal','C');click(page,0,'ordinary');click(page,1,'В01');click(page,2,'site');page.locator('[data-open-result]').click();assert 'Общий итог' in page.locator('#dlg').inner_text();assert 'Отказаться от предложенного варианта' in page.locator('#dlg').inner_text()
        with page.expect_download(timeout=10000) as dl:
            page.locator('#dlg [data-save="file"]').click()
        artifact=dl.value;assert artifact.suggested_filename=='itog-skhemy.html'; assert 'Рекламное сотрудничество' in Path(artifact.path()).read_text(encoding='utf-8')
        close(page);page.locator('[data-collab-remove]').first.click();page.locator('[data-open-result]').click();assert 'Общий итог' not in page.locator('#dlg').inner_text();close(page)
        # All 22 scenario routes, using actual event dispatch in the rendered DOM.
        groups=page.evaluate('window.CollaborationV78.GROUPS'); cases=page.evaluate('window.CollaborationV78.SCENARIOS.map(s=>[s.group,s.id,window.CollaborationV78.destinations(s,{id:"ordinary"})[0].id])')
        for g,sid,dest in cases:
            page.select_option('#goal',g)
            for i,id in enumerate(['ordinary',sid,dest]):page.locator(f'[data-pick="{i}"][data-id="{id}"]').evaluate('(el)=>el.click()')
            assert chosen(page)==['ordinary',sid,dest],(g,sid,chosen(page));page.locator('[data-open-result]').evaluate('(el)=>el.click()');assert page.locator('#dlg').evaluate('(d)=>d.open');assert 'Правовая оценка' in page.locator('#dlg').inner_text();page.locator('#dlg .x').evaluate('(el)=>el.click()')
        assert len(cases)==22
        # Restore from serialized storage. About:blank has no persistent origin here.
        saved=page.evaluate('window.__testStorage || Object.fromEntries(Object.entries(localStorage))')
        another=browser.new_page(viewport={'width':1440,'height':1000});another.on('pageerror',lambda e:errors.append(str(e)));another.set_default_timeout(5000);boot(another,saved)
        assert another.input_value('#scope')=='collaboration';assert chosen(another)==chosen(page)
        # Light/dark and narrow layout. No horizontal overflow outside intended settings scroll.
        page.locator('[data-theme-set="dark"]').click();assert page.locator('html').get_attribute('data-theme')=='dark';assert color(page,'body','backgroundColor')!=original_bg
        page.set_viewport_size({'width':390,'height':844});assert len(color(page,'.route-board','gridTemplateColumns').split())==1
        dims=page.evaluate('({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth})');assert dims['scroll']<=dims['width']+2,dims
        # Produce preview locally (optional, outside the shipped archive).
        page.set_viewport_size({'width':1440,'height':1000});page.locator('[data-theme-set="light"]').click();page.select_option('#goal','A');page.evaluate('window.scrollTo(0,0)')
        if len(sys.argv)>1:page.screenshot(path=sys.argv[1])
        assert not errors,errors
        print('PASS: 22 scenario routes; three modes, palettes and preserved selections; repeated choice, back, dialogs, combined verdict, export, storage restoration (in-memory when necessary), mobile and dark; 0 JS errors.')
        browser.close()
if __name__=='__main__':main()
