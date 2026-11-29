/* Ported to approved v20.7: hosted website-content access remains separate from file/print.
 * This checks the advertising/offer model, NOT access authorization or a payment backend. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',page=fs.readFileSync(root+'index.html','utf8');
const ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA;
assert(page.includes('id="product"')&&page.includes('value="site_access"'),
 'No separate selection for hosted website content');
assert(page.includes('id="format"')&&page.includes('value="file"')&&page.includes('value="print"'),
 'Approved file/print choices must remain');
assert(page.includes("S.materialFormat = S.format")&&page.includes("S.format = 'file';"),
 'Switching to hosted access must preserve the former material format');
assert(page.includes("$('#product').value = S.product")&&page.includes("$('#format-setting').hidden"),
 'Product state must restore and hide irrelevant file/print control');
const site=D.start.book.find(x=>x.id==='site');
assert(site,'The own-site platform must remain in v20.7');
const method=site.children.find(x=>x.id==='book-site-page');
assert(method&&method.dest.includes('site'),'The own-site offer scenario is missing');
const S={goal:'book',scope:'promotion',form:D.forms[0].id,format:'file',
 product:'site_access',sample:true,salePlace:'site',saleChosen:true,publisher:'',
 path:['site',method.id,'site']};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(x=>x.id===S.form);
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar:()=>''});
const p={...D.bookPlaces.site,id:'site'};
const blocks=bookUI.summaryBlocks(method,p,site),text=JSON.stringify(blocks);
assert(blocks.some(x=>x[0]==='Модель продукта'),'The hosted-access model is not explained');
assert(blocks.some(x=>x[0]==='Путь до оформления заказа'),'Own-site access ordering path is missing');
assert(blocks.some(x=>x[0]==='Бесплатный фрагмент'),'Optional public HTML sample is missing');
assert(text.includes('HTML-страницы'),'Free sample must be a website segment');
assert(text.includes('содержимому сайта')&&text.includes('Гигиена беременности'),
 'The actual product must be named');
assert(!/Памятка PDF|цифровой файл в боте|комплект печатных памяток|Путь подписчика/.test(text),
 'Hosted website-access offer has turned into another product');
assert(!text.includes('доступ предоставлен автоматически'),'Never claim access provision without backend');
assert(bookUI.renderStage().includes('Гигиена беременности'),
 'The sale model must be visible in the working interface');
S.scope='sale';S.salePlace='site';S.saleChosen=true;
const sale=bookUI.summary();
assert(sale.blocks.some(x=>x[0]==='Модель продукта'),'Product lost in sale report');
assert(sale.blocks.some(x=>x[0]==='Путь до оформления заказа'),'Site access cannot be ordered');
for(const place of ['market','vkshop','donut','tgbot']){
 S.salePlace=place;
 const out=bookUI.summary();
 assert(out.blocks.some(x=>x[0]==='Продажа доступа к содержимому сайта: площадка не подтверждена'),
  'External service '+place+' incorrectly allows direct access sale');
 assert(!out.blocks.some(x=>x[0]==='Путь до оформления заказа'),
  'External service '+place+' promises an unverified purchase path');
 assert(!bookUI.renderStage().includes('Если вы продаёте файл внутри Telegram-бота'),
  'File-only bot payment guidance leaked into the hosted-access model');
}
S.salePlace='site';S.scope='promotion';
const st=page.indexOf('const place ='),en=page.indexOf('\nfunction card(',st);
const sm=page.indexOf('function summaryParts()'),se=page.indexOf('/* Скачивание файла:',sm);
assert(st>=0&&en>st&&sm>=0&&se>sm,'Cannot locate the existing route/summary code');
Object.assign(ctx,{D,S,esc,curForm,bookUI,routeMode:'all',saveBar:()=>'',fv:x=>x.ip||x.self||''});
vm.runInNewContext(page.slice(st,en)+'\n'+page.slice(sm,se)+
 '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
assert.equal(ctx.actualChain().length,3,'An own-site route must have three selections');
assert(ctx.actualSummary().blocks.some(x=>x[0]==='Модель продукта'),
 'The final route report does not include the website access model');
// Verify report generation, without claiming the user has acquired any paid access.
const exp=page.indexOf('/* Скачивание файла:',se);
const expEnd=page.indexOf('/* Календарь обязанностей',exp);
assert(exp>=0&&expEnd>exp,'Cannot locate HTML/print export');
const saved=[],printed=[],print={innerHTML:''},msg={textContent:''};
ctx.window.claude={use:async()=>({save:async x=>saved.push(x)})};
ctx.window.print=()=>printed.push(print.innerHTML);
ctx.document={querySelector:()=>msg};
ctx.$=()=>print;
vm.runInNewContext(page.slice(exp,expEnd),ctx);
async function testExport(){
 await ctx.saveResult('file');
 ctx.saveResult('print');
 assert.equal(saved.at(-1).filename,'itog-skhemy.html');
 for(const exported of [saved.at(-1).data,printed.at(-1)]){
  assert(exported.includes('Гигиена беременности')&&exported.includes('Модель продукта'),
   'The report does not describe hosted website access');
  assert(!exported.includes('Памятка PDF, 12 страниц'),
   'The report incorrectly displays a downloadable product');
 }
 console.log(JSON.stringify({model:'site_access',base:'v20.7',ownSite:true,
  externalSales:'unconfirmed',optionalSample:'HTML',fileAndPrintPreserved:true,exports:2}));
}
testExport().catch(err=>{console.error(err);process.exitCode=1;});