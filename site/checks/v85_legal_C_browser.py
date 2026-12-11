"""C-specific browser regressions. Original assets inlined, no network."""
from v79_collaboration_browser import boot,click,select,close,chosen
from playwright.sync_api import sync_playwright

def main():
 errors=[]
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
  page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e: errors.append(str(e)));boot(page)
  page.select_option('#scope','collaboration');page.select_option('#goal','C');page.select_option('#form','ip')
  def route(s,d):
   click(page,0,'ordinary');click(page,1,s);click(page,2,d)
  def fill(items):
   for k,v in items:select(page,k,v)
  def outcome(label,phrase=None):
   page.locator('[data-open-result]').first.click();text=page.locator('#dlg').inner_text();assert label in text,(label,text);assert phrase is None or phrase in text,(phrase,text);close(page)
  ok='Можно принять при подтверждённых условиях';need='Недостаточно данных';fix='Можно после изменения условий';deny='Отказаться от предложенного варианта'
  common=[('ad','yes'),('pay','fixed'),('profession','other'),('productionScope','only'),('owner','buyer'),('image','no'),('audience','general'),('agent','service')]
  tail=[('rights','yes'),('distributionPlan','ok'),('contractCheck','ok'),('checked','yes')]
  route('В01','site');fill(common+[('peopleData','none'),('resource','ok'),('material','ok'),('marking','ok')]+tail);outcome(ok,'не начисляется');assert page.locator('#collab-levy').count()==0
  select(page,'owner','self');outcome(fix,'Противоречие');assert page.input_value('#collab-resource')=='unknown'
  select(page,'productionScope','spread');assert page.locator('#collab-levy').count()==1;outcome(need,'Дополнительно проверить')
  route('В02','site');fill(common+[('peopleData','ordinary'),('appearanceCheck','ok'),('data','ok'),('resource','ok'),('material','ok'),('marking','ok')]+tail);outcome(ok)
  select(page,'peopleData','sensitive');assert page.input_value('#collab-appearanceCheck')=='unknown';assert page.input_value('#collab-data')=='unknown';assert page.locator('#collab-healthCheck').count()==1;select(page,'healthCheck','no');outcome(fix,'врачебной тайны')
  route('В03','mail');fill(common+[('peopleData','none'),('resource','ok'),('material','ok'),('marking','ok'),('automatic','no'),('consent','yes'),('expertCheck','fix')]+tail);outcome(fix,'экспертные утверждения');select(page,'expertCheck','ok');select(page,'checked','yes');outcome(ok)
  route('В01','third');fill(common+[('actualPlatform','instagram')]);outcome(deny,'Instagram')
  page.select_option('#goal','A');page.select_option('#goal','C');assert chosen(page)==['ordinary','В01','third'];outcome(deny)
  assert not errors,errors;print('PASS v85 browser: production vs dissemination, personal/health data reset, email expert statement, hidden forbidden resource, preserved group selection; no JS errors.');browser.close()
if __name__=='__main__':main()
