"""Targeted interaction regression; same inline setup as v79."""
from v79_collaboration_browser import boot, click, select, close, chosen
from playwright.sync_api import sync_playwright

def main():
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
        page=browser.new_page(viewport={'width':1440,'height':1000})
        page.on('pageerror',lambda e:errors.append(str(e)))
        boot(page)
        page.locator('#steps [data-pick="0"]').first.click(); promotion=chosen(page)
        page.select_option('#scope','collaboration')
        click(page,0,'ordinary');click(page,1,'А01');click(page,2,'vk')
        assert page.locator('[data-collab-field]').count()==4
        select(page,'pay','fixed');select(page,'profession','other');select(page,'ad','yes');select(page,'resource','ok');select(page,'checked','yes')
        assert page.locator('#collab-company').count()==0
        click(page,2,'site');assert page.input_value('#collab-pay')=='fixed';assert page.input_value('#collab-profession')=='other';assert page.input_value('#collab-ad')=='unknown';assert page.input_value('#collab-checked')=='unknown'
        select(page,'profession','med');select(page,'company','bad');select(page,'professionalContext','yes');select(page,'profession','other');select(page,'profession','med');assert page.input_value('#collab-company')=='unknown'
        select(page,'profession','other');select(page,'ad','yes');select(page,'checked','yes');page.select_option('#form','self');assert page.input_value('#collab-checked')=='unknown'
        page.locator('[data-collab-add]').click();assert 'Обновить' in page.locator('[data-collab-add]').inner_text()
        page.select_option('#goal','C');page.locator('[data-open-result]').click();assert 'Публикация рекламы на своём ресурсе' in page.locator('#dlg').inner_text();close(page)
        click(page,0,'ordinary');click(page,1,'В01');click(page,2,'site');select(page,'ad','yes');page.locator('[data-open-result]').click();dlg=page.locator('#dlg');assert 'Общий итог' in dlg.inner_text();assert dlg.locator('h3').filter(has_text='Маркировка и отчётность').count()==1;assert dlg.locator('h3').filter(has_text='Ответственность').count()==1;close(page)
        page.on('dialog',lambda d:d.accept());page.locator('[data-collab-reset]').click();assert chosen(page)==[];assert page.locator('[data-collab-remove]').count()==0
        page.select_option('#goal','A');assert chosen(page)==[];page.select_option('#scope','promotion');assert chosen(page)==promotion
        assert not errors,errors
        print('PASS v81: conditional questions, clearing irrelevant facts, preserving independent facts, form invalidation, update, saved-only result, deduplication, reset and old-mode isolation; 0 JS errors.')
        browser.close()
if __name__=='__main__':main()
