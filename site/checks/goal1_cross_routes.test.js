/* 2.1.3. Цель book: все 585 назначений, фактические условия перехода,
 * ручной выбор места продажи, возврат по этапам и восстановление состояний.
 * Не является браузерным E2E и юридической проверкой допустимости рекламы. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),ctx,{filename:file});
const D=ctx.window.SCHEMA,html=fs.readFileSync(root+'index.html','utf8');
const S={goal:'book',form:'ip',scope:'promotion',format:'file',sample:false,
 publisher:'vk',salePlace:'site',saleChosen:false,path:[]};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form);
const bookUI=ctx.window.BookUI.create({D,S,esc,curForm,saveBar:()=>''});
Object.assign(ctx,{D,S,esc,curForm,bookUI});
const routerFrom=html.indexOf('const place ='),routerTo=html.indexOf('\nfunction card(',routerFrom);
assert(routerFrom>=0&&routerTo>routerFrom,'Не найдены функции маршрута');
vm.runInNewContext(html.slice(routerFrom,routerTo)+
 '\nglobalThis.actualChain=chain;globalThis.actualChildren=childrenOf;globalThis.actualLevel1=level1;',ctx);
const saved=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
assert.equal(saved.methods,65);
assert.equal(saved.cells,585);
let seen=0,available=0,unavailable=0,terminal=0,publicationGates=0;
for(const platform of D.start.book){
 S.publisher='vk';
 for(const method of platform.children){
   S.path=[platform.id,method.id];
   const resolved=ctx.actualLevel1().find(x=>x.id===platform.id);
   assert(resolved,'Не видна площадка: '+platform.id);
   const chosen=ctx.actualChildren(resolved)?.find(x=>x.id===method.id);
   assert(chosen,'Не виден способ: '+platform.id+'/'+method.id);
   const destinations=ctx.actualChildren(chosen)||[];
   const issue=bookUI.publicationIssue(platform,method);
   const expected=(method.why||method.uncommitted||issue)?[]:method.dest||[];
   assert.deepEqual(Array.from(destinations,x=>x.id).sort(),
     Array.from(expected).sort(),platform.id+'/'+method.id+' — лишние/пропущенные назначения');
   const inventoryRow=saved.rows.find(x=>x.platform===platform.id&&x.method===method.id);
   assert(inventoryRow,'Нет записи в реестре: '+method.id);
   for(const target of D.routeMatrix.targets){
     seen++;
     S.path=[platform.id,method.id,target];
     const chain=ctx.actualChain();
     assert.equal(chain.length,expected.includes(target)?3:2,
       method.id+'/'+target+' — неверная длина');
     if(chain.length===3){
       available++;
       const end=chain[2];
       assert.equal(end.id,target);
       assert(end.details&&end.short,'Пустой результат: '+method.id+'/'+target);
       if(method.republish){
         assert(['vk','rutube'].includes(target),'Копия должна идти только на VK/Rutube');
         assert(end.routeResult==='copy'||end.short.includes('копия'),method.id+' — потеряно указание о копии');
       }
       if(method.transfer)assert(['tg','vk'].includes(target),method.id+' — перенос вне выбранной сети');
       if(target==='market'||target==='vkshop'){
         const q=bookUI.verification(end,method);
         assert(q,'Цифровой файл на внешнем сервисе не должен быть безусловным заказом: '+method.id);
       }
     }else if(method.why||method.uncommitted)terminal++;
     else if(issue)publicationGates++;
     else unavailable++;
     const state=inventoryRow.targets[target];
     const expectedState=(method.why||method.uncommitted)?'terminal':
       (method.dest.includes(target)?'conditional':'not-applicable');
     assert.equal(state,expectedState,method.id+'/'+target+' — устарел реестр');
   }
 }
}
assert.deepEqual([seen,available,unavailable,terminal,publicationGates],
  [585,307,170,90,18]);
// Переход в другой режим должен сохранять выбранное вручную место предложения.
const changeFrom=html.indexOf('function changeScope('),
      changeTo=html.indexOf('\nfunction scrollToStep(',changeFrom);
assert(changeFrom>=0&&changeTo>changeFrom,'Не найден changeScope()');
const scopeContext={S,render:()=>{}};
vm.runInNewContext(html.slice(changeFrom,changeTo),scopeContext);
Object.assign(S,{path:['site','book-site-page','vk'],scope:'promotion',
 salePlace:'market',saleChosen:false,saleChoiceRoute:undefined});
scopeContext.changeScope('sale');
assert.equal(S.saleChosen,false,'Информационный VK-переход ошибочно становится местом заказа');
S.salePlace='site';S.saleChosen=true;
S.saleChoiceRoute=S.path.join('/'); // как при data-sale-place в настоящем обработчике
assert(html.includes("S.saleChoiceRoute=(S.path||[]).join('/'); render();"),
 'Ручной выбор продажи должен запоминать исходный маршрут');
scopeContext.changeScope('promotion');scopeContext.changeScope('sale');
assert.equal(S.saleChosen,true,'Потерялся вручную выбранный сайт при возврате');
assert.equal(S.salePlace,'site','Ручной выбор продажи не сохранён');
scopeContext.changeScope('promotion');
S.path=['site','book-site-page','market'];
scopeContext.changeScope('sale');
assert.equal(S.saleChosen,true);
assert.equal(S.salePlace,'market','Новая связка должна изменить автоматически выбранный магазин');
scopeContext.changeScope('promotion');
S.path=['site','book-site-page','none'];
scopeContext.changeScope('sale');
assert.equal(S.saleChosen,false,'Результат без покупки не должен наследовать старую продажу');
// Возврат по кнопке этапа продажи открывает повторный выбор, не сбрасывает площадку/способ.
const navFrom=html.indexOf('function scrollToStep('),
      navTo=html.indexOf("document.addEventListener('click'",navFrom);
assert(navFrom>=0&&navTo>navFrom,'Не найдены кнопки этапов');
let renders=0;const scroll=[],list={scrollTop:157,scrollLeft:0,
 closest:()=>({id:'step-1'})},step={querySelector:()=>list};
const nav={S,window:{scrollX:0,scrollY:310,scrollTo:v=>scroll.push(v.top)},
 document:{getElementById:()=>step,querySelectorAll:()=>[list],
 querySelector:()=>({focus:()=>{}})},
 motion:{cancelScroll:()=>{},scrollToElement:()=>{}},
 render:()=>{renders++;list.scrollTop=0;}};
vm.runInNewContext(html.slice(navFrom,navTo),nav);
Object.assign(S,{scope:'sale',saleChosen:true,salePlace:'market',path:['site','book-site-page','market']});
nav.returnToChoice(0);
assert.equal(S.saleChosen,false,'Заголовок продажи не возвращает к выбору места');
assert.deepEqual(Array.from(S.path),['site','book-site-page','market'],
 'Возврат по этапу продажи не должен удалять рекламную связку');
assert.equal(list.scrollTop,157,'Возврат удалил положение списка');
assert.equal(scroll.at(-1),310,'Возврат изменил положение страницы');
S.scope='promotion';
nav.returnToChoice(2);
assert.deepEqual(Array.from(S.path),['site','book-site-page'],
 'Возврат к способу не удалил назначение');
assert(renders>=2);
console.log(JSON.stringify({step:'2.1.3',checkedStates:seen,available,unavailable,
 terminal,publicationGates,manualSalePreserved:true,
 updatedPromotionOverridesSale:true,saleBreadcrumbReturnsToChoices:true}));
