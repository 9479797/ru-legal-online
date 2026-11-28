/* Маркетплейсы/книжные сервисы: 2 метода, 18 состояний,
 * 432 структурных варианта и 8 проверок экспорта. Это технический контроль,
 * НЕ подтверждение права продавать произвольные PDF на Ozon. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,mp=D.start.book.find(x=>x.id==='book-market');
assert(mp,'Книжный сервис или маркетплейс отсутствует в цели book');
assert.deepEqual(Array.from(mp.children,x=>x.id),['book-market-card','book-market-ads'],
 'Изменился состав способов маркетплейса');
const inventory=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inventory.rows.filter(x=>x.platform==='book-market');
assert.equal(saved.length,2,'Сохранённый реестр маркетплейсов не полон');
const counts={conditional:0,'not-applicable':0,terminal:0};
for(const method of mp.children){
 const row=D.routeMatrix.rows.find(r=>r.platform==='book-market'&&r.method===method.id);
 const old=saved.find(r=>r.method===method.id);
 assert(row&&old,method.id+' отсутствует в матрице/реестре');
 assert.equal(row.destinations.length,9);
 assert.equal(new Set(row.destinations.map(x=>x.id)).size,9);
 assert(method.name&&method.short&&['g','y','r'].includes(method.risk),method.id+' — неверная карточка');
 assert.deepEqual(Array.from(method.dest),['market'],method.id+' должен вести только в каталог');
 for(const cell of row.destinations){
  const state=cell.id==='market'?'conditional':'not-applicable';
  assert.equal(cell.state,state,method.id+'/'+cell.id+' — ошибочный статус');
  assert.equal(old.targets[cell.id],state,method.id+'/'+cell.id+' — реестр устарел');
  assert(cell.reason?.trim(),method.id+'/'+cell.id+' — нет объяснения');
  if(state==='conditional'){
   assert(D.bookPlaces.market,method.id+' — не найдено место');
   assert(method.routeConditions.market?.trim(),method.id+' — нет условий');
  }
  counts[state]++;
 }
}
assert.deepEqual(counts,{conditional:2,'not-applicable':16,terminal:0});
// Разделяем нейтральную товарную карточку и внутреннее продвижение.
const card=mp.children.find(x=>x.id==='book-market-card');
const ads=mp.children.find(x=>x.id==='book-market-ads');
assert(card.details.includes('Обычная карточка каталога')&&
 card.details.includes('оцениваются по содержанию'),
 'Обычная карточка неверно считается рекламой или не-рекламой автоматически');
assert(ads.details.includes('Платность отдельно не устанавливает'),
 'Платное размещение классифицируется как реклама автоматически');
assert(ads.here.can.some(x=>x.includes('erid')),
 'Проверка маркировки рекламы маркетплейса отсутствует');
// Конкретные подтверждённые каналы публикации:
const market=D.bookPlaces.market;
assert(market.details.includes('Ozon')&&market.details.includes('Ridero')&&
 market.details.includes('Литрес'),'Нет подсказки по цифровым книжным сервисам');
assert(!market.details.includes('печатные книги'),'Печатные товары не должны быть предлагаемым путём');
assert(market.details.includes('не подтверждает самостоятельную загрузку любого PDF'),
 'Озон ошибочно подан как универсальный PDF-магазин');
assert(market.check.some(x=>x.text.includes('Электронная книга и отдельный PDF')),
 'Потеряно различие электронной книги и отдельного PDF');
assert(!market.check.some(x=>/печатн|печать по требованию/i.test(x.text)),
 'Активный чек-лист не должен предлагать бумажную продукцию');
assert(card.details.includes('Для отдельного PDF нужно проверить'),
 'Неподтверждённая продажа PDF выглядит безусловно доступной');
const page=fs.readFileSync(root+'index.html','utf8');
const from=page.indexOf('const place ='),to=page.indexOf('\nfunction card(',from);
const sFrom=page.indexOf('function summaryParts()'),sTo=page.indexOf('/* Скачивание файла:',sFrom);
const exportEnd=page.indexOf('/* Календарь обязанностей',sTo);
assert(from>=0&&to>from&&sFrom>=0&&sTo>sFrom&&exportEnd>sTo,
 'Не найдены реальные функции маршрутов, сводки или экспорта');
const S={goal:'book',scope:'promotion',form:D.forms[0].id,format:'file',sample:false,
 salePlace:'site',publisher:'',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(x=>x.id===S.form),saveBar=()=>'';
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar});
Object.assign(ctx,{D,S,esc,curForm,bookUI,saveBar,routeMode:'all',fv:f=>f.ip||f.self||''});
vm.runInNewContext(page.slice(from,to)+'\n'+page.slice(sFrom,sTo)+
 '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
let cases=0,valid=0,unavailable=0,digitalGate=0,printOrder=0;
for(const method of mp.children)for(const target of D.routeMatrix.targets)
for(const format of ['file','print'])for(const sample of [false,true])for(const form of D.forms){
 Object.assign(S,{format,sample,form:form.id,path:['book-market',method.id,target]});
 const chain=ctx.actualChain(),out=ctx.actualSummary(),blocks=out.blocks.map(x=>x[0]);
 const key=method.id+'/'+target+'/'+format+'/'+sample+'/'+form.id;
 assert.equal(chain.length,target==='market'?3:2,key+' — некорректный переход');
 assert(!/undefined|NaN/.test(JSON.stringify(out)),key+' — повреждённый итог');
 assert(out.path.includes(method.name),key+' — не указан выбранный способ');
 if(target==='market'){
  valid++;
  if(format==='file'){
   digitalGate++;
   assert(blocks.includes('Цифровой материал: уточните сервис'),
     key+' — нет предупреждения об электронной книге/PDF');
   assert(!blocks.includes('Путь до оформления заказа'),
     key+' — цифровой товар показан готовой покупкой');
  }else{
   printOrder++;
   assert(blocks.includes('Путь до оформления заказа'),
     key+' — потеряна возможность перехода к карточке печатной продукции');
   assert(out.blocks.find(x=>x[0]==='Путь до оформления заказа')[1].some(x=>x.includes('Решает')),
     key+' — путь должен описывать решение читателя, а не гарантировать покупку');
  }
 }else{
  unavailable++;
  assert(!blocks.includes('Путь до оформления заказа'),key+' — неверное назначение стало продажей');
 }
 cases++;
}
assert.equal(cases,432);
assert.equal(valid,48);
assert.equal(unavailable,384);
assert.equal(digitalGate,24);
assert.equal(printOrder,24);
// Прямая проверка сохранения и печати для всех 4 сочетаний способ/формат.
const sent=[],prints=[],printNode={innerHTML:''},message={textContent:''};
ctx.window.claude={use:async()=>({save:async x=>sent.push(x)})};
ctx.window.print=()=>prints.push(printNode.innerHTML);
ctx.document={querySelector:()=>message};
ctx.$=()=>printNode;
vm.runInNewContext(page.slice(sTo,exportEnd),ctx);
async function exportsTest(){
 for(const method of mp.children)for(const format of ['file','print']){
  Object.assign(S,{format,form:'ip',sample:false,path:['book-market',method.id,'market']});
  await ctx.saveResult('file');
  ctx.saveResult('print');
  assert.equal(sent.at(-1).filename,'itog-skhemy.html');
  for(const x of [sent.at(-1).data,prints.at(-1)]){
   assert(x.includes(method.name),method.id+' — метод пропал при экспорте');
   if(format==='file'){
    assert(x.includes('Цифровой материал: уточните сервис'),
      method.id+' — пропало предупреждение в HTML/печати');
    assert(!x.includes('Путь до оформления заказа'),
      method.id+' — экспорт выдал цифровой файл за готовый заказ');
   }else assert(x.includes('Путь до оформления заказа'),
      method.id+' — печатная карточка потеряна в экспорте');
  }
 }
 assert.equal(sent.length,4);
 assert.equal(prints.length,4);
 assert.equal(message.textContent,'Файл сохранён.');
 console.log(JSON.stringify({platform:'book-market',methods:2,cells:18,...counts,
   routeAndSummaryCases:cases,valid,unavailable,digitalGate,printOrder,exportCases:8}));
}
exportsTest().catch(e=>{console.error(e);process.exitCode=1;});
