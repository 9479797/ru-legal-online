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

def assert_page_scrolls_over_card(page, label):
    page.evaluate("window.scrollTo(0,0)")
    card = page.locator(".route-board .board-choices .opt .bd").first
    card.wait_for(state="visible")
    box = card.bounding_box()
    assert box and box["width"] > 0 and box["height"] > 0, f"{label}: first card is not visible"
    before = page.evaluate("window.scrollY")
    page.mouse.move(box["x"] + min(box["width"] / 2, 80), box["y"] + min(box["height"] / 2, 12))
    page.mouse.wheel(0, 520)
    page.wait_for_timeout(120)
    after = page.evaluate("window.scrollY")
    assert after > before, f"{label}: wheel over a card must scroll the document"
    style = card.evaluate("(el) => { const s=getComputedStyle(el.closest('.board-choices')); return {overflow:s.overflowY,maxHeight:s.maxHeight}; }")
    assert style["overflow"] == "visible" and style["maxHeight"] == "none", f"{label}: nested card scroller remains: {style}"
    page.evaluate("window.scrollTo(0,0)")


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
    # Approved v20.7 keeps file/print options. Hosted access is a separate product.
    pg.select_option("#goal", "book")
    pg.select_option("#product", "site_access")
    assert pg.locator("#format-setting").is_hidden(), "File/print selector must not appear for website access"
    pg.locator('[data-pick="0"][data-id="site"]').click()
    pg.locator('[data-pick="1"][data-id="book-site-page"]').click()
    pg.locator('[data-pick="2"][data-id="site"]').click()
    assert pg.locator("#step-4").count() == 1, "Access route should reach the third result step"
    assert pg.locator("#scope").count() == 1, "Promotion/Sale selector is missing"
    assert pg.locator("#step-4 .landing-review").count() == 1, "Destination review missing from the chosen ad route"
    # Save a separate course route in Promotion before switching the scope.
    pg.select_option("#scope", "promotion")
    pg.select_option("#goal", "course")
    pg.locator('[data-pick="0"][data-id="vk"]').click()
    pg.locator('[data-pick="1"][data-id="c-vk-post"]').click()
    pg.locator('[data-pick="2"][data-id="csite"]').click()
    assert pg.locator("#step-4").count() == 1, "Promotion course route setup failed"
    pg.set_viewport_size({"width": 1280, "height": 620})
    assert_page_scrolls_over_card(pg, "Promotion")
    pg.set_viewport_size({"width": 1280, "height": 900})
    pg.select_option("#scope", "sale")
    assert pg.locator("#goal-label").inner_text() == "Что продаём"
    pg.locator('[data-pick="0"][data-id="csite"]').click()
    pg.locator('[data-pick="1"][data-id="info"]').click()
    assert pg.locator("#step-3.sale-result-step").count() == 1, "Sale result missing"
    assert "правовая квалификация" in pg.locator("#step-3").inner_text().lower()
    pg.set_viewport_size({"width": 1280, "height": 620})
    assert_page_scrolls_over_card(pg, "Sale")
    pg.set_viewport_size({"width": 1280, "height": 900})
    pg.select_option("#scope", "promotion")
    assert pg.locator("#goal-label").inner_text() == "Что рекламируем"
    assert pg.locator("#step-4").count() == 1, "Promotion course path was not preserved"
    pg.select_option("#scope", "sale")
    assert pg.locator("#step-3.sale-result-step").count() == 1, "Sale path was not preserved"
    pg.reload()
    assert pg.locator("#scope").input_value() == "sale", "Sale mode was not restored after reload"
    assert pg.locator("#step-3.sale-result-step").count() == 1, "Sale path was not restored after reload"
    pg.select_option("#goal", "book")
    assert pg.locator("#step-1 .opt.sale-node").count() == 5, "Book sale destinations missing"
    pg.reload()
    assert pg.locator("#product").input_value() == "site_access", "Hosted access selection must persist"
    pg.select_option("#product", "material")
    assert pg.locator("#format-setting").is_visible(), "Approved material format selector disappeared"
    pg.select_option("#format", "print")
    pg.select_option("#product", "site_access")
    pg.select_option("#product", "material")
    assert pg.locator("#format").input_value() == "print", "Approved print choice must be restored"
    pg.select_option("#format", "file")
    # In a mobile viewport, verify product access offer, persistence and printable result.
    mob = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1)
    mob.route("**/fonts.g*/**", lambda r: r.abort())
    mob.on("pageerror", lambda e: errs.append("mobile: " + str(e)))
    mob.goto((SITE / "index.html").as_uri())
    mob.evaluate("localStorage.clear()")
    mob.reload()
    mob.select_option("#product", "site_access")
    mob.locator('[data-pick="0"][data-id="site"]').click()
    mob.locator('[data-pick="1"][data-id="book-site-page"]').click()
    mob.locator('[data-pick="2"][data-id="site"]').click()
    assert mob.locator("#step-4 .landing-review").count() == 1, "Mobile destination review missing"
    mob.set_viewport_size({"width": 390, "height": 620})
    assert_page_scrolls_over_card(mob, "Mobile")
    mob.set_viewport_size({"width": 390, "height": 844})
    assert mob.evaluate("document.documentElement.scrollWidth <= window.innerWidth+2"), "Mobile settings overflow the viewport"
    mob.evaluate("window.__printCount=0;window.print=()=>{window.__printCount++}")
    mob.locator("[data-open-result]:visible").first.click()
    mob.locator('dialog[open] [data-save="print"]').click()
    mob.wait_for_function("window.__printCount > 0")
    assert "Гигиена беременности" in mob.locator("#print").inner_text(), "Mobile printed report lost the product"
    assert "Что проверить в месте назначения" in mob.locator("#print").inner_text(), "Destination requirements missing in export"
    mob.locator("dialog[open] .x").click()
    mob.reload()
    assert mob.locator("#product").input_value() == "site_access", "Mobile product selection was not restored"
    mob.close()
    # Desktop visual regression: main selectors stay in one row; product/excerpt
    # remain fully visible, never hidden behind horizontal scrolling.
    for width in (1024, 1280, 1440):
        pg.set_viewport_size({"width": width, "height": 900})
        pg.select_option("#goal", "book")
        for product in ("material", "site_access"):
            pg.select_option("#product", product)
            geometry = pg.evaluate("""() => {
              const fields = document.querySelector('.hero .fields');
              const bounds = fields.getBoundingClientRect();
              const ids = ['#form','#goal','#product'];
              const visible = ids.every(id => {
                const r = document.querySelector(id).getBoundingClientRect();
                return r.width > 0 && r.left >= bounds.left - 2 && r.right <= bounds.right + 2;
              });
              const excerpt = document.querySelector('#book-settings .sample-with-help').getBoundingClientRect();
              const main = ['#form','#goal'].map(id => document.querySelector(id).getBoundingClientRect());
              return {
                noHorizontalClip: fields.scrollWidth <= fields.clientWidth + 2,
                visibleControls: visible,
                excerptVisible: excerpt.right <= bounds.right + 2,
                primarySingleRow: Math.max(...main.map(r => r.y)) - Math.min(...main.map(r => r.y)) <= 2
              };
            }""")
            assert all(geometry.values()), f"Header controls clipped or reordered at {width}px / {product}: {geometry}"
    pg.goto((SITE / "markirovka.html").as_uri()); pg.wait_for_timeout(200)
    for form in pg.eval_on_selector_all("#form option", "e=>e.map(x=>x.value)"):
        pg.select_option("#form", form)
    b.close()
print("Ошибок в браузере нет." if not errs else "Ошибки:\n- " + "\n- ".join(errs))
sys.exit(1 if errs else 0)
