"""B-specific browser regressions (inlined original assets, no network)."""
from v79_collaboration_browser import boot,click,select,close,chosen
from playwright.sync_api import sync_playwright

def main():
 errors=[]
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
  page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e: errors.append(str(e)));boot(page)
  page.select_option('#scope','collaboration');page.select_option('#goal','B');page.select_option('#form','ip')
  def route(s,d):
   click(page,0,'ordinary');click(page,1,s);click(page,2,d)
  def fill(items):
   for k,v in items:select(page,k,v)
  def outcome(label,phrase=None):
   page.locator('[data-open-result]').first.click();text=page.locator('#dlg').inner_text();assert label in text,(label,text);assert phrase is None or phrase in text,(phrase,text);close(page)
  ok='Можно принять при подтверждённых условиях';need='Недостаточно данных';fix='Можно после изменения условий'
  route('Б01','vk');fill([('ad','yes'),('pay','result'),('profession','other'),('image','no'),('audience','general'),('owner','self'),('agent','service'),('resource','ok'),('material','ok'),('dataFlow','none'),('partnerCheck','ok'),('contractCheck','ok'),('marking','ok'),('levy','ok'),('checked','yes')]);outcome(ok)
  assert page.locator('#collab-healthCheck').count()==0
  select(page,'pay','fixed');assert page.input_value('#collab-partnerCheck')=='unknown';outcome(need)
  route('Б02','mail');fill([('ad','yes'),('pay','fixed'),('profession','other'),('image','no'),('audience','general'),('owner','self'),('agent','service'),('material','ok'),('resource','ok'),('consent','yes'),('automatic','no'),('dataFlow','own'),('dataScope','ordinary'),('dataPurpose','yes'),('data','ok'),('marketingDataConsent','no'),('partnerCheck','ok'),('contractCheck','ok'),('marking','ok'),('levy','ok'),('checked','yes')]);outcome(fix,'Не использовать данные для прямого продвижения');select(page,'marketingDataConsent','yes');select(page,'checked','yes');outcome(ok)
  select(page,'dataScope','sensitive');assert page.locator('#collab-healthCheck').count()==1;assert page.input_value('#collab-data')=='unknown';outcome(need);select(page,'healthCheck','no');outcome(fix)
  route('Б03','sms');fill([('ad','no'),('pay','none'),('profession','other'),('agent','service'),('dataFlow','transfer'),('dataScope','ordinary'),('dataPurpose','no'),('data','ok'),('nonAdCheck','ok'),('contractCheck','ok'),('checked','yes')]);outcome(ok);assert page.locator('#collab-consent').count()==0
  page.select_option('#form','self');assert page.input_value('#collab-data')=='unknown';outcome(need)
  route('Б04','deal');fill([('ad','no'),('pay','fixed'),('profession','other'),('agent','service'),('saleRole','principal'),('dataFlow','none'),('nonAdCheck','ok'),('contractCheck','ok'),('saleCheck','ok'),('checked','yes')]);outcome(fix,'Фактическое совершение чужой сделки');select(page,'agent','agency');outcome(fix,'НПД');assert page.input_value('#collab-statusCheck')=='unknown'
  assert not errors,errors;print('PASS v84 browser: B01 partner, B02 email and privacy, B03 SMS data, B04 sale role/NPD; dependent answers cleared; no JS errors.');browser.close()
if __name__=='__main__':main()
