"""Isolated v70 browser test using actual page and data; no external calls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
site = Path(__file__).resolve().parents[1] / 'site'
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={'width':1280,'height':900})
    page.route('http**', lambda route: route.abort())
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto((site/'index.html').as_uri())
    page.evaluate('localStorage.clear()')
    page.reload()
    page.select_option('#scope','sale')
    total=0
    for goal in page.locator('#goal option').evaluate_all('(xs)=>xs.map(x=>x.value)'):
        page.select_option('#goal',goal)
        places=page.locator('[data-pick="0"]').evaluate_all('(xs)=>xs.map(x=>x.dataset.id)')
        variants=[('material','file',False),('material','file',True),('material','print',False),('material','print',True),('site_access','file',False),('site_access','file',True)] if goal=='book' else [(None,None,None)]
        for product,fmt,sample in variants:
            if product:
                page.select_option('#product',product)
                if product=='material': page.select_option('#format',fmt)
                page.locator('#sample').set_checked(sample)
            for place in places:
                page.locator(f'[data-pick="0"][data-id="{place}"]').click()
                for mode in ('info','banner','partner'):
                    page.locator(f'[data-pick="1"][data-id="{mode}"]').click()
                    result=page.locator('#step-3')
                    assert result.count()==1, (goal,place,mode)
                    assert 'Главное условие'.casefold() in result.text_content().casefold(), (goal,place,mode,result.text_content()[:500])
                    details=result.locator('details').last
                    assert not details.evaluate('(x)=>x.open')
                    details.locator('summary').click()
                    assert details.evaluate('(x)=>x.open')
                    summary=page.evaluate('summaryParts()')
                    for heading,items in summary['blocks']:
                        assert heading in result.text_content(), (goal,heading)
                        for item in items:
                            assert item in result.text_content(), (goal,place,mode,item)
                    page.evaluate('window.print=()=>{}')
                    page.locator('#step-3 [data-save="print"]').click()
                    assert 'Редакция v70 · рабочая, на согласовании' in page.locator('#print').text_content()
                    total+=1
    assert total==159, total
    page.select_option('#goal','book')
    page.select_option('#product','material')
    page.select_option('#format','print')
    page.locator('[data-pick="0"][data-id="donut"]').click()
    page.locator('[data-pick="1"][data-id="info"]').click()
    assert 'Не соответствует' in page.locator('#step-3').text_content()
    page.select_option('#scope','promotion')
    page.select_option('#scope','sale')
    page.reload()
    assert 'Не соответствует' in page.locator('#step-3').text_content()
    page.set_viewport_size({'width':390,'height':844})
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth+2')
    assert not errors, errors
    browser.close()
print(f'v70: {total} browser scenarios; no JavaScript errors.')
