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
assert(index.includes('Рабочая v20.8'),'Draft must not impersonate approved v20.7');
console.log('Presale legal draft: 10 platforms, 37 methods, 47 destinations, 8 terminals unchanged; goal1 unmodified, 14 targeted legal assertions pass.');
