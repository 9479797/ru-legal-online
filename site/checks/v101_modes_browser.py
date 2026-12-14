"""v101: browser checks for shared study/check state; inlined resources."""
from v79_collaboration_browser import boot,click,close,chosen,select
from playwright.sync_api import sync_playwright
import json,shutil

def main():
 errors=[];checks=[]
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']);page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce');page.set_default_timeout(4000);page.on('pageerror',lambda e: errors.append(str(e)));boot(page)
  page.select_option('#scope','collaboration');page.select_option('#form','ip');page.select_option('#goal','A')
  assert page.locator('[data-collab-view="study"][aria-pressed=true]').count()==1
  click(page,0,'ordinary');click(page,1,'А01');click(page,2,'vk');assert chosen(page)==['ordinary','А01','vk'];assert not page.locator('[data-collab-fields]').count();checks.append('Study: no questionnaire')
  page.locator('[data-open-result]').first.click();assert page.locator('#dlg').evaluate('(e)=>e.open');assert 'Итог рекламного сотрудничества'.lower() in page.locator('#dlg').inner_text().lower(),page.locator('#dlg').inner_text();close(page);checks.append('Study: preliminary result')
  page.locator('.collab-outcome [data-collab-view="check"]').click();assert not page.locator('.route-board').count();assert [page.locator('#collab-path-'+str(i)).input_value() for i in range(3)]==['ordinary','А01','vk'];assert page.locator('[data-collab-fields]').count()==1;checks.append('Study to check: route retained')
  select(page,'ad','yes');select(page,'pay','fixed');select(page,'profession','med');assert page.locator('#collab-company').count()==1;assert page.locator('#collab-image').count()==1;assert page.locator('#collab-audience').count()==1;checks.append('Conditional questions')
  page.locator('[data-collab-view="study"]').click();assert chosen(page)==['ordinary','А01','vk'];assert not page.locator('[data-collab-fields]').count();page.locator('.collab-modes [data-collab-view="check"]').click();assert page.locator('#collab-ad').input_value()=='yes';assert page.locator('#collab-pay').input_value()=='fixed';assert page.locator('#collab-profession').input_value()=='med';checks.append('Round trip: answers retained')
  page.select_option('#collab-path-2','instagram');assert page.locator('#collab-ad').input_value()=='unknown';assert page.locator('#collab-pay').input_value()=='fixed';select(page,'ad','yes');page.locator('[data-open-result]').first.click();assert 'Реклама в Instagram запрещена' in page.locator('#dlg').inner_text();close(page);checks.append('Changed path: correct reset and legal result')
  page.locator('[data-collab-add]').click();assert page.get_by_text('Добавленные действия в этом предложении').count()==1;page.locator('[data-collab-view="study"]').click();assert chosen(page)==['ordinary','А01','instagram'];checks.append('Action store retained')
  page.select_option('#scope','promotion');assert not page.locator('.collab-modes').count();page.select_option('#scope','sale');assert not page.locator('.collab-modes').count();page.select_option('#scope','collaboration');assert chosen(page)==['ordinary','А01','instagram'];checks.append('Other modes unchanged and route retained')
  page.set_viewport_size({'width':390,'height':844});page.locator('.collab-modes [data-collab-view="check"]').click();dims=page.evaluate('({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth})');assert dims['s']<=dims['w']+2,dims;checks.append('Mobile no horizontal overflow');page.set_viewport_size({'width':1440,'height':1000});page.evaluate('window.scrollTo(0,0)');page.locator('[data-collab-view="study"]').click();page.evaluate('window.scrollTo(0,0)');assert not errors,errors;print(json.dumps({'checks':checks,'page_errors':len(errors),'browser':browser.version,'method':'inline'},ensure_ascii=False,indent=2));browser.close()
if __name__=='__main__':main()
