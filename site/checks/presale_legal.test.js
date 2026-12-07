/* Targeted legal regression tests for goal 2: not legal approval of real ads. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const base=__dirname+'/../',ctx={window:{}};
for(const file of ['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js']){
  vm.runInNewContext(fs.readFileSync(base+file,'utf8'),ctx,{filename:file});
}
const D=ctx.window.SCHEMA;
const bookBefore=JSON.stringify(D.start.book);
const bookGoalBefore=D.goals.find(x=>x.id==='book').legal_review_state;
vm.runInNewContext(fs.readFileSync(base+'presale-legal.js','utf8'),ctx,{filename:'presale-legal.js'});
vm.runInNewContext(fs.readFileSync(base+'presale-platforms.js','utf8'),ctx,{filename:'presale-platforms.js'});
vm.runInNewContext(fs.readFileSync(base+'presale-ui.js','utf8'),ctx,{filename:'presale-ui.js'});
const rows=D.start.presale.flatMap(p=>p.children||[]);
const get=(group,id)=>D.start.presale.find(x=>x.id===group)?.children?.find(x=>x.id===id);
assert.equal(D.start.presale.length,10);
assert.equal(rows.length,37,'No added or lost goal-2 methods');
assert.equal(rows.filter(x=>!!x.why&&!x.dest).length,8,'Terminals must stay terminals');
assert.equal(rows.reduce((n,c)=>n+(c.dest?.length||0),0),47,'Existing destinations must remain');
assert.equal(JSON.stringify(D.start.book),bookBefore,'Goal 1 must not change');
assert.equal(D.goals.find(x=>x.id==='book').legal_review_state,bookGoalBefore);
assert.equal(D.goals.find(x=>x.id==='presale').legal_review_state,'partial','Review remains incomplete');
assert.equal(get('bloggers','presale-bl-paid').risk,'y','Influencer without actual platform cannot be marked green');
assert(get('bloggers','presale-bl-paid').details.includes('URL'));
assert.equal(get('bloggers','presale-bl-banned').fines.length,0,'No automatic sanction for mixed scenario');
assert(get('vk','p-vk-early').details.includes('нельзя автоматически решать вопрос'),'Own-product post must not be automatic advertising');
assert(!get('vk','p-vk-early').details.includes('Реклама: маркировка'),'No blanket erid requirement for own post');
assert(get('list','p-wl-old').details.includes('если такое предварительное согласие было получено'),'Old contacts with proven consent not automatically prohibited');
assert(get('list','p-wl-mail').details.includes('email'),'Email route specifically assessed');
assert(get('list','p-wl-mail').details.includes('erid'),'Email erid exemption documented');
assert(get('tg','p-tg-bot').details.includes('Stars'),'Telegram bot in-app digital checkout clarified');
assert(get('direct','presale-dir-promise').details.includes('Не любая конкретная гарантия'),'Do not prohibit every guarantee');
assert(get('webinar','p-web-program').details.includes('юридического сопровождения'),'Contracts and refunds stay out of this skill');
assert(get('rutube','presale-rt-desc').risk==='y','Own content and advertising require a check');
const index=fs.readFileSync(base+'index.html','utf8');
const order=index.indexOf('src="presale-legal.js"');
assert(order>index.indexOf('src="p0-legal-review.js"'));
assert(order<index.indexOf('src="route-matrix.js"'));
assert(index.includes('v77 — проект правок интерфейса · основа v76, утверждена 07.12.2026') && index.includes('Конкретную рекламную кампанию необходимо проверить отдельно.') && index.includes('Конкретная кампания не проверена'),'Release label must distinguish accepted educational routes from actual campaign clearance');
assert.equal(get('rutube','presale-dzen-promo').risk,'y','Paid Dzen promotion needs format verification');
assert(get('youtube','presale-yt-desc').details.includes('Shorts'),'Shorts unclickable link caveat not present');
assert(get('youtube','presale-yt-blogger').details.includes('самой платформы'),'YouTube native paid-promotion disclosure missing');
assert(get('tiktok','presale-tt-video').details.includes('по содержанию') || get('tiktok','presale-tt-video').details.includes('Если конкретный материал'),'TikTok video must be classified case by case');
assert(!D.start.presale.find(x=>x.id==='tiktok').short.includes('не видят'),'Outdated blanket TikTok availability claim remains');
assert(get('bloggers','presale-bl-barter').details.includes('не гарантирован'),'Unrequested gift must not promise post');
assert(get('bloggers','presale-bl-partner').details.includes('нельзя автоматически'),'Invalid automatic tax agent conclusion remains');
assert(get('direct','presale-dir-search').details.includes('не означает'),'Ad click not automatically purchase');
const UI=ctx.window.PresaleUI;
assert(UI && typeof UI.create==='function','PresaleUI not loaded');
const ui=UI.create({D,S:{goal:'presale'},esc:x=>x,formNote:()=>'',fineRows:()=>''});
const count={transfer:0,signup:0,information:0,offer:0};
for(const m of rows.filter(x=>x.dest)){
 const kind=ui.kind(m);
 assert(Object.prototype.hasOwnProperty.call(count,kind),'Unknown kind '+kind+' for '+m.id);
 count[kind]++;
 for(const id of m.dest){
  const p=ui.destination(m,id);
  assert.equal(p.id,id,'Destination ID changed');
  assert(!p.details.includes('Чек «полный расчёт»'),'Contract claims must not enter presale outcome');
  assert(!p.short.includes('Деньги получены'),'Route must not imply payment');
  const origin=D.start.presale.find(p=>p.children?.some(c=>c.id===m.id));
  assert(origin,'Missing origin for '+m.id);
  const output=ui.out(m,p,origin);
  assert(output.includes(origin.name),'Final result lost platform '+origin.name);
  assert(output.includes('Условия выбранного способа'),'Final result lost method details');
  const summary=ui.summary(m,p,D.forms[0].name,origin);
  assert(summary.path.startsWith(origin.name+' → '),'Export lost source platform');
  assert(summary.blocks.some(b=>b[0].includes('Исходная площадка')),'Export lost platform legal context');
  assert(summary.legal && summary.legal.includes('юридическим заключением'),'Export renders undefined legal disclaimer');
  assert(output.includes('не ') || output.includes('не подтверждена'),'No nonpurchase/offer warning for '+m.id+'/'+id);
 }
}
assert.equal(Object.values(count).reduce((s,n)=>s+n,0),29,'Unexpected nonterminal method count');
assert.deepEqual(count,{transfer:5,signup:2,information:6,offer:16},'Presale outcome taxonomy diverged');
assert.equal(ui.kind(get('tg','presale-tg-move')),'transfer');
assert.equal(ui.kind(get('list','p-wl-form')),'signup');
assert.equal(ui.kind(get('youtube','presale-yt-expert')),'information');
assert.equal(ui.kind(get('direct','presale-dir-search')),'offer');
assert.equal(ui.kind(get('webinar','p-web-program')),'offer','Partly written course is being sold, not just informational');
assert(get('vk','p-vk-fake').why.some(x=>x.includes('ч. 3 ст. 5')),'Missing legal citation part');
assert(index.includes('id="product"')&&index.includes('value="site_access"'),'Approved hosted access vanished from main');
assert(index.includes('value="file"')&&index.includes('value="print"'),'Approved file/print options vanished');
assert(index.includes('presaleUI.out(link, p, platform)'),'Route outcomes not connected to UI with source platform');
assert(index.includes('presaleUI.summary(b, d, curForm().name, a)'),'Exported summaries do not include origin');
assert(index.indexOf('presale-platforms.js')>index.indexOf('presale-legal.js'));
assert(index.indexOf('presale-ui.js')>index.indexOf('presale-platforms.js'));

console.log('Presale port onto approved main: 10 platforms, 37 methods, 47 destinations, 8 terminals unchanged; source platform visible in outcome/export; corrected webinar offer and legal citation; goal1+site_access preserved.');
