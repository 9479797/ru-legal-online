/* End-to-end browser smoke test of the working site (not legal approval).
 * Run: npm install --no-save --no-package-lock playwright@1.57.0
 *      npx playwright install chromium
 *      node site/checks/browser_smoke.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const output = path.resolve(root, '..', 'browser-artifacts');
fs.mkdirSync(output, {recursive:true});

const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8'};
function serverForSite(){
  return http.createServer((req, res)=>{
    const requestPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const full = path.resolve(root, '.' + requestPath);
    if (full !== root && !full.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    const target = fs.existsSync(full) && fs.statSync(full).isDirectory() ? path.join(full, 'index.html') : full;
    fs.readFile(target,(err, data)=>{
      if(err){res.writeHead(404);res.end('Not found');return;}
      res.writeHead(200,{'Content-Type':mime[path.extname(target)] || 'application/octet-stream'});
      res.end(data);
    });
  });
}
async function selectCard(page, stage, id){
  const el = page.locator('#steps button[data-pick="' + stage + '"][data-id="' + id + '"]');
  assert.equal(await el.count(),1,'Missing or duplicate card: '+stage+'/'+id);
  await el.click({timeout:15000});
}
async function assertPageScrollsOverCard(page,label){
  await page.evaluate(()=>window.scrollTo(0,0));
  const target=page.locator('.route-board .board-choices .opt .bd').first();
  await target.waitFor({state:'visible'});
  const box=await target.boundingBox();
  assert(box&&box.width>0&&box.height>0,label+': first card is not visible');
  const before=await page.evaluate(()=>window.scrollY);
  await page.mouse.move(box.x+Math.min(box.width/2,80),box.y+Math.min(box.height/2,12));
  await page.mouse.wheel(0,520);
  await page.waitForTimeout(120);
  const after=await page.evaluate(()=>window.scrollY);
  assert(after>before,label+': wheel over a card must scroll the document, not trap inside the card list');
  const style=await target.evaluate(el=>{const list=el.closest('.board-choices');const s=getComputedStyle(list);return {overflowY:s.overflowY,maxHeight:s.maxHeight};});
  assert.equal(style.overflowY,'visible',label+': card list must not become a nested scroll container');
  assert.equal(style.maxHeight,'none',label+': card list must not have a fixed height');
  await page.evaluate(()=>window.scrollTo(0,0));
}
async function checkMainRoute(page){
  await selectCard(page,0,'site');
  await selectCard(page,1,'book-site-page');
  await selectCard(page,2,'site');
  assert.equal(await page.locator('#step-4').count(),1,'Main route lacks result');
  assert((await page.locator('#step-4').innerText()).includes('Что произойдёт после перехода'),'Missing offer-preview explanation');
  await page.screenshot({path:path.join(output,'desktop-result.png'),fullPage:false});
}
async function checkBackAndPersistence(page){
  const pos = await page.evaluate(()=>{window.scrollTo(0,Math.min(300,document.body.scrollHeight-window.innerHeight));return window.scrollY;});
  const breadcrumb = page.locator('[data-step-nav="2"]');
  assert.equal(await breadcrumb.count(),1,'Missing stage-2 back button');
  // Dispatch without letting Playwright scroll to the control: tests the application's own scroll handling.
  await breadcrumb.dispatchEvent('click');
  await page.waitForTimeout(120);
  const now = await page.evaluate(()=>window.scrollY);
  assert(Math.abs(now-pos)<=4,'Going back changed the viewport position: '+pos+' -> '+now);
  assert.equal(await page.locator('#step-4').count(),0,'Going back should clear the previous result');
  assert.equal(await page.locator('#step-2').count(),1,'Going back should keep the platform and reopen method choice');
  await selectCard(page,1,'book-site-page');
  await selectCard(page,2,'site');
  await page.locator('#format').selectOption('print');
  await page.locator('#sample').check();
  assert.equal(await page.locator('#step-4').count(),1);
  const prior = await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')));
  assert.deepEqual(prior.path,['site','book-site-page','site'],'Selected route not saved');
  assert.equal(prior.format,'print');
  assert.equal(prior.sample,true);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#format').inputValue(),'print','Format not restored');
  assert.equal(await page.locator('#sample').isChecked(),true,'Sample option not restored');
  assert.equal(await page.locator('#step-4').count(),1,'Full route not restored after reload');
  await page.screenshot({path:path.join(output,'desktop-restored.png'),fullPage:false});
}
async function checkTwoModeUI(page){
  await page.setViewportSize({width:1440,height:620});
  assert.deepEqual(await page.locator('#scope option').evaluateAll(options=>options.map(o=>o.value)),['promotion','sale','collaboration'],'All three review modes must remain available');
  assert.equal(await page.locator('#goal option').count(),10,'All ten products/goals must remain');
  assert.equal(await page.locator('.landing-review').count(),1,'Destination review missing from promotion result');
  assert((await page.locator('.landing-review').innerText()).includes('Проверка предложения'),'Promotion destination review absent');
  await page.locator('#goal').selectOption('course');
  await selectCard(page,0,'vk'); await selectCard(page,1,'c-vk-post'); await selectCard(page,2,'csite');
  assert.equal(await page.locator('#step-4').count(),1,'Promotion flow changed');
  await assertPageScrollsOverCard(page,'Promotion');
  await page.locator('#scope').selectOption('sale');
  assert.equal(await page.locator('#goal-label').innerText(),'Что продаём');
  assert.equal(await page.locator('body').getAttribute('data-route-scope'),'sale');
  assert.equal(await page.locator('#step-1 .opt.sale-node').count(),2,'Course sale locations should use shared cards');
  assert.equal(await page.locator('.route-board.sale-board').count(),1,'Sale board should use the same board renderer');
  await selectCard(page,0,'csite'); await selectCard(page,1,'info');
  assert.equal(await page.locator('#step-3.sale-result-step').count(),1,'Sale legal result should remain visible below the two choice columns');
  assert((await page.locator('#step-3').innerText()).toLowerCase().includes('правовая квалификация'),'Sale result lacks legal qualification');
  assert((await page.locator('#step-3').innerText()).toLowerCase().includes('что проверить и исправить'),'Sale result lacks practical actions');
  await assertPageScrollsOverCard(page,'Sale');
  const saleState=await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')));
  assert.equal(saleState.scope,'sale'); assert.deepEqual(saleState.path,['csite','info']);
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#scope').inputValue(),'sale','Sale mode was not restored after reload');
  assert.equal(await page.locator('#step-3.sale-result-step').count(),1,'Sale path was not restored after reload');
  await page.locator('#scope').selectOption('promotion');
  assert.equal(await page.locator('#goal-label').innerText(),'Что рекламируем');
  assert.equal(await page.locator('#step-4').count(),1,'Promotion path was lost after switching to Sale');
  assert.deepEqual((await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')))).path,['vk','c-vk-post','csite']);
  await page.locator('#scope').selectOption('sale');
  assert.equal(await page.locator('#step-3.sale-result-step').count(),1,'Sale path was not restored');
  const [saleDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#step-3 [data-save="file"]').click()
  ]);
  const saleFilePath = await saleDownload.path();
  assert(saleFilePath,'Sale HTML export did not create a downloadable file');
  const saleFile = await fs.promises.readFile(saleFilePath,'utf8');
  const requirement=await page.evaluate(()=>window.SaleFlow.inspect(window.SCHEMA,'course','csite','info').destination.requirement);
  const exportText=await page.evaluate(html=>new DOMParser().parseFromString(html,'text/html').body.textContent,saleFile);
  assert(exportText.includes(requirement),'Sale HTML export lost legal requirement');
  assert(exportText.includes('Главное условие') && exportText.includes('v77 · утверждена 07.12.2026'),'Sale export lost approved v77 status or structure');
  await page.evaluate(()=>{window.print=()=>{};});
  await page.locator('#step-3 [data-save="print"]').click();
  assert((await page.locator('#print').textContent()).includes(requirement),'Sale print export lost legal requirement');
  await page.locator('#goal').selectOption('book');
  assert.equal(await page.locator('#book-settings').isVisible(),true);
  assert.equal(await page.locator('#step-1 .opt.sale-node').count(),5,'Book destinations should remain five');
  await page.locator('#scope').selectOption('promotion');
  assert.equal(await page.locator('#step-4').count(),1,'Switching back to Promotion must preserve its independent book route');
}
async function checkInfluencerPlatforms(page){
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  await selectCard(page,0,'bloggers');
  await selectCard(page,1,'bl-paid');
  assert.equal(await page.locator('#publisher').count(),1,'Missing actual publisher selector');
  await page.locator('#publisher').selectOption('instagram');
  const warning=page.locator('#step-3 [data-study-warning]');
  assert.equal(await warning.count(),1,'Instagram publisher warning absent');
  assert.match(await warning.innerText(),/Реклама в Instagram запрещена/);
  assert.match(await warning.innerText(),/Не запускайте такое размещение/);
  assert.equal(await page.locator('#step-4').count(),0,'Prohibited influencer destination should not be completed');
  assert.equal(await page.locator('#step-3 [data-pick="2"]').count(),0,'Prohibited route exposed before explicit study consent');
  await page.locator('#step-3 [data-study-risk]').click();
  await selectCard(page,2,'site');
  await page.locator('[data-open-result]').first().click();
  const studyDialog=page.locator('dialog[open]');
  assert.match(await studyDialog.innerText(),/Не запускайте такое размещение/);
  assert.match(await studyDialog.innerText(),/УСЛОВНЫЕ ДЕЙСТВИЯ — НЕ РАЗРЕШЕНИЕ НА РЕКЛАМУ/i);
  await page.evaluate(()=>{window.print=()=>{};});
  await studyDialog.locator('[data-save="print"]').click();
  assert.match(await page.locator('#print').innerText(),/Не запускайте такое размещение/);
  await studyDialog.locator('.x').click();
  await page.locator('#publisher').selectOption('vk');
  assert.equal(await page.locator('#steps button[data-pick="2"][data-id="site"]').count(),1,'Allowed destination not restored');
  await selectCard(page,2,'site');
  assert.equal(await page.locator('#step-4').count(),1,'Publisher choice was not used');
}
async function checkCriticalTerminals(page){
  const cases=[
    ['instagram','word'],['instagram','target'],
    ['telegram','tg-vpn'],['youtube','yt-vpn'],['tiktok','tt-vpn'],
    ['bloggers','bl-doctor'],['bloggers','bl-banned'],['direct','dir-med']
  ];
  for(const [platform,method] of cases){
    await page.evaluate(()=>localStorage.clear());
    await page.reload({waitUntil:'domcontentloaded'});
    await selectCard(page,0,platform);
    await selectCard(page,1,method);
    assert.equal(await page.locator('#step-4').count(),0,'P0 wrongly produced a finished offer: '+platform+'/'+method);
    assert.equal(await page.locator('#steps [data-pick="2"]').count(),0,'P0 wrongly permits a destination: '+platform+'/'+method);
    const result=await page.locator('#steps').innerText();
    assert(result.includes('Почему')||result.includes('Требуется')||result.includes('проверить'),'P0 warning not displayed: '+platform+'/'+method);
  }
}
async function checkPresaleDraft(page){
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#goal').selectOption('presale');
  assert.equal(await page.locator('#goal').inputValue(),'presale');
  await selectCard(page,0,'vk');
  await selectCard(page,1,'p-vk-early');
  assert((await page.locator('#steps').innerText()).includes('собственном') || (await page.locator('#steps').innerText()).includes('курсе'),'Goal2 legal text not rendered');
  await selectCard(page,2,'plsite');
  assert.equal(await page.locator('#step-4').count(),1,'Goal2 destination not rendered');
  assert((await page.locator('#step-4').innerText()).includes('оплата не подтверждена'),'Offer step must not be presented as completed payment');
  await selectCard(page,0,'bloggers');
  const paid=page.locator('#step-2 button[data-pick="1"][data-id="presale-bl-paid"]').first();
  assert.equal(await paid.count(),1,'Paid blogger route button must exist');
  assert(await paid.evaluate(el=>el.closest('.opt')?.classList.contains('y')),'Unverified paid blogger route must be yellow');
  await selectCard(page,1,'presale-bl-paid');
  await page.locator('#step-2 button[data-more="1"][data-id="presale-bl-paid"]').first().click();
  assert((await page.locator('#dlg').innerText()).includes('URL'),'Actual publication platform warning absent');
  await page.locator('#dlg .x').click();
  await selectCard(page,0,'instagram');
  assert.equal(await page.locator('#step-2 button[data-pick="1"][data-id="p-ig-info"]').count(),1,'Instagram conditional own-product info lost');
  await selectCard(page,1,'p-ig-ad');
  assert.equal(await page.locator('#step-4').count(),0,'Instagram advertising terminal must not produce an offer');
  await selectCard(page,0,'list');
  await selectCard(page,1,'p-wl-old');
  assert.equal(await page.locator('#step-4').count(),0,'Old-base without opt-in should warn instead of offering purchase');
  await selectCard(page,1,'p-wl-mail');
  await selectCard(page,2,'plsite');
  assert.equal(await page.locator('#step-4').count(),1,'Consented email route should still reach the offer preview');
  assert((await page.locator('#step-4').innerText()).includes('не подтверждена'),'Email offer must not become completed purchase');
  await selectCard(page,0,'list');
  await selectCard(page,1,'p-wl-form');
  await selectCard(page,2,'gc');
  assert((await page.locator('#step-4').innerText()).includes('не покупка'),'Waiting-list signup must not count as purchase');
  await selectCard(page,0,'youtube');
  await selectCard(page,1,'presale-yt-tg');
  await selectCard(page,2,'tg');
  assert((await page.locator('#step-4').innerText()).includes('не оформление заказа'),'Cross-channel link must not count as sale');
  await selectCard(page,0,'tiktok');
  await selectCard(page,1,'presale-tt-move');
  await selectCard(page,2,'vk');
  assert((await page.locator('#step-4').innerText()).includes('не оформление заказа'),'Republished clip must not become sale');
  await selectCard(page,0,'rutube');
  await selectCard(page,1,'presale-rt-expert');
  await selectCard(page,2,'plsite');
  assert((await page.locator('#step-4').innerText()).includes('не покупка'),'Information page must not become sale');
  assert((await page.locator('#step-4').innerText()).includes('Исходная площадка: Rutube'), 'Origin missing from complete result');
  await selectCard(page,0,'webinar');
  await selectCard(page,1,'p-web-program');
  await selectCard(page,2,'plsite');
  assert((await page.locator('#step-4').innerText()).includes('Предложение предпродажи'),'Partial course for sale was misclassified as information');
  await selectCard(page,0,'youtube');
  await selectCard(page,1,'presale-yt-tg');
  await selectCard(page,2,'tg');
  // DesktopBoard opens the complete result in a dialog; the underlying
  // step-4 savebar is intentionally hidden until the dialog is opened.
  const openResult=page.locator('[data-open-result]:visible').first();
  assert.equal(await openResult.count(),1,'Visible result-opening button not found');
  await openResult.click();
  assert.equal(await page.locator('dialog[open]').count(),1,'Result dialog did not open');
  assert((await page.locator('dialog[open]').innerText()).includes('Исходная площадка: YouTube'), 'YouTube restrictions missing from visible result');
  await page.evaluate(()=>{window.__printCount=0;window.print=()=>{window.__printCount++;};});
  await page.locator('dialog[open] [data-save="print"]').click();
  assert((await page.locator('#print').innerText()).includes('YouTube'), 'Exported summary omitted source platform');
  assert(!(await page.locator('#print').innerText()).includes('undefined'), 'Exported legal disclaimer is undefined');
  await page.locator('dialog[open] .x').click();
  await page.locator('#goal').selectOption('book');
  await page.locator('#product').selectOption('site_access');
  assert(await page.locator('#format-setting').isHidden(), 'Site access must hide material format selector');
  assert.equal(await page.locator('#scope').count(),1,'Promotion/Sale selector is missing');
  assert.deepEqual(await page.locator('#scope option').evaluateAll(options=>options.map(o=>o.value)),['promotion','sale','collaboration'],'All three review modes must remain available');
  assert.equal(await page.locator('#scope').inputValue(),'promotion','Promotion remains the default review mode');
  assert((await page.locator('#product').inputValue())==='site_access','Product access selector lost');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#product').inputValue(),'site_access', 'Approved site-access setting must persist');
  await page.locator('#product').selectOption('material');
  await page.locator('#format').selectOption('print');
  await page.locator('#product').selectOption('site_access');
  await page.locator('#product').selectOption('material');
  assert.equal(await page.locator('#format').inputValue(),'print','Approved material format not preserved');
  await page.locator('#goal').selectOption('presale');
  await page.screenshot({path:path.join(output,'presale-goal2-draft.png'),fullPage:false});
}


async function checkPromotionAudit(page){
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#goal').selectOption('course');
  await selectCard(page,0,'bloggers');
  assert.equal(await page.locator('#actual-blog-publisher').count(),1,'Actual blogger publication platform not selectable');
  await selectCard(page,1,'c-bl-paid');
  assert.equal(await page.locator('#step-4').count(),0,'Unverified blogger platform wrongly produces finished result');
  await page.locator('#actual-blog-publisher').selectOption('instagram');
  assert.equal(await page.locator('#step-4').count(),0,'Instagram paid blogger route incorrectly allowed');
  assert.match(await page.locator('#step-3 [data-study-warning]').innerText(),/Рекламное размещение в Instagram запрещено/);
  assert.equal(await page.locator('#step-3 [data-study-risk]').count(),1,'Explicit study gate absent');
  assert.equal(await page.locator('#step-3 [data-pick="2"]').count(),0,'Prohibited route exposed before explicit study consent');
  await page.locator('#actual-blog-publisher').selectOption('youtube');
  await selectCard(page,2,'csite');
  assert((await page.locator('#step-4').innerText()).includes('25.03.2026'),'YouTube warning absent from final outcome');
  const youtubeWarning=page.locator('#step-4 [data-study-warning]');
  assert.equal(await youtubeWarning.count(),1,'Restricted YouTube outcome lacks a warning');
  assert.match(await youtubeWarning.innerText(),/это не разрешение рекламы/);
  assert.match(await youtubeWarning.innerText(),/проверяются отдельно до запуска/);
  await page.locator('#steps [data-open-result]').first().click();
  assert((await page.locator('dialog[open]').innerText()).includes('Фактическая площадка блогера: YouTube'),'Visible outcome lost source platform');
  assert.match(await page.locator('dialog[open] [data-study-warning]').innerText(),/это не разрешение рекламы/);
  await page.evaluate(()=>{window.print=()=>{};});
  await page.locator('dialog[open] [data-save="print"]').click();
  assert((await page.locator('#print').innerText()).includes('Фактическая площадка блогера: YouTube'),'Export lost actual blogger publication platform');
  assert.match(await page.locator('#print').innerText(),/это не разрешение рекламы/);
  await page.locator('dialog[open] .x').click();
  await page.locator('#actual-blog-publisher').selectOption('vk');
  await selectCard(page,2,'csite');
  assert((await page.locator('#step-4').innerText()).includes('Фактическая площадка блогера: VK'),'VK selection not applied');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#actual-blog-publisher').inputValue(),'vk','Blogger publication selection not persisted');
  await page.locator('#goal').selectOption('adsell');
  await selectCard(page,0,'tg');
  const paid=page.locator('#steps button[data-pick="1"][data-id="a-direct"]');
  assert(await paid.evaluate(el=>el.closest('.opt')?.classList.contains('y')),'Telegram adsell route remains misleadingly green');
  await paid.click();
  await selectCard(page,2,'adcontract');
  assert((await page.locator('#step-4').innerText()).includes('25.03.2026'),'Restricted-source warning omitted from adsell result');
  await page.locator('#goal').selectOption('book');
  assert.equal(await page.locator('#product option[value="site_access"]').count(),1,'Approved site-access model lost');
  await page.locator('#goal').selectOption('presale');
  assert.equal(await page.locator('#steps [data-pick="0"]').count()>0,true,'Approved presale goal lost');
}

async function checkV75(page){
  const cases=await page.evaluate(()=>window.PracticalV75.extra);
  assert.equal(cases.length,9);
  for(const [goal,platform,method,destination,caseId] of cases){
    await page.evaluate(()=>localStorage.clear());
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#goal').selectOption(goal);
    await selectCard(page,0,platform);
    await selectCard(page,1,method);
    const pub=page.locator('#actual-blog-publisher');
    if(await pub.count())await pub.selectOption('vk');
    await selectCard(page,2,destination);
    const expected=caseId==='P11'?'Результат: запрос уведомления':caseId==='P12'?'Регистрация и сервисное уведомление':'Условный переход — проверить до использования';
    const result=page.locator('#step-4');
    assert((await result.textContent()).includes(expected),caseId+' missing result');
    await page.locator('#steps [data-open-result]').first().click();
    const dialog=page.locator('dialog[open]');
    assert((await dialog.textContent()).includes(expected),caseId+' missing visible result');
    await page.evaluate(()=>{window.print=()=>{};});
    await dialog.locator('[data-save="print"]').click();
    assert((await page.locator('#print').textContent()).includes(expected),caseId+' missing export block');
    await dialog.locator('.x').click();
    await page.reload({waitUntil:'domcontentloaded'});
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')).path),[platform,method,destination],caseId+' missing persisted path');
  }
  console.log('PASS v75.1: all nine added transitions, visible result, print and reload.');
}
async function checkV752(page){
 const entries=await page.evaluate(()=>window.SharedV75.entries);
 assert.equal(entries.length,14);
 let checked=0;
 for(const e of entries){
  for(const d of e.dest){
   await page.evaluate(()=>localStorage.clear());
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#goal').selectOption(e.goal);
   await selectCard(page,0,e.platform);
   await selectCard(page,1,e.id);
   await selectCard(page,2,d);
   const expected='Условия исходного материала';
   assert((await page.locator('#step-4').textContent()).includes(expected),e.id+' result missing');
   await page.locator('#steps [data-open-result]').first().click();
   const dialog=page.locator('dialog[open]');
   assert((await dialog.textContent()).includes(expected),e.id+' dialog missing');
   await page.evaluate(()=>{window.print=()=>{};});
   await dialog.locator('[data-save="print"]').click();
   assert((await page.locator('#print').textContent()).includes(expected),e.id+' print missing');
   await dialog.locator('.x').click();
   await page.reload({waitUntil:'domcontentloaded'});
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')).path),[e.platform,e.id,d]);
   checked++;
  }
 }
 assert.equal(checked,21);
 console.log('PASS v75.2: all 21 shared routes, visible result, print and reload.');
}
async function checkV753(page){
 async function reset(goal,scope){
  await page.evaluate(()=>localStorage.clear());await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#goal').selectOption(goal);
  await page.locator('#scope').selectOption(scope);
 }
 async function set(k,v){await page.locator('#v75-context-'+k).selectOption(v);}
 async function printHas(str,scope){
  if(scope==='promotion')await page.locator('#steps [data-open-result]').first().click();
  const panel=scope==='promotion'?page.locator('dialog[open]'):page.locator('#step-3');
  assert((await panel.textContent()).includes(str),'context missing '+str);
  await page.evaluate(()=>{window.print=()=>{};});
  await panel.locator('[data-save="print"]').click();
  assert((await page.locator('#print').textContent()).includes(str),'export missing '+str);
  if(scope==='promotion')await panel.locator('.x').click();
 }
 await reset('presale','promotion');
 await selectCard(page,0,'direct');await selectCard(page,1,'presale-dir-search');await selectCard(page,2,'prepay');
 await set('actualOffer','gc');
 await printHas('Фактическое место предложения: GetCourse.','promotion');
 await page.locator('#scope').selectOption('sale');
 await selectCard(page,0,'prepay');await set('actualOffer','site');await selectCard(page,1,'info');
 await printHas('Фактическое место предложения: Свой сайт.','sale');
 await page.locator('#scope').selectOption('promotion');
 assert.equal(await page.locator('#v75-context-actualOffer').inputValue(),'gc');
 await page.reload({waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('#v75-context-actualOffer').inputValue(),'gc');
 await reset('consult','promotion');
 await selectCard(page,0,'direct');await selectCard(page,1,'k-dir-search');await selectCard(page,2,'conscall');
 await set('consultKind','med');await set('consultPlace','site');
 await printHas('Медицинская консультация — обязательная отдельная проверка','promotion');
 await reset('consult','sale');await selectCard(page,0,'conscall');await set('consultKind','lay');await set('consultPlace','chat');await selectCard(page,1,'info');
 await printHas('Вид услуги: Немедицинская консультация.','sale');
 await reset('partner','promotion');await selectCard(page,0,'pbloggers');await selectCard(page,1,'pt-link');
 const pub=page.locator('#actual-blog-publisher');if(await pub.count())await pub.selectOption('vk');
 await selectCard(page,2,'pcontract');await set('partnerRole','receive');
 await printHas('Моя роль: Продвигаю чужой продукт, получаю вознаграждение.','promotion');
 await reset('partner','sale');await selectCard(page,0,'gcpartner');await set('partnerRole','invite');await selectCard(page,1,'info');
 await printHas('Моя роль: Приглашаю партнёра к сотрудничеству.','sale');
 for(const [p,m] of [['tg','cl-tg-bot'],['base','cl-base-auto']]){
  await reset('club','promotion');await selectCard(page,0,p);
  const ref=page.locator('#step-2 [data-v75-references]');
  assert.equal(await ref.count(),1);
  assert.equal(await page.locator('#step-2 > .board-choices [data-id="'+m+'"]').count(),0);
  await ref.locator('summary').click();await selectCard(page,1,m);
  await page.locator('[data-open-terminal]').click();
  const dialog=page.locator('dialog[open]');assert((await dialog.textContent()).includes('Смежная справка — вне продвижения'));
  await dialog.locator('.x').click();await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#step-2 [data-v75-references]').getAttribute('open'),'');
 }
 console.log('PASS v75.3: independent context choices, reports, export, persistence, two reference warnings.');
}
async function checkV77Usability(page){
  await page.evaluate(()=>localStorage.clear());
  await page.goto(new URL('index.html',page.url()).href);
  await page.locator('#goal').selectOption('book');
  await selectCard(page,0,'site');await selectCard(page,1,'book-site-page');await selectCard(page,2,'site');
  await selectCard(page,0,'site');await selectCard(page,1,'book-site-page');
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')));
  assert.deepEqual((await state()).path,['site','book-site-page','site'],'Repeated selection lost route');
  await page.locator('[data-open-result]').click();
  const dialog=page.locator('dialog[open]');
  const [download]=await Promise.all([page.waitForEvent('download'),dialog.locator('[data-save="file"]').click()]);
  assert(await download.path(),'Promotion download missing');
  assert((await dialog.locator('.savemsg').textContent()).includes('Запрос на скачивание'),'Notice must be visible in the dialog');
  await dialog.locator('.x').click();
  const form=await page.locator('#form option').first().getAttribute('value');
  await page.locator('#form').selectOption(form);
  await Promise.all([page.waitForURL(/markirovka\.html\?/, {waitUntil:'domcontentloaded'}),page.locator('#marking-link').click()]);
  await page.locator('#form option').first().waitFor({state:'attached'});
  assert.equal(await page.locator('#form').inputValue(),form);
  assert.equal(await page.locator('#pl').inputValue(),'site');
  assert.equal(await page.locator('#mt').inputValue(),'');
  assert.equal(await page.locator('#classification').inputValue(),'unknown');
  assert(await page.locator('#route-prefill').isVisible());
  await Promise.all([page.waitForURL(/index\.html$/, {waitUntil:'domcontentloaded'}),page.locator('a[href="index.html"]').click()]);
  await page.locator('#steps [data-pick="0"]').first().waitFor({state:'attached'});
  assert.deepEqual((await state()).path,['site','book-site-page','site'],'Returning from marking lost route');
  assert.equal(await page.locator('#form').inputValue(),form);
  console.log('PASS v77: repeated selection, dialog download notice, marking context and route return.');
}
async function main(){
  const server=serverForSite();
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  const url='http://127.0.0.1:'+server.address().port+'/index.html';
  let browser,page;
  const errors=[];
  try{
    browser=await chromium.launch({headless:true});
    page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#steps button[data-pick="0"]').first().waitFor();
    await checkMainRoute(page);
    await checkBackAndPersistence(page);
    await checkTwoModeUI(page);
    await checkInfluencerPlatforms(page);
    await checkCriticalTerminals(page);
    await checkPresaleDraft(page);
    await checkPromotionAudit(page);
    await checkV75(page);
    await checkV752(page);
    await checkV753(page);
    await checkV77Usability(page);
    await page.evaluate(()=>localStorage.clear());
    for (const width of [320,390,430]) {
      await page.setViewportSize({width,height:844});
      await page.reload({waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('#steps button[data-pick="0"]').count()>0,true,'Mobile route selection missing');
      const navigation = await page.evaluate(()=>{
        const box = document.querySelector('.winbtns');
        const outer = box.getBoundingClientRect();
        return {
          overflow:box.scrollWidth>box.clientWidth,
          visible:[...box.children].every(el=>{
            const r=el.getBoundingClientRect();
            return r.left>=outer.left-1 && r.right<=outer.right+1 &&
                   r.right<=innerWidth+1 && el.scrollWidth<=el.clientWidth+1;
          })
        };
      });
      assert(!navigation.overflow && navigation.visible,'Mobile header controls clipped at '+width+'px');
      if(width===390) {
        await page.setViewportSize({width,height:620});
        await assertPageScrollsOverCard(page,'Mobile');
        await page.setViewportSize({width,height:844});
        await page.screenshot({path:path.join(output,'mobile-home.png'),fullPage:false});
      }
    }
    await page.setViewportSize({width:1440,height:900});
    assert.deepEqual(errors,[],'Uncaught browser JavaScript errors');
    console.log(JSON.stringify({status:'PASS',browser:'Chromium',checked:'desktop/main route/back without autoscroll/persistence/single advertising workflow/landing checks/mismatched product/influencer platform/8 P0/presale port/access/mobile',screenshots:4}));
  } catch(e){
    if(page){try{await page.screenshot({path:path.join(output,'failure.png'),fullPage:true});}catch(_e){}}
    console.error('Browser smoke FAILED:',e.stack||e);process.exitCode=1;
  } finally {
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(err=>{console.error(err.stack||err);process.exitCode=1;});
