/* Targeted legal corrections for promotion goals 3–10; not approval of advertisements. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const sources=['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js','presale-legal.js','presale-platforms.js','presale-ui.js'];
const load=(withPatch)=>{const c={window:{}};for(const file of sources.concat(withPatch?['promotion-audit.js']:[]))vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),c,{filename:file});return c;};
const before=load(false),after=load(true),B=before.window.SCHEMA,D=after.window.SCHEMA,P=after.window.PromotionAudit;
assert.equal(JSON.stringify(B.start.book),JSON.stringify(D.start.book),'Approved goal #1 modified');
assert.equal(JSON.stringify(B.start.presale),JSON.stringify(D.start.presale),'Approved goal #2 modified');
const ids=['course','marathon','club','doula','consult','event','adsell','partner'];
const paths=ids.flatMap(g=>D.start[g].flatMap(p=>(p.children||[]).map(m=>({g,platform:p.id,method:m}))));
assert.equal(paths.length,277,'Goals 3-10 lost a route');
assert.equal(paths.reduce((n,x)=>n+(x.method.dest?.length||0),0),315,'Goals 3-10 lost an ending');
assert.equal(paths.filter(x=>!x.method.dest?.length).length,62,'Terminal scenarios changed');
for(const [goal,id] of Object.entries(P.paidIds)){
  const card=P.card(goal,'bloggers',id);
  assert.equal(card.risk,'y',goal+' paid influencer must require a platform check');
  assert(card.details.includes('фактический'),goal+' actual publisher missing');
  assert(P.requiresPublisher(goal,{id:'bloggers'},card));
}
for(const source of ['tg','youtube']){
  const group=D.start.adsell.find(p=>p.id===source);
  assert.equal(group.children.filter(n=>n.risk==='g').length,0,source+' falsely safe advertising method');
  for(const m of group.children.filter(n=>n.dest?.length))
    assert(m.details.includes('25.03.2026'),'FAS restrictions omitted '+source+'/'+m.id);
  assert(P.sourceNotice('adsell',group,group.children[0],{}).message.includes('31.12.2026'));
}
assert(P.publisherStatus('instagram').blocked && P.publisherStatus('instagram').risk==='r');
assert(!P.publisherStatus('vk').blocked);
assert(!P.publisherStatus('youtube').blocked && P.publisherStatus('youtube').risk==='r');
assert(P.publisherStatus('other').blocked);
assert(P.requiresPublisher('course',{id:'bloggers'},P.card('course','bloggers','c-bl-partner')),'Commission-based blogger route must check actual placement');
const course=D.start.course.flatMap(p=>p.children||[]);
assert.equal(course.length,41);
assert.equal(course.reduce((n,m)=>n+(m.dest?.length||0),0),53);
const lec=P.card('course','partners','c-pt-lecturer');
assert(lec.details.includes('ст. 91')&&lec.details.includes('Отсутствие диплома'));
assert(!lec.details.includes('Если преподавателей нанимаете вы и выдаёте документ'));
assert(P.card('course','vk','c-vk-post').details.includes('своём сообществе'));
assert(P.card('course','direct','c-dir-search').here.can.every(x=>x!=='16+ для видеокурса'));
assert(P.card('course','direct','c-dir-search').here.can.some(x=>x.includes('не ставить «16+» автоматически')));
assert(P.card('course','tg','c-tg-post').details.includes('не становится рекламой автоматически'));
assert(P.card('course','tg','c-tg-bot').details.includes('Stars с 2024 года'));
assert.equal(P.card('course','partners','c-pt-joint').risk,'y','Joint webinar cannot be unconditionally green');
const page=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(page.includes('src="promotion-audit.js"'));
for(const token of ['actual-blog-publisher','sourceNotice(S.goal','blogPublisherByGoal','requiresPublisher(S.goal'])
  assert(page.includes(token),'Missing live UI '+token);
assert(fs.readFileSync(path.join(root,'desktop-board.js'),'utf8').includes('data-route-blocked'), 'Desktop board lost visible legal block reason');
new vm.Script(page.split('<script>')[1].split('</script>')[0]);
console.log(JSON.stringify({status:'PASS',goals:8,methods:277,destinations:315,terminal:62,paidInfluencerChecks:6,adsellRestrictedMethods:16,courseMethods:41,courseEdges:53,approvedGoalsPreserved:true}));
