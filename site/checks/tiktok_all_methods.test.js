/* TikTok: девять способов, 81 состояние и 162 исполнения итогов.
 * Это техническая регрессия, не юридическое заключение о допустимости рекламы. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,platform=D.start.book.find(p=>p.id==='tiktok');
assert(platform,'TikTok отсутствует в первой цели');
const expected=['tt-expert','tt-bio','tt-dm','tt-video','tt-blogger','tt-move','book-tt-tg','tt-ads','tt-vpn'];
assert.deepEqual(Array.from(platform.children,b=>b.id),expected,'Состав способов TikTok изменился');
assert.equal(D.routeMatrix.targets.length,9);
const inventory=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inventory.rows.filter(x=>x.platform==='tiktok');
assert.equal(saved.length,9,'Реестр не охватывает все способы TikTok');
const tally={conditional:0,'not-applicable':0,terminal:0};
for(const method of platform.children){
  const row=D.routeMatrix.rows.find(x=>x.platform==='tiktok'&&x.method===method.id);
  const entry=saved.find(x=>x.method===method.id);
  assert(row&&entry,'Нет способа в текущей матрице или реестре: '+method.id);
  assert.equal(row.destinations.length,9,'Неверное число состояний: '+method.id);
  assert.equal(new Set(row.destinations.map(c=>c.id)).size,9,'Дублируются назначения: '+method.id);
  assert(method.name&&method.short&&['g','y','r'].includes(method.risk),'Неполная карточка '+method.id);
  const warning=!!(method.why||method.uncommitted);
  if(warning)assert(!method.dest?.length,'Предупреждение не должно вести к заказу: '+method.id);
  else assert(method.dest?.length,'Необъяснённый тупик: '+method.id);
  for(const cell of row.destinations){
    const state=warning?'terminal':method.dest.includes(cell.id)?'conditional':'not-applicable';
    assert.equal(cell.state,state,method.id+'/'+cell.id+' — состояние не совпадает с переходом');
    assert.equal(entry.targets[cell.id],state,method.id+'/'+cell.id+' — реестр устарел');
    assert(cell.reason?.trim(),method.id+'/'+cell.id+' — нет объяснения');
    if(state==='conditional'){
      assert(D.bookPlaces[cell.id],method.id+'/'+cell.id+' — отсутствует место');
      assert(method.routeConditions?.[cell.id]?.trim(),method.id+'/'+cell.id+' — отсутствует условие');
    }
    tally[state]++;
  }
}
assert.deepEqual(tally,{conditional:41,'not-applicable':22,terminal:18},
  'Распределение 81 состояния TikTok изменилось');
const find=id=>platform.children.find(x=>x.id===id);
assert.deepEqual(Array.from(find('tt-move').dest),['vk','rutube']);
assert.equal(find('tt-move').republish,true,'Публикация копии не означает переход аудитории');
assert.deepEqual(Array.from(find('book-tt-tg').dest),['tg']);
assert.equal(find('book-tt-tg').transfer,true);
assert(find('tt-ads').why?.length&&find('tt-ads').review,'TikTok Ads требует проверки, не универсального запрета');
assert(find('tt-vpn').why?.length&&!find('tt-vpn').dest?.length,'Предупреждающий сценарий VPN должен завершаться');
assert.deepEqual(Array.from(find('tt-video').dest),Array.from(find('tt-blogger').dest));
// Проверка настоящего кода маршрута и экспорта.
const page=fs.readFileSync(root+'index.html','utf8');
const from=page.indexOf('const place ='),to=page.indexOf('\nfunction card(',from);
const sFrom=page.indexOf('function summaryParts()'),sTo=page.indexOf('/* Скачивание файла:',sFrom);
assert(from>=0&&to>from&&sFrom>=0&&sTo>sFrom,'Не найдены функции маршрута и экспорта');
const S={goal:'book',format:'file',scope:'promotion',salePlace:'site',form:D.forms[0].id,sample:false,publisher:'',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form),saveBar=()=>'';
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar});
Object.assign(ctx,{D,S,esc,curForm,saveBar,bookUI,routeMode:'all',fv:f=>f.ip||f.self||''});
vm.runInNewContext(page.slice(from,to)+'\n'+page.slice(sFrom,sTo)+
  '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
let cases=0,publicationGates=0,completeRoutes=0;
for(const method of platform.children)for(const destination of D.routeMatrix.targets)for(const format of ['file','print']){
  Object.assign(S,{format,path:['tiktok',method.id,destination]});
  const issue=bookUI.publicationIssue(platform,method);
  const chain=ctx.actualChain(),summary=ctx.actualSummary(),blocks=summary.blocks.map(x=>x[0]);
  const expectedLength=method.why||method.uncommitted||issue?2:method.dest.includes(destination)?3:2;
  assert.equal(chain.length,expectedLength,method.id+'/'+destination+'/'+format+' — неверная длина маршрута');
  assert(!/undefined|NaN/.test(JSON.stringify(summary)),method.id+'/'+destination+'/'+format+' — некорректный итог');
  assert(summary.path.includes(method.name),method.id+'/'+destination+'/'+format+' — способ пропущен в итоге');
  if(issue){
    publicationGates++;
    assert(blocks.includes('Фактическая площадка публикации')&&blocks.includes('Статус маршрута'),
      method.id+'/'+destination+'/'+format+' — предупреждение о TikTok отсутствует');
    assert(!blocks.includes('Путь до оформления заказа'),'Неподтверждённое размещение показано как продажа');
  }
  if(chain.length===3)completeRoutes++;
  if(method.why){
    assert(!blocks.includes('Путь до оформления заказа'),method.id+' — предупреждение содержит заказ');
    assert(blocks.includes(method.review?'Что нужно проверить':'Почему нельзя'),method.id+' — нет основания предупреждения');
  }
  if(method.republish&&chain.length===3){
    assert(!blocks.includes('Путь до оформления заказа'),method.id+' — копия стала покупкой');
    assert(JSON.stringify(summary).includes('Копия ролика'),method.id+' — потерян результат копирования');
  }
  if(method.transfer&&chain.length===3){
    assert(!blocks.includes('Путь до оформления заказа'),method.id+' — переход стал покупкой');
    assert(JSON.stringify(summary).includes('Перенос аудитории'),method.id+' — не описан перенос');
  }
  if(destination==='none'&&chain.length===3)
    assert(!blocks.includes('Путь до оформления заказа'),'Ответ без покупки показан продажей');
  if(destination==='market'&&format==='file'&&chain.length===3){
    assert(blocks.includes('Цифровой материал: уточните сервис'),'Отсутствует проверка маркетплейса');
    assert(!blocks.includes('Путь до оформления заказа'),'Цифровой файл на маркетплейсе показан готовым заказом');
  }
  if(destination==='donut'&&format==='print'&&chain.length===3){
    assert(blocks.includes('Несовместимая модель'),'Пропущена несовместимость подписки с печатным материалом');
    assert(!blocks.includes('Путь до оформления заказа'),'Подписка показана продажей печатного материала');
  }
  cases++;
}
assert.equal(cases,162);
assert.equal(publicationGates,36,'Два рекламных метода должны показывать проверку площадки');
assert.equal(completeRoutes,54,'Изменилось число маршрутов, достигших третьего шага');
console.log(JSON.stringify({platform:'tiktok',methods:9,cells:81,...tally,routeAndSummaryCases:cases,
  publicationGates,completeRoutes}));
