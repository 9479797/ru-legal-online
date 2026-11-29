/* v20.7: hosted access is a separate product, file/print remain unchanged.
   Tests the advertising/offer analysis, not payments or real access management. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const root=__dirname+'/../',page=fs.readFileSync(root+'index.html','utf8');
const c={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js'])
 vm.runInNewContext(fs.readFileSync(root+file,'utf8'),c,{filename:file});
const D=c.window.SCHEMA;
assert(/<option value="file">/.test(page),'Original downloadable file option lost');
assert(/<option value="print">/.test(page),'Approved print option lost');
assert(/<option value="site_access">/.test(page),'Hosted-site product option missing');
assert(page.includes("['file','print','site_access'].includes(S.format)"),
 'Stored site_access product does not restore');
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
const S={goal:'book',scope:'promotion',form:D.forms[0].id,format:'site_access',sample:true,
 salePlace:'site',saleChosen:true,path:[],publisher:''};
const curForm=()=>D.forms.find(f=>f.id===S.form);
const ui=c.window.BookUI.create({D,S,esc,curForm,saveBar:()=>''});
const siteNode=D.start.book.find(x=>x.id==='site');
const method=siteNode?.children?.find(x=>x.id==='book-site-page');
assert(siteNode&&method,'Approved site route absent');
const p={...D.bookPlaces.site,id:'site'};
S.path=['site',method.id,'site'];
const formatted=JSON.stringify(ui.summaryBlocks(method,p,siteNode));
assert(formatted.includes('Гигиена беременности')&&formatted.includes('содержимому сайта'),'Site access not described');
assert(formatted.includes('Путь до оформления заказа'),'Site access should permit a conditional purchase path');
assert(formatted.includes('HTML')||formatted.includes('открытые разделы'),'Site access sample is not HTML content');
assert(!/Памятка PDF|оформлена подписка|доставлена книга/i.test(formatted),'Site access substituted with file/print/subscription');
const offer=ui.outcome(method,p);
assert(offer.includes('Гигиена беременности')&&offer.includes('содержимому сайта'),'Offer missing hosted-content steps');
S.scope='sale';S.salePlace='site';
const siteSummary=ui.summary();
assert(siteSummary.blocks.some(x=>x[0]==='Модель продукта'),'Sale summary omits hosted model');
S.salePlace='market';
const external=ui.summary();
assert(external.blocks.some(x=>x[0]==='Доступ к содержимому сайта: внешний сервис не подтверждён'),
 'Market mistakenly confirmed for hosted access');
assert(!external.blocks.some(x=>x[0]==='Путь до оформления заказа'),'Market incorrectly promises access sale');
S.salePlace='tgbot';
assert(ui.renderStage().includes('не подтверждён'),'Bot incorrectly confirmed for hosted access');
assert(!ui.renderStage().includes('вы продаёте файл внутри Telegram-бота'),'Bot displays file-specific payment advice');
for(const format of ['file','print']){
 S.format=format;S.salePlace='site';
 const blocks=JSON.stringify(ui.summaryBlocks(method,p,siteNode));
 assert(!blocks.includes('Модель продукта'),'Existing product incorrectly inherits hosted access guidance');
 assert(!blocks.includes('Гигиена беременности'),'Existing product now advertises hosted content');
}
S.format='site_access';S.salePlace='site';
const routeStart=page.indexOf('const place ='), routeEnd=page.indexOf('\nfunction card(',routeStart);
const summaryStart=page.indexOf('function summaryParts()'),summaryEnd=page.indexOf('/* Скачивание файла:',summaryStart);
assert(routeStart>0&&routeEnd>routeStart&&summaryStart>0&&summaryEnd>summaryStart,'Actual page route/summary functions absent');
Object.assign(c,{D,S,esc,curForm,bookUI:ui,saveBar:()=>'',fv:x=>x.ip||x.self||''});
vm.runInNewContext(page.slice(routeStart,routeEnd)+'\n'+page.slice(summaryStart,summaryEnd)+
 '\nglobalThis.testChain=chain;globalThis.testSummary=summaryParts;',c);
const dest=D.routeMatrix.targets.includes('site')?'site':D.routeMatrix.targets[0];
S.scope='promotion';S.path=['site',method.id,'site'];
const actual=c.testChain();
assert.equal(actual.length,3,'Actual site route did not reach destination');
const sum=c.testSummary();
assert(JSON.stringify(sum.blocks).includes('Гигиена беременности'),'Actual summary drops hosted model');
const exStart=page.indexOf('/* Скачивание файла:',summaryEnd),exEnd=page.indexOf('/* Календарь обязанностей',exStart);
assert(exStart>0&&exEnd>exStart,'Export implementation not found');
const saved=[],printed=[],printNode={innerHTML:''},message={textContent:''};
c.window.claude={use:async()=>({save:async x=>saved.push(x)})};
c.window.print=()=>printed.push(printNode.innerHTML);
c.document={querySelector:()=>message};
c.$=()=>printNode;
vm.runInNewContext(page.slice(exStart,exEnd),c);
async function exportsTest(){
 S.scope='sale';S.salePlace='site';
 await c.saveResult('file');c.saveResult('print');
 assert.equal(saved.length,1);assert.equal(printed.length,1);
 for(const h of [saved[0].data,printed[0]]){
  assert(h.includes('Гигиена беременности')&&h.includes('Модель продукта'),'Export drops hosted offer');
  assert(!h.includes('Памятка PDF'),'Export confuses hosted content with downloadable guide');
 }
 console.log('PASS v20.7: file + print preserved; hosted offer, routing, conditions, HTML/print export verified');
}
exportsTest().catch(e=>{console.error(e);process.exitCode=1});