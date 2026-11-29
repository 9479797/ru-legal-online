/* Rutube/Дзен: четыре способа, 36 состояний и 72 исполнения маршрутов
 * первой цели. Технический тест, а не юридическое заключение. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',c={window:{}};
for(const f of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+f,'utf8'),c,{filename:f});
const D=c.window.SCHEMA,a=D.start.book.find(p=>p.id==='rutube');
assert(a,'Площадка Rutube/Дзен не найдена в цели book');
const expected=['rt-expert','rt-desc','dzen-promo','rt-blogger'];
assert.deepEqual(Array.from(a.children,b=>b.id),expected,'Состав способов Rutube/Дзен изменился');
assert.equal(D.routeMatrix.targets.length,9);
const inventory=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inventory.rows.filter(x=>x.platform==='rutube');
assert.equal(saved.length,4,'Сохранённый реестр содержит неполный список способов');
const tally={conditional:0,'not-applicable':0,terminal:0};
for(const b of a.children){
  const row=D.routeMatrix.rows.find(x=>x.platform==='rutube'&&x.method===b.id);
  const entry=saved.find(x=>x.method===b.id);
  assert(row&&entry,'Нет способа в матрице или реестре: '+b.id);
  assert.equal(row.destinations.length,9,b.id+' — число назначений');
  assert.equal(new Set(row.destinations.map(x=>x.id)).size,9,b.id+' — повтор назначения');
  assert(b.name&&b.short&&['g','y','r'].includes(b.risk),b.id+' — неполная карточка');
  const warning=!!(b.why||b.uncommitted);
  if(warning)assert(!b.dest?.length,b.id+' — предупреждение ошибочно ведёт далее');
  else assert(b.dest?.length,b.id+' — необъяснённый тупик');
  for(const cell of row.destinations){
    const state=warning?'terminal':b.dest.includes(cell.id)?'conditional':'not-applicable';
    assert.equal(cell.state,state,b.id+'/'+cell.id+' — статус расходится с переходом');
    assert.equal(entry.targets[cell.id],state,b.id+'/'+cell.id+' — реестр устарел');
    assert(cell.reason?.trim(),b.id+'/'+cell.id+' — нет объяснения');
    if(state==='conditional'){
      assert(D.bookPlaces[cell.id],b.id+'/'+cell.id+' — место назначения отсутствует');
      assert(b.routeConditions?.[cell.id]?.trim(),b.id+'/'+cell.id+' — условие отсутствует');
    }
    tally[state]++;
  }
}
assert.deepEqual(tally,{conditional:29,'not-applicable':7,terminal:0},
  'Распределение 36 состояний Rutube/Дзен изменилось');
// Проверяем настоящие функции chain() и summaryParts() из index.html,
// а не только структуру routeMatrix.
const page=fs.readFileSync(root+'index.html','utf8');
const routeSource=page.slice(page.indexOf('const place ='),page.indexOf('\nfunction card('));
const summarySource=page.slice(page.indexOf('function summaryParts()'),page.indexOf('/* Скачивание файла:'));
assert(routeSource.startsWith('const place =')&&summarySource.startsWith('function summaryParts()'));
const S={goal:'book',format:'file',scope:'promotion',salePlace:'site',form:D.forms[0].id,sample:false,publisher:'',path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form);
const saveBar=()=>'';
const bookUI=c.window.BookUI.create({D,S,esc,curForm,saveBar});
Object.assign(c,{D,S,esc,curForm,saveBar,bookUI,routeMode:'all',fv:f=>f.ip||f.self||''});
vm.runInNewContext(routeSource+'\n'+summarySource+'\nglobalThis.actualChain=chain;globalThis.actualSummary=summaryParts;',c);
let cases=0;
for(const b of a.children)for(const k of D.routeMatrix.targets)for(const format of ['file','print']){
  Object.assign(S,{format,path:['rutube',b.id,k]});
  const chain=c.actualChain(),summary=c.actualSummary();
  assert.equal(chain.length,b.dest.includes(k)?3:2,b.id+'/'+k+'/'+format+' — неверная длина пути');
  assert(!/undefined|NaN/.test(JSON.stringify(summary)),b.id+'/'+k+'/'+format+' — некорректный итог');
  assert(summary.path.includes(b.name),b.id+'/'+k+'/'+format+' — нет способа в пути');
  const blocks=summary.blocks.map(x=>x[0]);
  if(!b.dest.includes(k))assert(!blocks.includes('Путь до оформления заказа'),b.id+'/'+k+' — недопустимый результат');
  if(['none','vk','tg'].includes(k)&&b.dest.includes(k)){
    if(b.routeFormatCheck?.includes(k))
      assert(blocks.includes('Подтвердите ссылку выбранного рекламного формата'),b.id+'/'+k+' — нет проверки допустимости ссылки');
    else
      assert(blocks.includes('Результат'),b.id+'/'+k+' — нет результата перехода');
    assert(!blocks.includes('Путь до оформления заказа'),b.id+'/'+k+' — переход ошибочно стал покупкой');
  }
  if(k==='market'&&format==='file'&&b.dest.includes(k)){
    assert(blocks.includes('Цифровой материал: уточните сервис'),b.id+' — нет предупреждения об условиях');
    assert(!blocks.includes('Путь до оформления заказа'),b.id+' — неподтверждённый путь');
  }
  if(k==='donut'&&format==='print'&&b.dest.includes(k)){
    assert(blocks.includes('Несовместимая модель'),b.id+' — нельзя продавать печатные материалы через подписку');
    assert(!blocks.includes('Путь до оформления заказа'),b.id+' — некорректная продажа');
  }
  cases++;
}
assert.equal(cases,72);
console.log(JSON.stringify({platform:'rutube',methods:4,cells:36,...tally,routeAndExportCases:cases}));
