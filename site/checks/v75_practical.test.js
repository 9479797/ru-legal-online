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
assert(html.includes('window.PracticalV75.refine(S.goal,n,baseRoutePlace(n,k))'));
assert.equal((html.match(/window\.PracticalV75\.blocks/g)||[]).length,2);
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
console.log('PASS v75.1: 400 methods, 538 transitions, 83 terminal methods, 9 exact additions, preserved risk and IDs, signup outcomes, source/summary hooks.');
