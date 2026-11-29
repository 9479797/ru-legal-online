"""Быстрая проверка страниц в браузере: python3 scripts/proverka_brauzer.py

Открывает схему и проходит по одной связке в каждой цели, окна «Календарь», «Сравнить статусы»,
все пояснения и страницу «Маркировка по шагам» для каждого статуса. Ловит ошибки JavaScript.
Полную проверку всех связок делает scripts/proverka_skhemy.js без браузера.
Нужны playwright и Chrome (/usr/bin/google-chrome) или Chromium из playwright.
"""
import pathlib, shutil, sys
from playwright.sync_api import sync_playwright

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"
errs = []
with sync_playwright() as p:
    exe = shutil.which("google-chrome")
    b = p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    pg.route("**/fonts.g*/**", lambda r: r.abort())
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto((SITE / "index.html").as_uri()); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate("window.__printCount=0; window.print=()=>{window.__printCount++}")
    for goal in pg.eval_on_selector_all("#goal option", "e=>e.map(x=>x.value)"):
        pg.select_option("#goal", goal)
        pg.click('[data-pick="0"]')
        kids = pg.query_selector_all('[data-pick="1"]')
        if kids:
            kids[0].click()
            d = pg.query_selector('[data-pick="2"]')
            if d: d.click()
        result = pg.locator('[data-open-result]:visible')
        if result.count():
            result.click()
            assert pg.locator('dialog[open]').count() == 1
            before = pg.evaluate("window.__printCount")
            pg.click('dialog[open] [data-save="print"]')
            pg.wait_for_function("window.__printCount > " + str(before))
            pg.click('dialog[open] .x')
    for form in pg.eval_on_selector_all("#form option", "e=>e.map(x=>x.value)"):
        pg.select_option("#form", form)
        for tool in ["calendar", "compare"]:
            pg.click(f'[data-tool="{tool}"]'); pg.click("dialog .x")
    for x in pg.eval_on_selector_all("[data-explain]", "e=>e.map(x=>x.dataset.explain)"):
        pg.click(f'[data-explain="{x}"]'); pg.click("dialog .x")
    pg.goto((SITE / "markirovka.html").as_uri()); pg.wait_for_timeout(200)
    for form in pg.eval_on_selector_all("#form option", "e=>e.map(x=>x.value)"):
        pg.select_option("#form", form)
    # One unified page; the old risk URL redirects to it.
    pg.goto((SITE / "risk.html").as_uri())
    pg.wait_for_url("**/index.html")
    pg.evaluate("localStorage.clear()")
    pg.reload()
    assert pg.locator("#route-mode").count() == 0, "There must be only one view"
    def sorted_risk(level):
        values = pg.locator(f'#step-{level} .opt').evaluate_all(
            "els=>els.map(e=>e.classList.contains('r')?0:e.classList.contains('y')?1:2)"
        )
        assert values == sorted(values), f"Incorrect risk order at stage {level}: {values}"
    sorted_risk(1)
    pg.select_option("#goal", "book")
    assert pg.locator("#format").input_value() == "file", "Only the digital file format is currently available"
    pg.check("#sample")
    pg.select_option("#scope", "promotion")
    pg.locator('[data-pick="0"][data-id="instagram"]').click()
    sorted_risk(2)
    # Destination cards in third column must also be sorted, even for an informational route.
    pg.locator('[data-pick="1"][data-id="ig-info"]').click()
    sorted_risk(3)
    pg.locator('[data-pick="1"][data-id="word"]').click()
    assert pg.locator(".ig-codeword-flow").is_visible(), "Risk chain must be visible in column 3"
    assert pg.locator(".ig-flow-node").count() == 4, "Four distinct stages required"
    assert pg.locator('[data-ig-flow-dest="site"]').get_attribute("aria-pressed") == "true"
    pg.locator('[data-ig-flow-dest="tg"]').click()
    assert pg.locator('[data-ig-flow-dest="tg"]').get_attribute("aria-pressed") == "true"
    assert "Telegram" in pg.locator(".ig-flow-node").last.inner_text()
    pg.reload()
    assert pg.locator('[data-ig-flow-dest="tg"]').get_attribute("aria-pressed") == "true", "Chosen destination must persist"
    pg.evaluate("window.print=()=>{}")
    pg.locator('#step-3 [data-save="print"]').click()
    assert "Telegram" in pg.locator("#print").inner_text(), "Export must retain chosen destination"
    assert "Instagram" in pg.locator("#print").inner_text(), "Export must retain originating platform"
    # Mobile viewport: actual clicks, persistence, stage back-navigation and sale mode.
    mobile = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    mobile.route("**/fonts.g*/**", lambda r: r.abort())
    mobile.on("pageerror", lambda e: errs.append("mobile: " + str(e)))
    mobile.goto((SITE / "index.html").as_uri())
    mobile.evaluate("localStorage.clear()")
    mobile.reload()
    mobile.locator('[data-pick="0"][data-id="site"]').click()
    mobile.locator('[data-pick="1"][data-id="book-site-page"]').click()
    mobile.locator('[data-pick="2"][data-id="site"]').click()
    assert mobile.locator("#step-4").count() == 1, "Mobile route must reach its result"
    expected = ["site", "book-site-page", "site"]
    assert mobile.evaluate("JSON.parse(localStorage.getItem('skhema-state-all')).path") == expected
    mobile.reload()
    assert mobile.evaluate("JSON.parse(localStorage.getItem('skhema-state-all')).path") == expected, "Mobile route must persist"
    # Invoke the actual breadcrumb handler without Playwright first auto-scrolling the target.
    mobile.evaluate("window.scrollTo(0, Math.min(220, document.documentElement.scrollHeight-innerHeight))")
    before = mobile.evaluate("window.scrollY")
    mobile.locator('[data-step-nav="2"]').evaluate("(el)=>el.click()")
    mobile.wait_for_timeout(120)
    assert mobile.evaluate("JSON.parse(localStorage.getItem('skhema-state-all')).path") == expected[:2], "Back must remove only later selections"
    assert abs(mobile.evaluate("window.scrollY") - before) <= 5, "Stage back must preserve viewport"
    mobile.locator('[data-help="scope"]').click()
    assert mobile.locator("dialog[open]").count() == 1, "Scope explanation must open"
    mobile.keyboard.press("Escape")
    assert mobile.locator("dialog[open]").count() == 0, "Escape must close explanation"
    mobile.select_option("#scope", "sale")
    mobile.locator('[data-sale-place="site"]').click()
    assert mobile.locator('[data-sale-place="site"]').get_attribute("aria-pressed") == "true"
    mobile.select_option("#scope", "promotion")
    mobile.select_option("#scope", "sale")
    assert mobile.locator('[data-sale-place="site"]').get_attribute("aria-pressed") == "true", "Same-route sale choice must persist"
    mobile.locator('[data-step-nav="0"]').evaluate("(el)=>el.click()")
    assert mobile.locator('[data-sale-place="site"]').get_attribute("aria-pressed") == "false", "Sale breadcrumb must reopen choice"
    # Hosted-content product is a separate offer model, not a downloadable file.
    mobile.select_option("#product", "site_access")
    mobile.locator('[data-sale-place="site"]').click()
    access_text = "\n".join(mobile.locator("#steps .journey").all_inner_texts())
    assert "Гигиена беременности" in access_text and "содержимому сайта" in access_text
    assert "PDF" not in access_text, "Hosted-content offer must not promise a file"
    mobile.evaluate("window.__printCount=0; window.print=()=>{window.__printCount++}")
    mobile.locator('#steps [data-save="print"]').click()
    mobile.wait_for_function("window.__printCount >= 1")
    assert mobile.evaluate("window.__printCount") >= 1, "Hosted access result must be printable"
    assert "Гигиена беременности" in mobile.locator("#print").inner_text(), "Print report lost hosted-access product"
    mobile.reload()
    assert mobile.locator("#product").input_value() == "site_access", "Selected access product must persist"
    mobile.select_option("#product", "file")
    assert mobile.locator("#product").input_value() == "file", "File model must stay available"
    mobile.close()
    b.close()
print("Ошибок в браузере нет." if not errs else "Ошибки:\n- " + "\n- ".join(errs))
sys.exit(1 if errs else 0)
