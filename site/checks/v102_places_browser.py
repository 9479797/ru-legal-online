"""Open both tabs for all 23 place cards in the actual study-mode UI."""
from v79_collaboration_browser import boot,close
from playwright.sync_api import sync_playwright
import json,shutil,sys
from pathlib import Path

def main():
 errors=[]; count=0; mobile=[]
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']);page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce');page.set_default_timeout(5000);page.on('pageerror',lambda e: errors.append(str(e)));boot(page)
  page.select_option('#scope','collaboration');page.select_option('#form','ip');page.locator('[data-theme-set="light"]').click()
  cases=page.evaluate('''()=>{const C=window.CollaborationV78,out={};for(const s of C.SCENARIOS)for(const d of C.destinations(s,{id:'ordinary'}))if(!out[d.id])out[d.id]=[s.group,s.id,d.id];return Object.values(out);}''');assert len(cases)==23
  for g,sid,pid in cases:
   page.select_option('#goal',g)
   for i,id in enumerate(['ordinary',sid,pid]):
    page.locator(f'[data-pick="{i}"][data-id="{id}"]').evaluate('(el)=>el.click()')
   for attr in ['more','fines']:
    page.locator(f'[data-{attr}="2"][data-id="{pid}"]').evaluate('(el)=>el.click()');d=page.locator('#dlg');assert d.evaluate('(e)=>e.open');t=d.inner_text();assert 'Источники' in t and 'Пример' in t and 'Редакция текста:' in t,(pid,attr)
    assert all(x not in t for x in ['Дата и границы проверки','Как читать суммы','Не автоматический штраф','Практический контроль','Тексты матрицы v99']), (pid,attr)
    assert ('Что сделать перед сотрудничеством' if attr=='more' else 'Кто и за что отвечает') in t,(pid,attr)
    count+=1
    if pid in ['vk','tg'] and len(sys.argv)>1:
     d.screenshot(path=str(Path(sys.argv[1])/f'v102_{pid}_{attr}.png'))
    close(page)
  page.select_option('#goal','A');
  for i,id in enumerate(['ordinary','А01','vk']):page.locator(f'[data-pick="{i}"][data-id="{id}"]').evaluate('(el)=>el.click()')
  for width in [390,768]:
   page.set_viewport_size({'width':width,'height':844});page.locator('[data-fines="2"][data-id="vk"]').evaluate('(el)=>el.click()');d=page.locator('#dlg');dims=d.evaluate('(e)=>({w:e.clientWidth,s:e.scrollWidth})');assert dims['s']<=dims['w']+2,dims;mobile.append(width);close(page)
  assert not errors,errors;print(json.dumps({'places':len(cases),'dialog_checks':count,'responsive_widths':mobile,'page_errors':len(errors),'browser':browser.version,'method':'inline'},ensure_ascii=False,indent=2));browser.close()
if __name__=='__main__':main()
