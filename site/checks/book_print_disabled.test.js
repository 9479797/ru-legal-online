/* В цели book бумажные товары временно исключены.
 * Сохраняем PDF/файл и отдельную модель проверки доступа к содержимому сайта.
 * Кнопка «печать итога» не является форматом продаваемого продукта. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',page=fs.readFileSync(root+'index.html','utf8');
assert(!/<option\s+value=["']print["']/.test(page),
  'В настройках снова доступна продажа бумажных материалов');
assert(!/<select\s+id=["']format["']/.test(page),
  'В интерфейсе не нужен селектор с единственным форматом');
assert(/<input\s+type=["']hidden["']\s+id=["']format["']\s+value=["']file["']/.test(page),
  'Техническое поле файла должно оставаться для рендеринга');
assert(!page.includes("$('#format').addEventListener('change'"),
  'Скрытое поле не должно возвращать выбор бумажного формата');
// Проверяем обе реальные точки восстановления: текущую и старую сохранённую настройку.
const source=page.slice(page.indexOf('const stateKey ='),page.indexOf('\nconst place ='));
assert(source.includes("S.format = 'file';"),
  'Старое сохранённое значение print не сбрасывается');
const schema={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),schema,{filename:file});
const D=schema.window.SCHEMA;
for(const [name,stored] of [
  ['state-current',{'skhema-state-all':{goal:'book',form:'ip',format:'print',path:[]}}],
  ['state-legacy',{'skhema-state':{goal:'book',form:'ip',format:'print',path:[]}}],
  ['settings',{'skhema-settings':{goal:'book',form:'ip',format:'print'}}],
  ['fresh',{}]
]){
 const context={
   D,window:{BookUI:{create:()=>({})}},
   store:{get:(k,defaultValue)=>Object.hasOwn(stored,k)?stored[k]:defaultValue},
   esc:()=>'',curForm:()=>null,saveBar:()=>''
 };
 vm.runInNewContext(source+'\nglobalThis.restoredFormat=S.format;',context);
 assert.equal(context.restoredFormat,'file',name+' — восстановился запрещённый печатный формат');
}
const re=/печатн(?:ая|ые|ую|ого|ой|ых|ому)|печатного экземпляра/i;
for(const p of Object.values(D.bookPlaces)){
 for(const t of [p.name,p.short,p.details,...p.can||[],...p.cannot||[],
   ...(p.check||[]).map(x=>x.text)]){
    assert(!re.test(t||''),'В действующей карточке назначения остались бумажные товары: '+t);
 }
}
for(const a of D.start.book)for(const b of a.children||[]){
 for(const t of [b.name,b.short,b.details,
   ...b.here?.can||[],...b.here?.cannot||[],
   ...(b.guide?.examples||[]).map(x=>x.text),
   ...Object.values(b.routeConditions||{})]){
   assert(!re.test(t||''),'Бумажная продажа осталась в активной карточке '+b.id+': '+t);
 }
}
// Справочные пояснения и два редакторских примера у каждой активной карточки
// тоже не должны предлагать исключённый физический продукт.
for(const file of ['card-help.js','goal1-copy.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),schema,{filename:file});
for(const a of D.start.book)for(const b of [a,...a.children||[]]){
 const help=schema.window.CardHelp.get(b);
 for(const t of [help.explanation,...help.examples.flatMap(x=>[x.text,x.why]),help.note||''])
   assert(!re.test(t||''),'Печатный продукт остался в активной подсказке '+b.id+': '+t);
}
for(const id of Object.keys(D.bookPlaces)){
 const help=schema.window.CardHelp.get({id,routeResult:'offer',materialFormat:'file'});
 for(const t of [help.explanation,...help.examples.flatMap(x=>[x.text,x.why])])
   assert(!re.test(t||''),'Печатный продукт остался в справке места назначения '+id+': '+t);
}
// Состав путей не меняется; отдельная модель сайта — анализ предложения,
// а не действующая система оплаты, авторизации и выдачи доступа.
assert.equal(D.routeMatrix.rows.length,65);
assert.equal(D.routeMatrix.rows.reduce((n,r)=>n+r.destinations.length,0),585);
assert(/value=["']site_access["']/.test(page),'Нет выбора отдельной модели доступа к сайту');
assert(page.includes('S.saleChosen = false; S.salePlace = \'site\''),
  'Смена продукта должна сбрасывать прежнюю модель покупки');
console.log('Book mode: print option absent; legacy print reset; 65 methods/585 route cells preserved.');
