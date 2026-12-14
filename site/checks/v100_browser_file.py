"""Real Chromium with all original relative assets inlined, as in v93. Not file://."""
from v79_collaboration_browser import boot,click,close,chosen
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,shutil

def main():
 errors=[]; counts={'objects':0,'scenarios':0,'places':0,'dialogs':0}
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']);page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce');page.set_default_timeout(5000);page.on('pageerror',lambda e: errors.append(str(e)));page.goto((Path(__file__).resolve().parents[1]/"index.html").as_uri(),wait_until="domcontentloaded")
  page.select_option('#scope','collaboration');page.select_option('#form','ip')
  def dialog(lv,id,mode):
   before=chosen(page);page.locator(f'[data-{mode}="{lv}"][data-id="{id}"]').evaluate('(el)=>el.click()');d=page.locator('#dlg');assert d.evaluate('(el)=>el.open');text=d.inner_text();assert 'Источники' in text and '11.12.2026' in text,(lv,id,mode,text);assert len(text)>350;assert 'Используйте общий справочник' not in text
   if mode=='fines' and lv==2 and id=='instagram':assert '4 000–20 000' in text and '100 000–500 000' in text,text
   close(page);assert chosen(page)==before;counts['dialogs']+=1
   return text
  objects=page.evaluate('CollaborationV78.OBJECTS.map(x=>x.id)')
  for id in objects:
   for m in ['more','fines']:dialog(0,id,m)
   counts['objects']+=1
  click(page,0,'ordinary');cases=page.evaluate('CollaborationV78.SCENARIOS.map(s=>[s.group,s.id,CollaborationV78.destinations(s,{id:"ordinary"}).map(x=>x.id)])');seen=set()
  for g,s,places in cases:
   page.select_option('#goal',g)
   if 'ordinary' not in chosen(page):click(page,0,'ordinary')
   for m in ['more','fines']:dialog(1,s,m)
   counts['scenarios']+=1
   click(page,1,s)
   for id in places:
    if id in seen:continue
    for m in ['more','fines']:dialog(2,id,m)
    seen.add(id);counts['places']+=1
  assert counts['places']==23
  page.select_option('#goal','A');click(page,0,'ordinary');click(page,1,'А01')
  def color(id):return page.locator(f'[data-pick="2"][data-id="{id}"]').evaluate('(e)=>e.closest(".opt").className')
  assert ' g ' in ' '+color('site')+' ';assert ' g ' in ' '+color('vk')+' ';assert ' y ' in ' '+color('tg')+' ';assert ' r ' in ' '+color('instagram')+' '
  click(page,0,'rx');click(page,1,'А01');assert ' r ' in ' '+color('site')+' '
  page.set_viewport_size({'width':390,'height':844});dialog(2,'instagram','fines');dims=page.evaluate('({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth})');assert dims['s']<=dims['w']+2,dims
  assert not errors,errors;print(json.dumps({**counts,'chromium':browser.version,'page_errors':len(errors),'mobile':True,'method':'file_url'},ensure_ascii=False));browser.close()
if __name__=='__main__':main()
