/* Яндекс Директ: 5 способов, 45 состояний и 90 итогов (file/print).
 * Проверка технической логики, не актуальности юридических требований. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,p=D.start.book.find(n=>n.id==='direct');
assert(p,'Яндекс Директ отсутствует в цели book');
const expected=['dir-search','dir-rsya','dir-retarget','dir-tg','dir-med'];
assert.deepEqual(Array.from(p.children,n=>n.id),expected,'Состав способов Директа изменился');
assert.equal(D.routeMatrix.targets.length,9);
const inventory=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inventory.rows.filter(r=>r.platform==='direct');
assert.equal(saved.length,5,'Реестр Директа неполон');
const tally={conditional:0,'not-applicable':0,terminal:0};
for(const b of p.children){
  const row=D.routeMatrix.rows.find(r=>r.platform==='direct'&&r.method===b.id);
  const previous=saved.find(r=>r.method===b.id);
  assert(row&&previous,'Способ отсутствует в матрице/реестре: '+b.id);
  assert.equal(row.destinations.length,9,b.id+' — неверное число назначений');
  assert.equal(new Set(row.destinations.map(c=>c.id)).size,9,b.id+' — дубликаты назначений');
  assert(b.name&&b.short&&['g','y','r'].includes(b.risk),b.id+' — неполная карточка');
  const warning=!!(b.why||b.uncommitted);
  if(warning)assert(!b.dest?.length,b.id+' — предупреждение ведёт дальше');
  else assert(b.dest?.length,b.id+' — необъяснённый тупик');
  for(const cell of row.destinations){
    const state=warning?'terminal':b.dest.includes(cell.id)?'conditional':'not-applicable';
    assert.equal(cell.state,state,b.id+'/'+cell.id+' — ошибка состояния');
    assert.equal(previous.targets[cell.id],state,b.id+'/'+cell.id+' — старый реестр');
    assert(cell.reason?.trim(),b.id+'/'+cell.id+' — не объяснён результат');
    if(state==='conditional'){
      assert(D.bookPlaces[cell.id],b.id+'/'+cell.id+' — место назначения отсутствует');
      assert(b.routeConditions?.[cell.id]?.trim(),b.id+'/'+cell.id+' — нет условия');
    }
    tally[state]++;
  }
}
assert.deepEqual(tally,{conditional:28,'not-applicable':8,terminal:9},
  'Изменилось распределение 45 состояний Директа');
const find=id=>p.children.find(n=>n.id===id),retarget=find('dir-retarget'),telegram=find('dir-tg');
assert(retarget.name.includes('контакты или посетители сайта'),
  'Название не различает источники аудитории');
assert(retarget.details.includes('Контакты:')&&retarget.details.includes('Посетители сайта:'),
  'Потеряно разграничение контактной базы и посетителей сайта');
assert(retarget.here.can.some(x=>x.includes('контакты или посетители')),
  'Потеряна проверка выбора источника аудитории');
assert(retarget.here.cannot.some(x=>x.includes('cookie')),
  'Уведомление о cookie не должно автоматически подтверждать обработку данных');
assert(telegram.details.includes('рекламный пост появляется в Telegram'),
  'Место фактической публикации ошибочно сведено к Директу');
assert(telegram.details.includes('Автоматизация сервиса не меняет'),
  'Автоматическая закупка не отменяет риски фактической площадки');
assert(find('dir-med').why?.length&&!find('dir-med').dest?.length,
  'Маршрут с медицинским обещанием должен завершаться предупреждением');
// Запускаем именно функции построения маршрута и экспорта из index.html.
const page=fs.readFileSync(root+'index.html','utf8');
const from=page.indexOf('const place ='),to=page.indexOf('\nfunction card(',from);
const sFrom=page.indexOf('function summaryParts()'),sTo=page.indexOf('/* Скачивание файла:',sFrom);
assert(from>=0&&to>from&&sFrom>=0&&sTo>sFrom,
  'Не обнаружены реальные функции chain/summaryParts');
const S={goal:'book',format:'file',scope:'promotion',salePlace:'site',
  form:D.forms[0].id,sample:false,publisher:'',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form),saveBar=()=>'';
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar});
Object.assign(ctx,{D,S,esc,curForm,saveBar,bookUI,routeMode:'all',fv:f=>f.ip||f.self||''});
vm.runInNewContext(page.slice(from,to)+'\n'+page.slice(sFrom,sTo)+
  '\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',ctx);
let cases=0,complete=0,verificationGates=0,warnings=0;
for(const b of p.children)for(const target of D.routeMatrix.targets)for(const format of ['file','print']){
  Object.assign(S,{format,path:['direct',b.id,target]});
  const chain=ctx.actualChain(),out=ctx.actualSummary(),blocks=out.blocks.map(x=>x[0]);
  const expectedLength=b.why?2:b.dest.includes(target)?3:2,key=b.id+'/'+target+'/'+format;
  assert.equal(chain.length,expectedLength,key+' — неверное число шагов');
  assert(!/undefined|NaN/.test(JSON.stringify(out)),key+' — повреждённый итог');
  assert(out.path.includes(b.name),key+' — неверный путь в экспорте');
  if(b.why){
    warnings++;
    assert(blocks.includes('Почему нельзя')&&!blocks.includes('Путь до оформления заказа'),
      key+' — предупреждение ошибочно стало заказом');
  }
  if(chain.length===3){
    complete++;
    const place=chain[2],verification=bookUI.verification(place,b);
    // Точный приоритет реальной функции summaryBlocks:
    // несовместимая модель -> информационный переход -> проверка рекламной ссылки.
    if(bookUI.incompatible(place)){
      assert(blocks.includes('Несовместимая модель')&&!blocks.includes('Путь до оформления заказа'),
        key+' — несовместимая продажа печатного материала');
    }else if(bookUI.nonPurchase(b,place)){
      assert(blocks.includes('Результат')&&!blocks.includes('Путь до оформления заказа'),
        key+' — переход в канал ошибочно стал продажей');
    }else if(verification){
      verificationGates++;
      assert(blocks.includes(verification.title)&&!blocks.includes('Путь до оформления заказа'),
        key+' — неподтверждённый формат выглядит как готовая покупка');
    }
    if(target==='market'&&format==='file')
      assert(!blocks.includes('Путь до оформления заказа'),key+' — цифровой маркетплейс без подтверждения');
    if(b.id==='dir-tg'){
      assert(blocks.includes('Фактическая площадка публикации'),key+' — нет информации о Telegram');
      assert(out.path.includes('Яндекс Директ (Telegram)'),
        key+' — Telegram как площадка публикации пропущен');
    }
  }
  cases++;
}
assert.equal(cases,90);
assert.equal(complete,56,'Изменилось число открываемых третьих шагов');
assert.equal(verificationGates,39,'Изменилось число проверок форматов/ссылок');
assert.equal(warnings,18,'Изменились предупреждения о медицинских обещаниях');
console.log(JSON.stringify({platform:'direct',methods:5,cells:45,...tally,
  routeAndSummaryCases:cases,complete,verificationGates,warnings}));
