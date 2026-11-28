/* 2.1.4. Первая цель: 7020 фактических итогов, бесплатный фрагмент
 * даже без покупки, проверки внешних сервисов и 14 экспортов отчёта.
 * Это программная регрессия, не успешный браузерный/юридический аудит. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js',
  'desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,page=fs.readFileSync(root+'index.html','utf8');
const S={goal:'book',scope:'promotion',form:'ip',format:'file',
 sample:false,publisher:'vk',salePlace:'site',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form),saveBar=()=>'';
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar});
Object.assign(ctx,{D,S,esc,curForm,bookUI,saveBar,routeMode:'all',fv:f=>f.ip||f.self||''});
const routeBegin=page.indexOf('const place ='),routeEnd=page.indexOf('\nfunction card(',routeBegin);
const summaryBegin=page.indexOf('function summaryParts()'),
  summaryEnd=page.indexOf('/* Скачивание файла:',summaryBegin);
const exportEnd=page.indexOf('/* Календарь обязанностей',summaryEnd);
assert(routeBegin>=0&&routeEnd>routeBegin&&summaryBegin>=0&&
 summaryEnd>summaryBegin&&exportEnd>summaryEnd,'Найдены не все функции');
vm.runInNewContext(page.slice(routeBegin,routeEnd)+'\n'+page.slice(summaryBegin,summaryEnd)+
 '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
let cases=0,thirdSteps=0,nonPurchase=0,verification=0,
 subscriber=0,freeSampleOnInformation=0,freeSampleOnOffer=0,earlyEnds=0;
for(const a of D.start.book)for(const b of a.children)
for(const target of D.routeMatrix.targets)for(const form of D.forms)
for(const sample of [false,true]){
 Object.assign(S,{form:form.id,sample,format:'file',path:[a.id,b.id,target]});
 const key=[a.id,b.id,target,form.id,sample].join('/');
 const chain=ctx.actualChain(),out=ctx.actualSummary(),titles=out.blocks.map(x=>x[0]);
 assert(out.title&&out.path.includes(b.name),key+' — неполный итог');
 assert(!/undefined|NaN/.test(JSON.stringify(out)),key+' — повреждены данные');
 const issue=bookUI.publicationIssue(a,b);
 const expected=(b.why||b.uncommitted||issue)?2:b.dest.includes(target)?3:2;
 assert.equal(chain.length,expected,key+' — неверное число шагов');
 const hasOrder=titles.includes('Путь до оформления заказа'),
  hasSubscription=titles.includes('Путь подписчика'),
  hasFragment=titles.includes('Бесплатный фрагмент');
 if(chain.length<3){
   earlyEnds++;
   assert(!hasOrder&&!hasSubscription,key+' — остановленный путь представлен покупкой');
   if(b.why){
     if(ctx.window.InstagramCodewordFlow.active(S,'all'))
       assert(titles.includes('Правовой итог')&&JSON.stringify(out).includes('запрещён'),
         key+' — в особой цепочке Instagram потерян правовой итог');
     else assert(titles.includes(b.review?'Что нужно проверить':'Почему нельзя'),
       key+' — отсутствует основание предупреждения');
   }
   if(b.uncommitted)assert(JSON.stringify(out).includes('не гарантированы'),
     key+' — подарок даёт ложную гарантию');
   if(issue)assert(titles.includes('Статус маршрута'),
     key+' — нет проверки площадки размещения');
 }else{
   thirdSteps++;
   const dest=chain[2],nonSale=bookUI.nonPurchase(b,dest),
     check=bookUI.verification(dest,b);
   if(b.republish||b.transfer||nonSale){
     nonPurchase++;
     assert(!hasOrder&&!hasSubscription,key+' — информационный переход выглядит покупкой');
     if(nonSale){
       assert(titles.includes('Результат'),key+' — информационный итог отсутствует');
       if(sample||b.sample){
         assert(hasFragment,key+' — бесплатный фрагмент пропал из итога без покупки');
         freeSampleOnInformation++;
       }
     }
   }else if(check){
     verification++;
     assert(titles.includes(check.title)&&!hasOrder&&!hasSubscription,
       key+' — неподтверждённый сервис показан готовой продажей');
   }else if(target==='donut'){
     subscriber++;
     assert(hasSubscription&&!hasOrder,key+' — подписка перепутана с разовой покупкой');
   }else{
     assert(hasOrder&&!hasSubscription,key+' — путь к оформлению отсутствует');
     assert(out.blocks.some(x=>x[0]==='Путь до оформления заказа' &&
       x[1].some(z=>/Решает|Переход к оформлению/.test(z))),
       key+' — нет разъяснения, что покупатель ещё должен принять решение');
   }
   if((sample||b.sample)&&!nonSale&&!b.republish&&!b.transfer){
     assert(hasFragment,key+' — не показан запланированный бесплатный образец');
     freeSampleOnOffer++;
   }
 }
 cases++;
}
assert.equal(cases,7020);
assert.equal(thirdSteps,3684);
assert.equal(earlyEnds,3336);
assert.equal(nonPurchase,1104);
assert.equal(verification,1332);
assert.equal(subscriber,372);
assert.equal(freeSampleOnInformation,546);
assert.equal(freeSampleOnOffer,1320);
// Проверяем актуальную HTML-подсказку, а не только итоговый объект.
Object.assign(S,{form:'ip',sample:false,path:['site','book-site-sample','none']});
const node=ctx.actualChain();
const outcome=bookUI.outcome(node[1],node[2]);
assert(outcome.includes('Бесплатный фрагмент'),
 'Карточка окончания без покупки не показывает бесплатное ознакомление');
assert(!outcome.includes('Путь до оформления заказа'),
 'Бесплатный фрагмент без покупки не должен содержать оформления');
// Исполнение фактических saveResult(file) и saveResult(print) в изолированной среде.
// "print" здесь означает ПЕЧАТЬ РЕЗУЛЬТАТА АУДИТА, не продажу бумажной книги.
const sent=[],prints=[],printNode={innerHTML:''},msg={textContent:''};
ctx.window.claude={use:async()=>({save:async item=>sent.push(item)})};
ctx.window.print=()=>prints.push(printNode.innerHTML);
ctx.document={querySelector:()=>msg};ctx.$=()=>printNode;
vm.runInNewContext(page.slice(summaryEnd,exportEnd),ctx);
async function runExports(){
 const scenarios=[
  {path:['site','book-site-sample','none'],sample:false,expected:'Бесплатный фрагмент',noSale:true},
  {path:['site','book-site-sample','site'],sample:false,expected:'Бесплатный фрагмент',noSale:false},
  {path:['book-market','book-market-card','market'],sample:false,expected:'Цифровой материал: уточните сервис',noSale:true},
  {path:['instagram','target','site'],sample:false,expected:'Почему нельзя',noSale:true},
  {path:['tiktok','tt-blogger','site'],sample:false,expected:'Статус маршрута',noSale:true},
  {path:['bloggers','bl-gift','site'],sample:false,expected:'не гарантированы',noSale:true},
  {path:['vk','vk-donut','donut'],sample:false,expected:'Путь подписчика',noSale:true}
 ];
 for(const sc of scenarios){
   Object.assign(S,{format:'file',form:'ip',sample:sc.sample,
     publisher:'vk',path:sc.path});
   await ctx.saveResult('file');
   ctx.saveResult('print');
   assert.equal(sent.at(-1)?.filename,'itog-skhemy.html');
   for(const body of [sent.at(-1)?.data,prints.at(-1)]){
     assert(body?.includes(sc.expected),sc.path.join('/')+' — потеряно содержание экспорта');
     assert(body.includes('не юридическое заключение'),
       sc.path.join('/')+' — пропало предупреждение об ограничениях разбора');
     if(sc.noSale)assert(!body.includes('Путь до оформления заказа'),
       sc.path.join('/')+' — экспорт показывает неподтверждённую продажу');
   }
 }
 assert.equal(sent.length,7);
 assert.equal(prints.length,7);
 assert.equal(msg.textContent,'Файл сохранён.');
 console.log(JSON.stringify({step:'2.1.4',resultCases:cases,thirdSteps,earlyEnds,
   nonPurchase,verification,subscriber,
   freeSampleOnInformation,freeSampleOnOffer,
   htmlExports:sent.length,printReportExports:prints.length}));
}
runExports().catch(e=>{console.error(e);process.exitCode=1;});
