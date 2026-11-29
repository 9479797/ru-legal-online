/* Draft legal review goal 4, 29.11.2026 — route integrity and nuanced advertising rules. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const common=['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js','presale-legal.js','presale-platforms.js','promotion-audit.js'];
function load(withMarathon){const c={window:{}};for(const filename of common.concat(withMarathon?['marathon-legal.js']:[]))vm.runInNewContext(fs.readFileSync(path.join(root,filename),'utf8'),c,{filename});return c.window;}
const pre=load(false),post=load(true),B=pre.SCHEMA,D=post.SCHEMA,P=post.PromotionAudit;
for(const g of ['book','presale','course','club','doula','consult','event','adsell','partner']){
  assert.equal(JSON.stringify(B.start[g]),JSON.stringify(D.start[g]),'Unexpected changes to goal '+g);
}
const all=Object.entries(D.start).filter(([id])=>['course','marathon','club','doula','consult','event','adsell','partner'].includes(id))
  .flatMap(([id,platforms])=>platforms.flatMap(p=>p.children.map(m=>({goal:id,p:p.id,m}))));
assert.equal(all.length,277);
assert.equal(all.reduce((n,x)=>n+(x.m.dest?.length||0),0),315);
assert.equal(all.filter(x=>!x.m.dest?.length).length,62);
const platforms=D.start.marathon,methods=platforms.flatMap(p=>p.children);
assert.equal(methods.length,35);assert.equal(platforms.length,9);
assert.equal(methods.reduce((n,x)=>n+(x.dest?.length||0),0),31);
assert.equal(methods.filter(x=>!x.dest?.length).length,8);
const method=(p,id)=>platforms.find(x=>x.id===p)?.children?.find(x=>x.id===id);
assert.equal(method('vk','m-vk-post').risk,'y');
assert(method('vk','m-vk-post').details.includes('ссылка сами по себе недостаточны'));
assert(method('tg','m-tg-post').details.includes('содержанию'));
assert(method('vk','m-vk-prize').details.includes('необходимо приобрести товар'));
assert(method('vk','m-vk-prize').details.includes('источник информации'));
assert(method('vk','m-vk-result').details.includes('не любое достоверное упоминание темы здоровья'));
assert(method('tg','m-tg-chat').details.includes('письменное согласие'));
assert(method('tg','m-tg-chat').details.includes('исключение'));
assert(method('free','m-free-reg').details.includes('две обязательные галочки'));
assert.equal(method('free','m-free-reg').name,'Регистрация и выбор рекламной рассылки');
assert(method('rutube','marathon-rt-desc').details.includes('ссылка на оплату'));
assert(method('bloggers','marathon-bl-barter').details.includes('подарен'));
assert(method('bloggers','marathon-bl-partner').details.includes('налоговым агентом'));
assert(method('tiktok','marathon-tt-vpn').details.includes('не всякое упоминание VPN'));
for(const id of ['marathon-bl-paid','marathon-bl-barter','marathon-bl-partner']){
  assert(P.requiresPublisher('marathon',{id:'bloggers'},method('bloggers',id)),'Missing publisher check for '+id);
}
assert(P.publisherStatus('instagram').blocked);
assert(P.sourceNotice('marathon',{id:'bloggers'},method('bloggers','marathon-bl-barter'),{goal:'marathon',blogPublisherByGoal:{marathon:'instagram'}}).blocked,'Instagram barter must be blocked');
assert(D.start.marathon.find(x=>x.id==='vk').details.includes('не автоматически реклама'));
assert(D.start.marathon.find(x=>x.id==='tg').details.includes('ограничения ресурса'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(html.includes('<script src="promotion-audit.js"></script>\n<script src="marathon-legal.js"></script>'));
assert.equal(post.MarathonLegal.fixed.length,19);
assert.equal(method('tg','marathon-tg-move').risk,'y');
assert(method('tg','marathon-tg-move').here.cannot.every(x=>!x.includes('Советовать подписчикам VPN')),'Unconditional VPN speech ban remains');
assert(method('youtube','marathon-yt-blogger').here.cannot.every(x=>!x.includes('Договор с выходом после')),'Future contract blanket ban remains');
assert(method('youtube','marathon-yt-blogger').details.includes('31.12.2026'),'YouTube transition recheck lost');
assert(method('youtube','marathon-yt-desc').here.can.some(x=>x.includes('информационном')),'Own-content qualification missing in YouTube video');
assert.equal(method('youtube','marathon-yt-move').risk,'y');
assert.equal(method('tiktok','marathon-tt-move').risk,'y');
assert(method('tiktok','marathon-tt-video').here.cannot.some(x=>x.includes('единственным критерием')),'TikTok ad status must be contextual');
assert(method('tiktok','marathon-tt-tg').here.cannot.some(x=>x.includes('автоматически рекламой')),'Neutral VPN mention must be distinguished');
const approval=JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8'));
assert.equal(approval.goal3_approved,true,'Approved goal #3 lost');
assert.equal(approval.goal4_approved,false,'Goal #4 prematurely approved');
assert(html.includes('Учебные маршруты цели № 3 утверждены'),'Goal #3 notice lost');
console.log(JSON.stringify({status:'PASS',goal:'marathon',methods:35,edges:31,terminals:8,allMethods:277,allEdges:315,allTerminals:62,otherGoalsUntouched:9,reviewedCorrections:post.MarathonLegal.fixed.length}));
