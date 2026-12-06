'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',page=fs.readFileSync(root+'index.html','utf8');
function load(overlay){const c={window:{}};for(const f of page.matchAll(/<script src="([^"]+)"/g))if(overlay||f[1]!=='goal3-v46.js')vm.runInNewContext(fs.readFileSync(root+f[1],'utf8'),c);return c.window;}
const B=load(false),A=load(true),D=A.SCHEMA;
for(const goal of Object.keys(D.start).filter(x=>x!=='course'))assert.equal(JSON.stringify(D.start[goal]),JSON.stringify(B.SCHEMA.start[goal]),goal);
for(const k of Object.keys(D).filter(x=>x!=='start'))assert.equal(JSON.stringify(D[k]),JSON.stringify(B.SCHEMA[k]),k);
const rows=D.start.course.flatMap(x=>x.children),base=B.SCHEMA.start.course.flatMap(x=>x.children);
assert.equal(rows.length,41);assert.equal(D.start.course.length,10);assert.equal(rows.filter(n=>!n.dest).length,7);
const S={goal:'course',blogPublisherByGoal:{course:'vk'}},ui=A.Goal3V46.create({D,S,esc:x=>x,formNote:()=>'',fineRows:()=>''});
let routes=0,examples=0,counts={};
for(let i=0;i<rows.length;i++){const n=rows[i],b=base[i];for(const k of ['id','risk','dest','fines'])assert.equal(JSON.stringify(n[k]),JSON.stringify(b[k]),n.id+' '+k);const h=A.CardHelp.get(n);assert.equal(h.examples.length,2);assert(h.links.length>0);examples+=h.examples.length;const p=D.start.course.find(g=>g.children.includes(n));for(const dest of n.dest||[]){const d=ui.destination(n,dest),html=ui.out(n,d,p),out=ui.summary(n,d,'ИП',p);assert(!html.includes('undefined'));assert(out.legal.includes('v46'));assert(out.path.includes(n.name));const t=ui.kind(n);counts[t]=(counts[t]||0)+1;assert.equal(html.includes('Дополнительная проверка готового курса'),t==='offer');assert.equal(out.blocks.some(x=>x[0]==='Дополнительная проверка готового курса'),t==='offer');routes++;}}
let states=0;for(const n of rows.filter(n=>A.PromotionAudit.requiresPublisher('course',{id:'bloggers'},n))){const a=D.start.course.find(g=>g.id==='bloggers');for(const id of ['',...D.bookPublishers.map(x=>x.id)]){S.blogPublisherByGoal.course=id;const notice=A.PromotionAudit.sourceNotice('course',a,n,S);assert.equal(notice.blocked,['','instagram','other'].includes(id));if(!notice.blocked){const d=ui.destination(n,n.dest[0]);assert(ui.out(n,d,a).includes(notice.message));assert(ui.summary(n,d,'ИП',a).blocks.some(b=>b[1].includes(notice.message)));}states++;}}
assert.equal(routes,53);assert.equal(examples,82);assert.equal(states,20);console.log(JSON.stringify({methods:rows.length,examples,routes,counts,publisherStates:states,terminals:7,otherGoalsIdentical:true}));
