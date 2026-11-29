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
async function checkSaleMode(page){
  await page.locator('#scope').selectOption('sale');
  assert.equal(await page.locator('#scope').inputValue(),'sale');
  await page.locator('[data-sale-place="donut"]').first().click();
  const body = await page.locator('#steps').innerText();
  assert(body.includes('Подписка и печатный экземпляр'),'Printing/subscription mismatch was not explained');
  await page.locator('#scope').selectOption('promotion');
  assert.equal(await page.locator('#step-4').count(),1,'Switching back to promotion lost the route');
}
async function checkNewSalesSection(page){
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  const goals=['presale','course','marathon','club','doula','consult','event','adsell','partner'];
  const allGoals=['book',...goals];
  assert.equal(await page.locator('#goal option').count(),10,'All promotion goals should be present');
  assert.equal(await page.locator('#goal-label').innerText(),'Цель');
  for(const goal of goals){
    await page.locator('#goal').selectOption(goal);
    await page.locator('#scope').selectOption('sale');
    assert.equal(await page.locator('#scope').inputValue(),'sale','Sales tab not available for '+goal);
    assert.equal(await page.locator('#goal-label').innerText(),'Что продаём','Sale should show product catalog');
    assert.deepEqual(await page.locator('#goal option').evaluateAll(opts=>opts.map(x=>x.value)),allGoals,'Product list must match promotion goals');
    assert.equal(await page.locator('#book-settings').isVisible(),false,'Book-only details must stay hidden: '+goal);
    assert((await page.locator('[data-other-sale-place]').count())>0,'No sales places for '+goal);
    await page.locator('[data-other-sale-place]').first().click();
    await page.locator('[data-other-sale-mode="info"]').click();
    assert.equal(await page.locator('#step-3').count(),1,'Sales result not shown for '+goal);
    assert((await page.locator('#step-3').innerText()).includes('Граница проверки'),'Scope boundary absent for '+goal);
    const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')));
    assert(state.saleByGoal[goal].place && state.saleByGoal[goal].mode==='info','Sales choice not saved for '+goal);
    await page.locator('#scope').selectOption('promotion');
    assert.equal(await page.locator('#goal-label').innerText(),'Цель','Promotion label not restored');
    assert.equal(await page.locator('#steps button[data-pick="0"]').count()>0,true,'Promotion lost for '+goal);
    await page.locator('#scope').selectOption('sale');
    assert.equal(await page.locator('#step-3').count(),1,'Sales selection lost after switching scope for '+goal);
  }
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#scope').inputValue(),'sale','Sale scope persistence lost');
  assert.equal(await page.locator('#goal').inputValue(),'partner','Sale goal persistence lost');
  assert.equal(await page.locator('#step-3').count(),1,'Sale state not restored on reload');
  await page.locator('#goal').selectOption('book');
  assert.equal(await page.locator('#scope').inputValue(),'sale');
  assert.equal(await page.locator('#goal-label').innerText(),'Что продаём');
  assert.equal(await page.locator('#book-settings').isVisible(),true);
  assert.deepEqual(await page.locator('#product option').evaluateAll(opts=>opts.map(x=>x.value)),['material','site_access']);
  assert((await page.locator('#steps').innerText()).includes('Где покупатель увидит ваше предложение?'),'Approved book sales UI lost');
}

async function checkSaleStructuralAndLegalContext(page){
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  const samples=[
    ['presale','prepay','Этап расчёта'],
    ['consult','conslay','Вид услуги'],
    ['consult','consmed','Вид услуги'],
    ['partner','pcontract','Договорная модель'],
    ['partner','cpanet','Посредническая модель'],
    ['event','evstream','Место и формат предложения']
  ];
  for(const [goal,place,kind]of samples){
    await page.locator('#goal').selectOption(goal);
    await page.locator('#scope').selectOption('sale');
    await page.locator('[data-other-sale-place="'+place+'"]').click();
    assert((await page.locator('#step-2').innerText()).includes(kind),'Wrong sale node type: '+goal+'/'+place);
    await page.locator('[data-other-sale-mode="partner"]').click();
    const text=await page.locator('#step-3').innerText();
    assert(text.includes('Правовая проверка')||text.includes('Проверка выбранной площадки'),'Context review missing: '+goal+'/'+place);
    assert(text.includes('Статья 8 закона № 38-ФЗ'),'Conditional seller disclosure missing: '+goal+'/'+place);
    assert(text.includes('Связь с «Продвижением»'),'Source route boundaries missing: '+goal+'/'+place);
  }
  // A channel transfer is not the final sale location.
  await page.locator('#scope').selectOption('promotion');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('skhema-state-all')));
  assert(saved.saleByGoal.partner.place==='cpanet','Sale selection lost during mode context audit');
}

async function checkInfluencerPlatforms(page){
  await page.evaluate(()=>localStorage.clear());
  await page.reload({waitUntil:'domcontentloaded'});
  await selectCard(page,0,'bloggers');
  await selectCard(page,1,'bl-paid');
  assert.equal(await page.locator('#publisher').count(),1,'Missing actual publisher selector');
  await page.locator('#publisher').selectOption('instagram');
  assert((await page.locator('#steps').innerText()).includes('Рекламное размещение в Instagram запрещено'),'Instagram publisher warning absent');
  assert.equal(await page.locator('#step-4').count(),0,'Prohibited influencer destination should not be completed');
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
  await page.locator('#scope').selectOption('sale');
  assert((await page.locator('#steps').innerText()).includes('Гигиен') && await page.locator('[data-sale-place="site"]').count()>0, 'Approved site access offer lost');
  await page.reload({waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#product').inputValue(),'site_access', 'Approved site-access setting must persist');
  await page.locator('#product').selectOption('material');
  await page.locator('#format').selectOption('print');
  await page.locator('#product').selectOption('site_access');
  await page.locator('#product').selectOption('material');
  assert.equal(await page.locator('#format').inputValue(),'print','Approved material format not preserved');
  await page.locator('#scope').selectOption('promotion');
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
  assert((await page.locator('#step-3').innerText()).includes('Instagram запрещено'),'Instagram restriction absent');
  await page.locator('#actual-blog-publisher').selectOption('youtube');
  await selectCard(page,2,'csite');
  assert((await page.locator('#step-4').innerText()).includes('25.03.2026'),'YouTube warning absent from final outcome');
  assert((await page.locator('#step-4').innerText()).includes('Условные действия — не разрешение на рекламу'),'Restricted YouTube route still presents an unconditional green permission');
  await page.locator('#steps [data-open-result]').first().click();
  assert((await page.locator('dialog[open]').innerText()).includes('Фактическая площадка блогера: YouTube'),'Visible outcome lost source platform');
  await page.evaluate(()=>{window.print=()=>{};});
  await page.locator('dialog[open] [data-save="print"]').click();
  assert((await page.locator('#print').innerText()).includes('Фактическая площадка блогера: YouTube'),'Export lost actual blogger publication platform');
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
    await checkSaleMode(page);
    await checkNewSalesSection(page);
    await checkSaleStructuralAndLegalContext(page);
    await checkInfluencerPlatforms(page);
    await checkCriticalTerminals(page);
    await checkPresaleDraft(page);
    await checkPromotionAudit(page);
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
      if(width===390) await page.screenshot({path:path.join(output,'mobile-home.png'),fullPage:false});
    }
    assert.deepEqual(errors,[],'Uncaught browser JavaScript errors');
    console.log(JSON.stringify({status:'PASS',browser:'Chromium',checked:'desktop/main route/back without autoscroll/persistence/sale/mismatched product/influencer platform/8 P0/presale port/access/mobile',screenshots:4}));
  } catch(e){
    if(page){try{await page.screenshot({path:path.join(output,'failure.png'),fullPage:true});}catch(_e){}}
    console.error('Browser smoke FAILED:',e.stack||e);process.exitCode=1;
  } finally {
    if(browser)await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(err=>{console.error(err.stack||err);process.exitCode=1;});
