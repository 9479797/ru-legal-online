/* Sale acceptance audit: all goals, sale blocks, 69 combinations, book variants,
 * promo handoffs, summaries and risk boundaries. No paid campaign authorisation.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const ctx={window:{}};
for(const f of ['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js','presale-legal.js','presale-platforms.js','promotion-audit.js','sale-audit.js','sale-ui.js','book-ui.js']){
  vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
}
const D=ctx.window.SCHEMA,U=ctx.window.SaleUI,A=ctx.window.SaleAudit,B=ctx.window.BookUI;
const pageText=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(pageText.includes('учебная проверка всех 10 целей и переходов выполнена'),'Sale review status not updated');
assert(pageText.includes('Редакция не утверждена'),'Sale status must remain draft');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const S={goal:'book',scope:'sale',path:[],saleByGoal:{},salePlace:'site',saleChosen:true,product:'material',format:'file',sample:false,form:'ip'};
const fn=n=>`<div id="stage-${n}">`;
const view=U.create({D,S,esc,step:(n,t,h,b)=>fn(n)+t+' / '+h+' / '+b+'</div>',saveBar:()=>'<button data-save="file">save</button>'});
const saleOptions=Object.fromEntries(Object.entries(U.locations).map(([g,list])=>[g,list.map(x=>x[0])]));
const combinations=A.auditOptions(U.locations);
assert.equal(D.goals.length,10);
assert.equal(Object.keys(saleOptions).length,9);
assert.equal(Object.values(saleOptions).flat().length,23);
assert.equal(A.bookPlaces.length,5);
assert.equal(combinations.length,69);
assert.equal(new Set(combinations.map(x=>[x.goal,x.place,x.mode].join('/'))).size,69);
assert.equal(Object.keys(A.kinds).length,27); // 28 goal-place entries, 27 distinct IDs (gc used twice)
for(const combo of combinations){
  const {goal,place,mode}=combo;
  S.goal=goal;S.path=[];
  assert(D.places[place],`place missing in source: ${goal}/${place}`);
  assert(A.kinds[place],`place kind missing: ${goal}/${place}`);
  assert(view.set(goal,'place',place),`could not select place ${goal}/${place}`);
  assert(view.set(goal,'mode',mode),`could not select mode ${goal}/${place}/${mode}`);
  const html=view.renderStage(goal),summary=view.summary(goal,'ИП');
  const legal=view.placeLegal(goal,place),condition=A.modeCheck(goal,place,mode);
  assert(condition?.law&&condition.risk&&condition.fix,`mode audit missing ${goal}/${place}/${mode}`);
  assert(legal?.requirement&&legal.risk&&legal.fix&&legal.law,`legal card missing ${goal}/${place}`);
  assert(html.includes('stage-1')&&html.includes('stage-2')&&html.includes('stage-3'),`missing stage ${goal}/${place}/${mode}`);
  assert(html.includes(legal.requirement)&&html.includes(legal.risk)&&html.includes(legal.fix)&&html.includes(legal.law),`missing legal dimensions ${goal}/${place}/${mode}`);
  assert(html.includes(condition.risk)&&html.includes(condition.fix),`mode-specific audit missing ${goal}/${place}/${mode}`);
  assert(summary.blocks.some(x=>x[0]==='Правила для выбранного сообщения'),`mode audit missing in export ${goal}/${place}/${mode}`);
  assert(html.includes('Статья 8 закона № 38-ФЗ')&&html.includes('п. 3 ст. 3'),`missing conditional Art 8 definition ${goal}/${place}/${mode}`);
  assert(html.includes('Связь с «Продвижением»'),`missing cross-scope caveat ${goal}/${place}/${mode}`);
  assert(Array.isArray(summary.blocks)&&summary.blocks.every(x=>Array.isArray(x)&&x.length===2&&typeof x[0]==='string'&&Array.isArray(x[1])&&x[1].every(y=>typeof y==='string')),`malformed exported section ${goal}/${place}/${mode}`);
  assert(summary.blocks.some(x=>x[0]==='Нормативное основание'||x[0]==='Основание'),`source missing in summary ${goal}/${place}/${mode}`);
  assert(summary.blocks.some(x=>x[0]==='Реклама дистанционной продажи (условно)'),`condition missing from export ${goal}/${place}/${mode}`);
}
// Ensure stages are incomplete until the visitor makes both choices.
for(const goal of Object.keys(saleOptions)){
  delete S.saleByGoal[goal];
  assert(!view.renderStage(goal).includes('stage-2'),`stage 2 prematurely displayed ${goal}`);
  assert(view.set(goal,'place',saleOptions[goal][0]));
  assert(!view.renderStage(goal).includes('stage-3'),`stage 3 prematurely displayed ${goal}`);
}
// Every destination edge of all 10 promotion goals is audited as actual sale,
// intermediary hop, stop, or unresolved (which must fail the regression test).
const edges=A.matrix(D,U.locations);
const counts={sale:0,intermediate:0,no_purchase:0,unresolved:0};
for(const e of edges){counts[e.kind]++;
  assert(['sale','intermediate','no_purchase'].includes(e.kind),`Unmapped promo destination: ${JSON.stringify(e)}`);
  if(e.kind==='sale')assert(e.goal==='book'?A.bookPlaces.includes(e.destination):saleOptions[e.goal].includes(e.destination));
  assert(e.note&&!/законно|разрешено/.test(e.note),`route gave false approval ${e.goal}/${e.method}/${e.destination}`);
}
assert(edges.length>450,`Incomplete promo edges count ${edges.length}`);
assert(counts.sale>0&&counts.intermediate>0&&counts.no_purchase>0);
// Destination not corresponding to sale should never silently preselect a sale option.
for(const goal of Object.keys(saleOptions)){
  for(const transition of ['vk','tg','rutube','none']){
    S.path=['platform','method',transition];
    const h=view.routeInfo(goal);
    assert(['intermediate','no_purchase'].includes(h.kind));
    assert(!saleOptions[goal].includes(h.id));
  }
}
// Book is an independent approved 5-place model. Check all three product
// representations, both free-sample states and each sale channel: 3*2*5=30.
const bu=B.create({D,S,esc,curForm:()=>D.forms.find(f=>f.id==='ip'),saveBar:()=>'<button>save</button>'});
let bookCombos=0,bookCaveats=0;
for(const product of ['file','print','site_access']){
 for(const sample of [false,true])for(const place of A.bookPlaces){
   S.goal='book';S.scope='sale';S.product=product==='site_access'?'site_access':'material';
   S.format=product==='print'?'print':'file';S.sample=sample;S.salePlace=place;S.saleChosen=true;S.path=[];
   const html=bu.renderStage(),sum=bu.summary();
   assert(typeof html==='string'&&html.length>100,`book failed rendering ${product}/${place}`);
   assert(sum&&Array.isArray(sum.blocks)&&sum.blocks.length>0,`book summary missing ${product}/${place}`);
   if(product==='print'&&place==='donut'){assert(bu.incompatible(),`printed book in Donut must be flagged`);bookCaveats++;}
   if(product==='site_access'&&place!=='site'){assert(bu.verification(),`outside platform must be conditional ${place}`);bookCaveats++;}
   bookCombos++;
 }
}
assert.equal(bookCombos,30);
// No claim that paying, placing an ad, or contract signing guarantees legality.
assert(!A.remote.includes('услуги исключены из'));
assert(!A.source.includes('освобождает от'));
const audit={version:'2026-11-29-sale-full-audit-draft',goals:D.goals.map(g=>({id:g.id,name:g.name,places:g.id==='book'?A.bookPlaces:saleOptions[g.id]})),totals:{goals:10,places:28,saleCases:69,bookCases:30,promotionEdges:edges.length,destinationKinds:counts,bookCaveatCases:bookCaveats},placeKinds:A.kinds,issues:[
 {id:'sale-structure',status:'fixed',message:'Этапы расчёта, типы услуг, договоры и посредники отделены от реальных страниц с предложением; подсказки соответствуют виду элемента.'},
 {id:'art8',status:'fixed',message:'Ст. 8 №38-ФЗ объяснена вместе с п.3 ст.3 №38-ФЗ; работы и услуги не исключены автоматически.'},
 {id:'handoff',status:'fixed',message:'Переходы из продвижения разделены на места предложения, промежуточные каналы и отсутствие покупки.'},
 {id:'campaign-facts',status:'conditional',message:'Конкретные тексты, ресурсы, статусы организаций, лицензии, договоры, отчёты ОРД/ЕРИР требуют индивидуальной сверки.'},
 {id:'book-source',status:'conditional',message:'Часть исходных карточек продажи книги в data.js содержит избыточно категоричные формулировки и вопросы платёжного исполнения; не меняем утверждённые маршруты без адресного согласования.'},
 {id:'platforms',status:'conditional',message:'Telegram, VK Donut, Boosty, GetCourse, CPA зависят от действительных условий сервисов и фактического места покупки.'}
],handoffs:edges};
const output=path.join(root,'..','reviews','ru-reklama-online','site-sale-audit','2026-11-29','sale-full-inventory.json');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({status:'PASS',...audit.totals}));
