'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),page=fs.readFileSync(path.join(root,'index.html'),'utf8'),c={window:{}};
for(const m of page.matchAll(/<script src="([^"]+)"/g)){vm.runInNewContext(fs.readFileSync(path.join(root,m[1]),'utf8'),c);if(m[1]==='cross-v54.js')break;}
const D=c.window.SCHEMA,S={goal:'book',scope:'promotion',publisher:'',blogPublisherByGoal:{},format:'file',form:'ip',product:'material',path:[]};const esc=s=>String(s).replace(/[&<>\"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
Object.assign(c,{D,S,esc});c.bookUI=c.window.BookUI.create({D,S,esc,curForm:()=>D.forms[0],saveBar:()=>''});
vm.runInNewContext(page.slice(page.indexOf('function routeStudy('),page.indexOf('const childrenOf =')),c);
let restored=0,publisherScenarios=0,terminal=0;
for(const [goal,groups] of Object.entries(D.start)){
 S.goal=goal;
 for(const a of groups)for(const b of a.children){
  if(!b.dest?.length){assert.equal(c.routeStudy(a,b),null);terminal++;continue;}
  if(goal==='book'&&['telegram','youtube','tiktok'].includes(b.publicationPlatform)){
    const r=c.routeStudy(a,b);assert(r&&!r.prohibited&&c.studyAccepted(r));assert(r.text.includes('2026')||r.text.length>10);const out=c.withStudy({blocks:[['Можно',['условное действие']]]},a,b,{id:b.dest[0]});assert(out.blocks[0][1].includes(r.disclaimer));assert(!out.blocks.some(x=>x[0]==='Можно'));restored+=b.dest.length;
  }
  if(goal==='book'&&a.id==='bloggers'&&['bl-paid','bl-barter','bl-partner'].includes(b.id)||goal!=='book'&&c.window.PromotionAudit.requiresPublisher(goal,a,b)){
   for(const pub of ['', 'other','instagram']){
    S.publisher=pub;S.blogPublisherByGoal[goal]=pub;S.riskStudy={};const r=c.routeStudy(a,b);assert(r,goal+'/'+b.id+'/'+pub);assert.equal(r.prohibited,pub==='instagram');assert.equal(c.studyAccepted(r),pub!=='instagram');
    if(pub==='instagram'){assert(c.studyNotice(r,true).includes('data-study-risk'));S.riskStudy[r.key]=true;assert(c.studyAccepted(r));assert(c.studyNotice(r).includes('Не запускайте такое размещение'));const out=c.withStudy({blocks:[['Итог',['условный результат']]]},a,b,{id:b.dest[0]});assert(out.blocks[0][1].some(x=>x.includes('Не запускайте такое размещение')));}
    publisherScenarios++;
   }
  }
 }
}
assert.equal(restored,20);assert.equal(terminal,83);assert.equal(publisherScenarios,78);
S.scope='sale';assert.equal(c.routeStudy(D.start.book[0],D.start.book[0].children[0]),null);
console.log('PASS v56: 20 restored, 78 actual-publisher conditions, 83 terminal cards unchanged; review warnings do not authorize placement');
