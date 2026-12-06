const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',c={window:{}};
const page=fs.readFileSync(root+'index.html','utf8');
for(const f of page.matchAll(/<script src="([^"]+)"/g))vm.runInNewContext(fs.readFileSync(root+f[1],'utf8'),c);
const d=c.window.SCHEMA,before=JSON.stringify(d),nodes=Object.values(d.start).flatMap(ps=>ps.flatMap(p=>p.children||[]));
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
c.esc=esc;c.list=xs=>'<ul>'+xs.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
vm.runInNewContext(page.slice(page.indexOf('function cardDetails('),page.indexOf('\nfunction cardLiability')),c);
let editorial=0,v43=0;
for(const n of nodes){
 const g=n.guide,r=c.window.Goal1V43?.methods[n.v43Method];
 const h=!r&&n.instagramInfo&&g?Object.assign({editorial:true},g):c.window.CardHelp.get(n);
 assert(h.explanation&&h.examples.length===2,n.id);
 const html=c.cardDetails(n);assert(!html.includes('undefined'),n.id);assert(html.includes(esc(h.explanation)),n.id+' explanation');
 if(!h.editorial||r)assert(html.includes(esc(n.details||'')),n.id+' details');
 if(h.editorial)editorial++;
 for(const x of h.examples){assert(html.includes(esc(x.label)),n.id+' label');assert(html.includes(esc(x.text)),n.id+' example');for(const line of String(x.why||'').split('\n').filter(Boolean)){const proof=r&&line.startsWith('Проверка: ')&&(n.here?.can||n.can||[]).includes(line.slice(10))?line.slice(10):r&&line.startsWith('Риск: ')&&line.slice(6)===r.riskText?line.slice(6):line;assert(html.includes(esc(proof)),n.id+' example reasoning');}}
 for(const x of [...(n.here?.can||n.can||[]),...(n.here?.cannot||n.cannot||n.why||[])])assert(html.includes(esc(x)),n.id+' checklist');
 for(const source of h.links||[])assert(html.includes(esc(source.url)),n.id+' source');
 if(r){v43++;for(const x of [r.riskText,r.note,r.action,r.tech])if(x)assert(html.includes(esc(x)),n.id+' legal/technical note');}
}
assert.equal(v43,86);assert.equal(JSON.stringify(d),before,'Help must not mutate legal data');
assert(!page.includes('data-guide='),'One explanation button per card');assert(!page.includes('function openGuide('),'No obsolete separate dialog');
console.log(`Unified help: ${nodes.length} methods, ${editorial} editorial, ${v43} v43 legal/technical blocks; effective explanations, both examples, checks and sources preserved.`);
// The v43 landing overlay is confined to the book goal.
c.S={goal:'course',product:'material',format:'file'};c.chain=()=>[{id:'vk'},{id:'c-vk-post'}];
vm.runInNewContext(page.slice(page.indexOf('const landingReview ='),page.indexOf('/* Итог пути.')),c);
assert.equal(vm.runInNewContext("landingReview({id:'csite'})",c),c.window.LandingReview.render('course','csite',esc,{product:'material',format:'file'}));
