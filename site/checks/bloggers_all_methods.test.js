/* Цель book / Блогеры: 7 способов, 63 состояния матрицы и 1260
 * сценариев построения маршрута и сводки. Не правовая экспертиза. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,p=D.start.book.find(x=>x.id==='bloggers');
assert(p,'Площадка блогеров отсутствует в цели book');
const methods=['bl-paid','bl-gift','bl-barter','bl-partner','bl-mutual','bl-doctor','bl-banned'];
assert.deepEqual(Array.from(p.children,b=>b.id),methods,'Состав вариантов сотрудничества изменился');
assert.equal(D.routeMatrix.targets.length,9,'Не девять назначений');
const inventory=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inventory.rows.filter(x=>x.platform==='bloggers');
assert.equal(saved.length,7,'Реестр блогеров неполон');
const tally={conditional:0,'not-applicable':0,terminal:0};
for(const method of p.children){
  const row=D.routeMatrix.rows.find(r=>r.platform==='bloggers'&&r.method===method.id);
  const old=saved.find(r=>r.method===method.id);
  assert(row&&old,'Нет способа в матрице или реестре: '+method.id);
  assert.equal(row.destinations.length,9,method.id+' — неправильное число назначений');
  assert.equal(new Set(row.destinations.map(c=>c.id)).size,9,method.id+' — дублируются назначения');
  assert(method.name&&method.short&&['g','y','r'].includes(method.risk),method.id+' — неполная карточка');
  const warning=!!(method.why||method.uncommitted);
  if(warning)assert(!method.dest?.length||method.uncommitted,
    method.id+' — предупреждение не должно вести к подтверждённому заказу');
  else assert(method.dest?.length,method.id+' — необъяснённый тупик');
  for(const cell of row.destinations){
    const state=warning?'terminal':method.dest.includes(cell.id)?'conditional':'not-applicable';
    assert.equal(cell.state,state,method.id+'/'+cell.id+' — ошибка состояния');
    assert.equal(old.targets[cell.id],state,method.id+'/'+cell.id+' — устаревший реестр');
    assert(cell.reason?.trim(),method.id+'/'+cell.id+' — нет пояснения');
    if(state==='conditional'){
      assert(D.bookPlaces[cell.id],method.id+'/'+cell.id+' — отсутствует место назначения');
      assert(method.routeConditions?.[cell.id]?.trim(),method.id+'/'+cell.id+' — нет условия');
    }
    tally[state]++;
  }
}
assert.deepEqual(tally,{conditional:28,'not-applicable':8,terminal:27},'Изменилась матрица 63 состояний');
const S={goal:'book',format:'file',scope:'promotion',salePlace:'site',
  form:D.forms[0].id,sample:false,publisher:'',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form),saveBar=()=>'';
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar});
const page=fs.readFileSync(root+'index.html','utf8');
const from=page.indexOf('const place ='),to=page.indexOf('\nfunction card(',from);
const sFrom=page.indexOf('function summaryParts()'),sTo=page.indexOf('/* Скачивание файла:',sFrom);
assert(from>=0&&to>from&&sFrom>=0&&sTo>sFrom,'Не найдены функции маршрута и экспорта');
Object.assign(ctx,{D,S,esc,curForm,saveBar,bookUI,routeMode:'all',fv:f=>f.ip||f.self||''});
vm.runInNewContext(page.slice(from,to)+'\n'+page.slice(sFrom,sTo)+
  '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
const publishers=['',...D.bookPublishers.map(x=>x.id)];
assert.deepEqual(publishers,['','instagram','telegram','youtube','tiktok','vk','rutube','dzen','site','other'],
  'Состав площадок публикации изменился — требуется повторная проверка');
let cases=0,fullRoutes=0,gates=0,gifts=0,warnings=0,incomplete=0;
for(const method of p.children)for(const publisher of publishers)
for(const destination of D.routeMatrix.targets)for(const format of ['file','print']){
  Object.assign(S,{publisher,format,path:['bloggers',method.id,destination]});
  const issue=bookUI.publicationIssue(p,method);
  const chain=ctx.actualChain(),summary=ctx.actualSummary(),blocks=summary.blocks.map(x=>x[0]);
  const expected=method.why||method.uncommitted||issue?2:method.dest.includes(destination)?3:2;
  const key=method.id+'/'+publisher+'/'+destination+'/'+format;
  assert.equal(chain.length,expected,key+' — неправильная длина пути');
  assert(summary.path.includes(method.name),key+' — способ отсутствует в итоге');
  assert(!/undefined|NaN/.test(JSON.stringify(summary)),key+' — повреждённая сводка');
  if(chain.length===3)fullRoutes++;
  if(issue){
    gates++;
    assert(blocks.includes('Статус маршрута')&&blocks.includes('Фактическая площадка публикации'),
      key+' — нет проверки фактической площадки');
    assert(!blocks.includes('Путь до оформления заказа'),key+' — заблокированная публикация выглядит продажей');
  }
  if(method.uncommitted){
    gifts++;
    assert(blocks.includes('Результат'),key+' — не указан результат подарка');
    assert(JSON.stringify(summary).includes('Публикация и переходы покупателей не гарантированы'),
      key+' — подарок ошибочно гарантирует обзор');
    assert(!blocks.includes('Путь до оформления заказа'),key+' — подарок ошибочно стал покупкой');
  }
  if(method.why){
    warnings++;
    assert(blocks.includes('Почему нельзя'),key+' — предупреждение не объяснено');
    assert(!blocks.includes('Путь до оформления заказа'),key+' — предупреждение ошибочно ведёт к заказу');
  }
  if(expected===2&&!issue&&!method.why&&!method.uncommitted)incomplete++;
  if(chain.length===3&&['vk','tg'].includes(destination))
    assert(!blocks.includes('Путь до оформления заказа'),key+' — переход в канал стал покупкой');
  if(chain.length===3&&destination==='market'&&format==='file')
    assert(!blocks.includes('Путь до оформления заказа'),key+' — цифровой файл на маркетплейсе без проверки');
  if(chain.length===3&&destination==='donut'&&format==='print')
    assert(!blocks.includes('Путь до оформления заказа'),key+' — печатный экземпляр через Донат');
  cases++;
}
assert.equal(cases,1260);
assert.equal(fullRoutes,336,'Изменилось число продолженных сценариев');
assert.equal(gates,288,'Изменилось число проверок площадки');
assert.equal(gifts,180,'Изменилось число сценариев подарка');
assert.equal(warnings,360,'Изменилось число предупреждающих сценариев');
assert.equal(incomplete,96,'Изменилось число незавершённых выборов');
const paid=p.children.find(x=>x.id==='bl-paid');
const mutual=p.children.find(x=>x.id==='bl-mutual');
const gift=p.children.find(x=>x.id==='bl-gift');
S.publisher='instagram';
const paidIssue=bookUI.publicationIssue(p,paid),mutualIssue=bookUI.publicationIssue(p,mutual);
assert(paidIssue?.blocked,'Платная реклама в Instagram не блокируется');
assert(mutualIssue?.needsCheck&&!mutualIssue?.blocked,
  'Взаимная публикация должна проверяться отдельно, без автоматической классификации');
assert(!bookUI.publicationIssue(p,gift),'Подарок не является заказанным размещением');
S.publisher='site';
assert.equal(bookUI.publicationInfo(p,paid).name,'Сайт блогера',
  'Сайт блогера перепутан со своим сайтом');
S.publisher='vk';S.path=['bloggers','bl-paid','site'];
assert.equal(ctx.actualChain().length,3,'VK: стандартная цепочка сломана');
S.publisher='instagram';
assert.equal(ctx.actualChain().length,2,'Instagram: цепочка не остановлена');
S.publisher='vk';
assert.equal(ctx.actualChain().length,3,'Переключение площадки потеряло сохранённый маршрут');
console.log(JSON.stringify({platform:'bloggers',methods:7,cells:63,...tally,
  publishers:publishers.length,routeAndSummaryCases:cases,fullRoutes,gates,gifts,warnings,incomplete}));
