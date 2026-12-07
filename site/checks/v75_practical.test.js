'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),ctx={window:{}};
for(const m of html.matchAll(/<script src="([^"]+)"/g))vm.runInNewContext(fs.readFileSync(path.join(root,m[1]),'utf8'),ctx,{filename:m[1]});
const w=ctx.window,D=w.SCHEMA,V=w.PracticalV75;
const inventory=()=>JSON.parse(JSON.stringify(Object.entries(D.start).flatMap(([g,ps])=>ps.flatMap(a=>a.children.map(n=>[g,a.id,n.id,n.risk,n.dest||[],n.fines||[]])))));
const base=inventory();
assert.equal(base.length,400);
assert.equal(base.reduce((s,n)=>s+n[4].length,0),529);
V.apply(D);V.apply(D);
const after=inventory();
assert.equal(after.length,400);
assert.equal(after.reduce((s,n)=>s+n[4].length,0),538);
assert.equal(after.filter(n=>!n[4].length).length,83);
for(let i=0;i<base.length;i++){
 const a=base[i],b=after[i];assert.deepEqual(a.slice(0,4),b.slice(0,4));assert.deepEqual(a[5],b[5]);
 assert.deepEqual(b[4].slice(0,a[4].length),a[4]);
 const added=b[4].slice(a[4].length);
 const expected=V.extra.filter(x=>x[0]===a[0]&&x[1]===a[1]&&x[2]===a[2]).map(x=>x[3]);
 assert.deepEqual(added,Array.from(expected));
}
const args={D,S:{goal:'presale',blogPublisherByGoal:{}},esc:String,formNote:()=>'',fineRows:()=>''};
const presale=w.PresaleUI.create(args),course=w.Goal3V46.create(args);
for(const [g,p,m,id,caseId] of V.extra){
 const n=D.start[g].find(x=>x.id===p).children.find(x=>x.id===m);
 const raw=g==='presale'?presale.destination(n,id):g==='course'?course.destination(n,id):{...D.places[id],id};
 const dest=V.refine(g,n,raw);
 assert.equal(dest.id,id);
 assert(V.blocks(g,n,dest).length,caseId);
 if(Number(caseId.slice(1))<=7){
  assert.equal(dest.risk,raw.risk==='r'?'r':'y');
  assert(dest.name.includes('условно'));
  assert(V.blocks(g,n,dest)[0][0].includes('Условный переход'));
  assert.equal(V.refine(g,n,{...raw,risk:'r'}).risk,'r');
 }
 if(caseId==='P11'||caseId==='P12')assert.equal(dest.routeResult,'signup');
 if(caseId==='P12')assert(dest.name.includes('Свой сайт'));
}
for(const [g,id] of [['doula','d-tg-expert'],['partner','pt-promo'],['book','vk-adblogger']]){
 const n=D.start[g].flatMap(a=>a.children).find(n=>n.id===id);
 assert(!n.dest.includes(g==='doula'?'dsite':g==='partner'?'pcontract':'market'));
}
assert(html.includes('window.PracticalV75.apply(D)'));
assert(html.includes('window.PracticalV75?.refine(S.goal,n,p)'));
assert.equal((html.match(/window\.PracticalV75\?\.blocks/g)||[]).length,2);
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
console.log('PASS v75.1: 400 methods, 538 transitions, 83 terminal methods, 9 exact additions, preserved risk and IDs, signup outcomes, source/summary hooks.');

const shared=w.SharedV75;
const earlier=inventory();shared.apply(D);shared.apply(D);
const combined=inventory();
const existing=new Map(combined.map(row=>[row.slice(0,3).join('|'),row]));
assert.equal(combined.length,414);
assert.equal(combined.reduce((s,n)=>s+n[4].length,0),559);
assert.equal(combined.filter(n=>!n[4].length).length,83);
for(const row of earlier)assert.deepEqual(existing.get(row.slice(0,3).join('|')),row);
assert.equal(shared.entries.length,14);
assert.equal(shared.entries.filter(e=>e.task==='B01').length,7);
assert.equal(shared.entries.filter(e=>e.task==='B02').length,3);
assert.equal(shared.entries.filter(e=>e.task==='B03').length,4);
let tested=0;
for(const e of shared.entries){
 const a=D.start[e.goal].find(p=>p.id===e.platform),n=a.children.find(n=>n.id===e.id);
 assert(shared.owns(n));assert.equal(n.risk,'y');
 assert(n.fines.every(k=>D.fines[k]),e.id+' unknown fine');
 assert(shared.guide(n).examples.length===2);
 for(const d of e.dest){
  const p=shared.destination(D,e.goal,n,d);assert.equal(p.id,d);
  assert.equal(p.routeResult,e.goal==='consult'?'contact':'offer');
  assert.equal(p.risk,D.places[d].risk==='r'?'r':'y');
  for(const form of D.forms){
   const out=shared.summary(D,e.goal,a,n,p,form.id);
   assert(out.path.includes(n.name)&&out.path.includes(p.name));
   assert(out.title.includes(form.name));
   assert(out.blocks.every(b=>b[1].length&&b[1].every(x=>typeof x==='string'&&x.trim())));
   assert(out.legal.includes('не разрешение'));
   const s=JSON.stringify(out);
   assert(!/undefined|null/.test(s),e.id);
   if(e.type==='mail')assert(s.includes('согласи')&&s.includes('1362-р')&&s.includes('уведомление'));
   if(e.type==='retarget')assert(s.includes('Контакты:')&&s.includes('Посетители:'));
   if(e.goal==='consult')assert(s.includes('лицензию')&&s.includes('не подтверждение записи'));
   tested++;
  }
 }
}
assert.equal(tested,126);
assert(html.includes('window.SharedV75.apply(D)'));
assert(html.includes('window.SharedV75?.destination(D,S.goal,n,k)'));
console.log('PASS v75.2: 414 methods, 559 transitions, 83 terminals, 14 shared cards, 21 routes, 126 result/form combinations; all earlier rows preserved.');

const C=w.ContextV75;C.apply(D);C.apply(D);
assert.deepEqual(inventory(),combined);
const allMethods=Object.values(D.start).flatMap(ps=>ps.flatMap(p=>p.children||[]));
assert.equal(allMethods.filter(n=>n.v75Reference).length,2);
assert.equal(allMethods.filter(n=>!n.v75Reference).length,412);
for(const [id,pair] of Object.entries(C.corrections)){
 const n=allMethods.find(n=>n.id===id);assert(n);assert.equal(n.name,pair[0]);assert.equal(n.short,pair[1]);
}
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
let cases=0,states=0;
function audit(S,a,b,d){
 const spec=C.spec(S,a,b,d);if(!spec)return;
 cases++;
 function visit(i){
  if(i===spec.items.length){
   const out=C.blocks(D,S,a,b,d);const v=C.values(S,spec),h=C.panel(S,a,b,d,esc);
   assert(out.length&&h.includes('data-v75-context'));
   for(const f of spec.items){const label=f.options.find(x=>x[0]===v[f.name])[1];assert(out[0][1].includes(f.label+': '+label+'.'));}
   assert.equal(C.set(S,spec,'nonexistent','anything'),false);
   if(v.consultKind==='med')assert(out.some(x=>x[0].includes('Медицинская консультация')));
   if(v.partnerRole==='receive')assert(JSON.stringify(out).includes('Продажа рекламы'));
   if('prepayment' in v)assert(JSON.stringify(out).includes('не подтверждает оплату'));
   states++;return;
  }
  const f=spec.items[i];
  if(f.fixed!==undefined){assert.equal(C.set(S,spec,f.name,'invalid'),false);visit(i+1);return;}
  for(const [k] of f.options){assert(C.set(S,spec,f.name,k));visit(i+1);}
 }
 visit(0);
 const round=JSON.parse(JSON.stringify(S));assert.deepEqual(JSON.parse(JSON.stringify(C.values(round,spec))),JSON.parse(JSON.stringify(C.values(S,spec))));
}
for(const g of ['presale','consult','partner']){
 for(const p of w.SaleFlow.build(D,g,{}))audit({goal:g,scope:'sale'},p,p.children[0],null);
}
for(const g of ['presale','consult','partner','course']){
 for(const a of D.start[g])for(const b of a.children||[])for(const id of b.dest||[]){
  const d=shared.owns(b)?shared.destination(D,g,b,id):g==='presale'?presale.destination(b,id):{id};
  audit({goal:g,scope:'promotion'},a,b,d);
 }
}
assert.equal(C.spec({goal:'presale',scope:'promotion'},{id:'list'},{id:'p-wl-form'},{id:'plsite',routeResult:'signup'}),null);
const ref=allMethods.find(n=>n.id==='cl-base-auto'),ref2=allMethods.find(n=>n.id==='cl-tg-bot');
assert(ref.v75Reference&&ref2.v75Reference);
assert(C.methodCards([ref],ref.id,(n)=>n.id).includes('data-v75-references open'));
assert(C.blocks(D,{goal:'club',scope:'promotion'},{id:'base'},ref,null).some(x=>x[0].includes('вне продвижения')));
assert(cases>=30&&states>=150);
console.log('PASS v75.3: '+cases+' context routes, '+states+' selection states; 412 active cards + 2 references, 559 transitions, all IDs and risks preserved.');
