"""Regression: new A gates, conditional UI, old routes and state invalidation."""
from v79_collaboration_browser import boot, click, select, close
from playwright.sync_api import sync_playwright

def main():
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        page=browser.new_page(viewport={'width':1440,'height':1000})
        page.on('pageerror',lambda e: errors.append(str(e)))
        boot(page); page.select_option('#scope','collaboration');page.select_option('#goal','A');page.select_option('#form','ip')
        def route(s,d):
            click(page,0,'ordinary');click(page,1,s);click(page,2,d)
        def fill(vals):
            for k,v in vals:select(page,k,v)
        def basic():fill([('ad','yes'),('pay','fixed'),('profession','other'),('image','no'),('audience','general'),('owner','self'),('agent','service'),('material','ok')])
        def outcome(label,phrase=None):
            page.locator('[data-open-result]').first.click();text=page.locator('#dlg').inner_text();assert label in text,(label,text);assert phrase is None or phrase in text,(phrase,text);close(page)
        route('А03','system');basic();select(page,'actualPlatform','vk');fill([('resource','ok'),('marking','ok'),('levy','ok'),('contractCheck','ok'),('checked','yes')]);outcome('Недостаточно данных','Подтвердить доступность конкретной функции');fill([('systemCheck','ok'),('checked','yes')]);outcome('Можно принять при подтверждённых условиях','30 календарных дней');select(page,'actualPlatform','rutube');assert page.input_value('#collab-systemCheck')=='unknown';assert page.input_value('#collab-resource')=='unknown';outcome('Недостаточно данных');select(page,'systemCheck','fix');outcome('Можно после изменения условий');select(page,'actualPlatform','instagram');outcome('Отказаться от предложенного варианта')
        route('А04','stream');basic();assert page.locator('#collab-eventFormat').count()==1;select(page,'eventFormat','onsite');outcome('Можно после изменения условий');select(page,'eventFormat','record');select(page,'actualPlatform','instagram');outcome('Отказаться от предложенного варианта')
        route('А01','offline');basic();fill([('eventFormat','onsite'),('contractCheck','ok'),('checked','yes')]);outcome('Недостаточно данных','требует проверки в А04')
        route('А02','messenger');basic();fill([('contactFormat','push'),('actualPlatform','site'),('resource','ok'),('marking','ok'),('levy','ok'),('contractCheck','ok'),('consent','yes'),('automatic','no'),('data','ok'),('checked','yes')]);outcome('Недостаточно данных','Для push-уведомлений');select(page,'consent','no');outcome('Можно после изменения условий')
        assert not errors,errors
        print('PASS v83 browser: A03 system availability, clearing dependent confirmation, webinar format, old A01 routes, push and consent; no JS errors.')
        browser.close()
if __name__=='__main__':main()
