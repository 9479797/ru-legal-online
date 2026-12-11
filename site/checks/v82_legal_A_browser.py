"""A-group conditional gates exercised through actual form controls."""
from v79_collaboration_browser import boot, click, select, close, chosen
from playwright.sync_api import sync_playwright

def main():
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        page=browser.new_page(viewport={'width':1440,'height':1000})
        page.on('pageerror',lambda e:errors.append(str(e)))
        boot(page); page.select_option('#scope','collaboration');page.select_option('#goal','A');page.select_option('#form','ip')
        def route(s,d,o='ordinary'):
            click(page,0,o);click(page,1,s);click(page,2,d)
        def outcome(label):
            page.locator('[data-open-result]').first.click();assert label in page.locator('#dlg').inner_text();close(page)
        def fill(vals):
            for k,v in vals:select(page,k,v)
        def basic():fill([('ad','yes'),('pay','fixed'),('profession','other'),('image','no'),('audience','general'),('owner','self'),('agent','service'),('material','ok')])
        route('А01','vk');basic();select(page,'checked','yes');outcome('Недостаточно данных');select(page,'material','forbidden');outcome('Отказаться от предложенного варианта');select(page,'material','ok')
        fill([('resource','ok'),('contractCheck','ok'),('marking','ok'),('levy','ok'),('checked','yes')]);outcome('Можно принять при подтверждённых условиях')
        select(page,'levy','fix');outcome('Можно после изменения условий');select(page,'levy','ok');select(page,'checked','yes');outcome('Можно принять при подтверждённых условиях')
        route('А03','system');basic();assert page.locator('#collab-actualPlatform').count()==1;select(page,'actualPlatform','instagram');outcome('Отказаться от предложенного варианта');select(page,'actualPlatform','vk');assert page.input_value('#collab-resource')=='unknown';assert page.input_value('#collab-marking')=='unknown';assert page.input_value('#collab-levy')=='unknown';assert page.input_value('#collab-checked')=='unknown'
        route('А02','messenger');basic();fill([('actualPlatform','other'),('contactFormat','direct'),('data','no')]);outcome('Можно после изменения условий');select(page,'contactFormat','public');assert page.locator('#collab-consent').count()==0;assert page.locator('#collab-data').count()==0;outcome('Недостаточно данных')
        route('А04','offline');basic();assert page.locator('#collab-marking').count()==0;select(page,'eventFormat','both');assert page.locator('#collab-marking').count()==1;select(page,'actualPlatform','instagram');outcome('Отказаться от предложенного варианта');select(page,'eventFormat','onsite');assert page.locator('#collab-marking').count()==0;assert page.locator('#collab-actualPlatform').count()==0
        route('А01','vk','bad');fill([('ad','yes'),('pay','fixed'),('profession','med'),('company','bad'),('professionalContext','yes'),('conflict','no'),('exception','none')]);page.select_option('#form','ooo');assert page.locator('#collab-recipient').count()==1;select(page,'recipient','organization');outcome('Недостаточно данных');select(page,'recipient','person');outcome('Отказаться от предложенного варианта')
        assert not errors,errors
        print('PASS v82 browser: A01–A04 gates, positive only with all confirmations, resource/format invalidation, data, recipient, actual platform and no JS errors.')
        browser.close()
if __name__=='__main__':main()
