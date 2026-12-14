"""Real Chromium regression for v93. Run locally from the complete site archive.
NOT executed in the conversational audit; do not treat this file as test evidence.
Python 3 + playwright; use installed chromium or Playwright's own browser.
All assertions use actual rendered controls and real file:// localStorage.
"""
from pathlib import Path
import json
import os
import shutil
from playwright.sync_api import sync_playwright

from v79_collaboration_browser import boot
ROOT = Path(__file__).resolve().parents[1]
FIXTURES = json.loads((ROOT / "checks/v93_practical_audit_results.json").read_text(encoding="utf-8"))["chainResults"]
LABEL = ["Можно принять при подтверждённых условиях", "Недостаточно данных", "Можно после изменения условий", "Отказаться от предложенного варианта"]

def route(page, action):
    oid, sid, pid = action["path"]
    group = page.evaluate("(sid) => window.CollaborationV78.SCENARIOS.find(x=>x.id===sid).group", sid)
    page.select_option("#goal", group)
    if page.locator("[data-collab-duplicate]").count():
        page.locator("[data-collab-duplicate]").click()
    for i, key in enumerate([oid, sid, pid]):
        page.locator(f'[data-pick="{i}"][data-id="{key}"]').click()
    wanted = action["values"]
    visited = set()
    for _ in range(100):
        controls = page.locator("[data-collab-field]").evaluate_all("(els)=>els.map(e=>({key:e.dataset.collabField,value:e.value,options:[...e.options].map(o=>o.value)}))")
        field = next((f for f in controls if f["key"] in wanted and f["key"] not in visited), None)
        if field is None:
            break
        key = field["key"]
        visited.add(key)
        assert wanted[key] in field["options"], (sid, key, wanted[key])
        page.select_option("#collab-" + key, wanted[key])
    controls = page.locator("[data-collab-field]").evaluate_all("(els)=>els.map(e=>({key:e.dataset.collabField,value:e.value}))")
    lost = [f for f in controls if f["key"] in wanted and wanted[f["key"]] != f["value"]]
    assert not lost, (sid, lost)
    page.locator("[data-collab-add]").click()

def outcome(page, expected, combined):
    page.locator("[data-open-result]").first.click()
    heading = "Общий итог" if combined else "Правовая оценка"
    block = page.locator("#dlg section.note").filter(has=page.locator("h3", has_text=heading)).first
    assert LABEL[expected] in block.inner_text(), (heading, block.inner_text())
    page.locator("#dlg .x").click()

def run():
    errors = []
    with sync_playwright() as p:
        executable = os.getenv("CHROMIUM_PATH") or shutil.which("chromium")
        options = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
        if executable:
            options["executable_path"] = executable
        browser = p.chromium.launch(**options)
        try:
            for fixture in FIXTURES:
                print(fixture["name"],flush=True)
                page = browser.new_page(viewport={"width": 1440, "height": 1000}, accept_downloads=True,reduced_motion="reduce")
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("dialog", lambda d: d.accept())
                page.set_default_timeout(5000)
                boot(page)
                page.select_option("#scope", "collaboration")
                page.select_option("#form", fixture["form"])
                for action in fixture["actions"]:
                    route(page, action)
                n = len(fixture["actions"])
                assert page.locator("[data-collab-remove]").count() == n, fixture["name"]
                outcome(page, fixture["before"], True)
                review = page.locator("#collab-chain-review")
                assert review.is_enabled()
                review.select_option("ok")
                outcome(page, fixture["after"], True)
                saved = page.evaluate("window.__testStorage || Object.fromEntries(Object.entries(localStorage))")
                page.close()
                page = browser.new_page(viewport={"width":1440,"height":1000},accept_downloads=True,reduced_motion="reduce")
                page.set_default_timeout(5000)
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.on("dialog", lambda d: d.accept())
                boot(page,saved)
                assert page.input_value("#scope") == "collaboration", fixture["name"]
                assert page.locator("[data-collab-remove]").count() == n, fixture["name"]
                assert page.input_value("#collab-chain-review") == "ok", fixture["name"]
                outcome(page, fixture["after"], True)
                # Reconfirm after form change, and check one action can be removed independently.
                other_form = "ooo" if fixture["form"] != "ooo" else "ip"
                page.select_option("#form", other_form)
                assert page.input_value("#collab-chain-review") == "unknown"
                page.locator("[data-collab-remove]").last.click()
                assert page.locator("[data-collab-remove]").count() == n - 1
                page.close()
            # Navigation, retained draft, independent old modes, narrow viewport and export.
            page = browser.new_page(viewport={"width": 1440, "height": 1000}, accept_downloads=True,reduced_motion="reduce")
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("dialog", lambda d: d.accept())
            page.set_default_timeout(5000)
            boot(page)
            page.select_option("#scope", "collaboration")
            page.select_option("#form", "ip")
            first = FIXTURES[-1]["actions"][0]
            route(page, first)
            page.locator("[data-collab-duplicate]").click()
            page.select_option("#collab-ad", "yes")
            page.select_option("#goal", "C")
            for i, key in enumerate(["ordinary", "В01", "site"]):
                page.locator(f'[data-pick="{i}"][data-id="{key}"]').click()
            page.select_option("#collab-ad", "yes")
            page.select_option("#goal", "A")
            assert page.input_value("#collab-ad") == "yes"
            assert page.locator('[data-collab-draft-group="C"]').count()
            page.locator('[data-collab-discard="C"]').click()
            page.locator('[data-collab-discard="A"]').click()
            outcome(page, 0, False)
            page.locator("[data-open-result]").first.click()
            with page.expect_download(timeout=10000) as dl:
                page.locator('#dlg [data-save="file"]').click()
            assert "Рекламное сотрудничество" in Path(dl.value.path()).read_text(encoding="utf-8")
            page.locator("#dlg .x").click()
            page.select_option("#scope", "promotion")
            page.select_option("#scope", "sale")
            page.select_option("#scope", "collaboration")
            assert page.locator("[data-collab-remove]").count() == 1
            page.set_viewport_size({"width": 390, "height": 844})
            dims = page.evaluate("({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth})")
            assert dims["s"] <= dims["w"] + 2, dims
            assert not errors, errors
            print("PASS: inline Chromium; 11 composition fixtures / 24 actions, real inputs, reload, review, removal, draft navigation, export, mode switch and narrow layout; no pageerror.")
        finally:
            browser.close()

if __name__ == "__main__":
    run()
