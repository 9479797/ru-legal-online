/* Свой сайт: 4 способа, 36 состояний, 864 комбинации продвижения,
 * 120 вариантов продажи и 8 проверок файлового/печатного экспорта.
 * Только программный контроль, без юридического разрешения размещений. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js',
  'book-ui.js','instagram-codeword-flow.js','card-help.js','goal1-copy.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,p=D.start.book.find(x=>x.id==='site');
assert(p,'Собственный сайт отсутствует в цели book');
const expected=['book-site-page','book-site-article','book-site-email','book-site-sample'];
assert.deepEqual(Array.from(p.children,b=>b.id),expected,'Изменился состав способов своего сайта');
assert.equal(D.routeMatrix.targets.length,9);
const saved=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'))
  .rows.filter(r=>r.platform==='site');
assert.equal(saved.length,4,'Сохранённый реестр сайта неполон');
const tally={conditional:0,'not-applicable':0,terminal:0};
for(const b of p.children){
 const row=D.routeMatrix.rows.find(r=>r.platform==='site'&&r.method===b.id),
   old=saved.find(r=>r.method===b.id);
 assert(row&&old,b.id+' — способ отсутствует в матрице/реестре');
 assert.equal(row.destinations.length,9,b.id+' — неверное число назначений');
 assert.equal(new Set(row.destinations.map(c=>c.id)).size,9,b.id+' — дубликаты назначений');
 assert(b.name&&b.short&&['g','y','r'].includes(b.risk),b.id+' — неполная карточка');
 assert(!b.why&&!b.uncommitted&&b.dest?.length,b.id+' — потеряно продолжение');
 for(const cell of row.destinations){
   const state=b.dest.includes(cell.id)?'conditional':'not-applicable';
   assert.equal(cell.state,state,b.id+'/'+cell.id+' — неверная классификация перехода');
   assert.equal(old.targets[cell.id],state,b.id+'/'+cell.id+' — сохранённый реестр устарел');
   assert(cell.reason?.trim(),b.id+'/'+cell.id+' — нет объяснения');
   if(state==='conditional'){
     assert(D.bookPlaces[cell.id],b.id+'/'+cell.id+' — нет конечного узла');
     assert(b.routeConditions[cell.id]?.trim(),b.id+'/'+cell.id+' — нет условий');
   }
   tally[state]++;
 }
}
assert.deepEqual(tally,{conditional:31,'not-applicable':5,terminal:0},
  'Изменилось распределение 36 состояний сайта');
const find=id=>p.children.find(b=>b.id===id);
assert(find('book-site-sample').sample===true,'Бесплатный фрагмент не устанавливает флаг');
assert(find('book-site-sample').short.includes('полной версии материала'),
  'Текст карточки бесплатного фрагмента грамматически повреждён');
assert(find('book-site-page').details.includes('не дают универсального ответа'),
  'Карточка страницы автоматически классифицирует собственную информацию');
assert(find('book-site-article').details.includes('одна ссылка не превращает'),
  'Карточка статьи ошибочно превращает ссылку в рекламу автоматически');
const mail=find('book-site-email');
assert(mail.details.includes('предварительное согласие')&&
       mail.details.includes('прекращают немедленно')&&
       mail.details.includes('Исключение учёта не означает'),
  'Email: пропущены ключевые условия и различие учёта и остальных обязанностей');
assert(mail.here.cannot.some(x=>x.includes('автоматическим согласием')),
  'Email: просьба о бесплатном фрагменте не должна равняться согласию на рекламу');
assert(find('book-site-sample').here.cannot.some(x=>x.includes('Автоматически подписывать')),
  'Фрагмент не должен автоматически подписывать на рекламу');
assert(!mail.dest.includes('none')&&find('book-site-page').dest.includes('none')&&
       find('book-site-article').dest.includes('none')&&find('book-site-sample').dest.includes('none'),
  'Перепутаны информационные маршруты и рекламная рассылка');
const page=fs.readFileSync(root+'index.html','utf8');
const from=page.indexOf('const place ='),to=page.indexOf('\nfunction card(',from),
  sFrom=page.indexOf('function summaryParts()'),
  sTo=page.indexOf('/* Скачивание файла:',sFrom),
  dlTo=page.indexOf('/* Календарь обязанностей',sTo);
assert(from>=0&&to>from&&sFrom>=0&&sTo>sFrom&&dlTo>sTo,
  'Не найдены реальный маршрутизатор, экспорт или функция сохранения');
const S={goal:'book',format:'file',scope:'promotion',salePlace:'site',saleChosen:true,
  form:D.forms[0].id,sample:false,publisher:'',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(x=>x.id===S.form),saveBar=()=>'';
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar});
Object.assign(ctx,{D,S,esc,curForm,bookUI,saveBar,routeMode:'all',fv:f=>f.ip||f.self||''});
vm.runInNewContext(page.slice(from,to)+'\n'+page.slice(sFrom,sTo)+
  '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
let checked=0,complete=0,incomplete=0,nonPurchase=0,incompatible=0,verification=0,
  fragmentsExpected=0,fragmentsShown=0;
for(const b of p.children)for(const target of D.routeMatrix.targets)
for(const format of ['file','print'])for(const sample of [false,true])for(const form of D.forms){
 Object.assign(S,{format,sample,form:form.id,path:['site',b.id,target]});
 const chain=ctx.actualChain(),r=ctx.actualSummary(),blocks=r.blocks.map(x=>x[0]);
 const key=b.id+'/'+target+'/'+format+'/'+sample+'/'+form.id;
 const expectedLength=b.dest.includes(target)?3:2;
 assert.equal(chain.length,expectedLength,key+' — неверное число шагов');
 assert(r.path.includes(b.name),key+' — нет способа в пути');
 assert(!/undefined|NaN/.test(JSON.stringify(r)),key+' — повреждённая сводка');
 if(chain.length===3){
   complete++;
   const destination=chain[2],notSale=bookUI.nonPurchase(b,destination),
     incompatiblePlace=bookUI.incompatible(destination),
     q=bookUI.verification(destination,b);
   if(notSale)nonPurchase++;
   else if(incompatiblePlace)incompatible++;
   else if(q)verification++;
   const ordered=blocks.includes('Путь до оформления заказа'),
     subscribed=blocks.includes('Путь подписчика');
   if(notSale){
     assert(blocks.includes('Результат')&&!ordered,key+' — информационный переход стал продажей');
   }else if(incompatiblePlace){
     assert(blocks.includes('Несовместимая модель')&&!ordered,
       key+' — печатная книга ошибочно продаётся через подписку');
   }else if(q){
     assert(blocks.includes(q.title)&&!ordered,key+' — проигнорирована проверка формата');
   }else{
     assert(ordered||subscribed,key+' — отсутствует путь к заказу или подписке');
   }
   if((sample||b.sample)&&!notSale&&!incompatiblePlace){
     fragmentsExpected++;
     if(blocks.includes('Бесплатный фрагмент'))fragmentsShown++;
     assert(blocks.includes('Бесплатный фрагмент'),key+' — фрагмент пропал из результата');
   }
   if(b.id==='book-site-email'){
     assert(JSON.stringify(r).includes('немедленно'),key+' — потеряно право отказа от рассылки');
     assert(JSON.stringify(r).includes('согласия'),key+' — потеряно требование согласия');
   }
 }else{
   incomplete++;
   assert(!blocks.includes('Путь до оформления заказа'),key+' — неприменимое назначение стало продажей');
 }
 checked++;
}
assert.equal(checked,864);
assert.equal(complete,744);
assert.equal(incomplete,120);
assert.equal(nonPurchase,264);
assert.equal(incompatible,48);
assert.equal(verification,96);
assert.equal(fragmentsExpected,270);
assert.equal(fragmentsShown,270);
// Независимо проверяем раздел «Продажа» первой цели:
let saleCases=0;
S.scope='sale';S.saleChosen=true;S.path=[];
for(const salePlace of ['site','vkshop','market','donut','tgbot'])
for(const format of ['file','print'])for(const sample of [false,true])for(const form of D.forms){
 Object.assign(S,{salePlace,format,sample,form:form.id});
 const r=ctx.actualSummary(),blocks=r.blocks.map(x=>x[0]);
 assert(!/undefined|NaN/.test(JSON.stringify(r)),salePlace+'/'+format+' — повреждённая продажа');
 if(salePlace==='donut'&&format==='print')
   assert(blocks.includes('Несовместимая модель')&&
     !blocks.includes('Путь до оформления заказа'),'Печатные материалы через Донат');
 if(salePlace==='market'&&format==='file')
   assert(!blocks.includes('Путь до оформления заказа'),'Непроверенный цифровой маркетплейс');
 if(salePlace==='site'&&sample)assert(blocks.includes('Бесплатный фрагмент'),
   'На своём сайте пропал бесплатный фрагмент');
 saleCases++;
}
assert.equal(saleCases,120);
S.saleChosen=false;
assert(ctx.actualSummary().blocks.some(x=>x[0]==='Следующий шаг'),
  'Без места продажи нельзя показывать оформленный заказ');
S.scope='promotion';S.saleChosen=true;
// Проверяем сам экспорт HTML-файла и версию для печати, а не только summaryParts().
const sent=[],printed=[];
const printNode={innerHTML:''},message={textContent:''};
ctx.window.claude={use:async () => ({save:async item=>{sent.push(item);}})};
ctx.window.print=()=>printed.push(printNode.innerHTML);
ctx.document={querySelector:()=>message};
ctx.$=()=>printNode;
vm.runInNewContext(page.slice(sTo,dlTo),ctx);
async function checkExports(){
 const examples=[
  {method:'book-site-email',target:'site',expect:'немедленно',noOrder:false},
  {method:'book-site-sample',target:'site',expect:'Бесплатный фрагмент',noOrder:false},
  {method:'book-site-article',target:'none',expect:'Результат',noOrder:true},
  {method:'book-site-page',target:'market',expect:'Цифровой материал: уточните сервис',noOrder:true}
 ];
 for(const e of examples){
   Object.assign(S,{format:'file',sample:false,form:'ip',path:['site',e.method,e.target]});
   await ctx.saveResult('file');
   ctx.saveResult('print');
   const html=sent.at(-1)?.data,print=printed.at(-1);
   assert.equal(sent.at(-1)?.filename,'itog-skhemy.html');
   for(const output of [html,print]){
     assert(output&&output.includes(e.expect),e.method+' — потеряны данные в экспорте');
     if(e.noOrder)assert(!output.includes('Путь до оформления заказа'),
       e.method+' — экспорт показывает неподтверждённый заказ');
   }
 }
 assert.equal(sent.length,4);
 assert.equal(printed.length,4);
 assert.equal(message.textContent,'Файл сохранён.');
 console.log(JSON.stringify({platform:'site',methods:4,cells:36,...tally,
   promotionCases:checked,saleCases,htmlAndPrintExports:8,
   complete,incomplete,nonPurchase,incompatible,verification,
   fragmentsExpected,fragmentsShown}));
}
checkExports().catch(e=>{console.error(e);process.exitCode=1;});
