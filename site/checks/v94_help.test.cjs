'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),before=process.argv[2];
function load(dir,help=false){const x={window:{}};if(help)vm.runInNewContext(fs.readFileSync(path.join(dir,'collaboration-help-v94.js'),'utf8'),x);vm.runInNewContext(fs.readFileSync(path.join(dir,'collaboration-v78.js'),'utf8'),x);return x.window;}
const win=load(root,true),C=win.CollaborationV78,H=win.CollaborationHelpV94;
const O=before?load(before).CollaborationV78:null;
const plain=x=>JSON.stringify(x),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
assert.equal(C.SCENARIOS.length,22);assert.equal(C.OBJECTS.length,18);assert.equal(C.GROUPS.length,7);assert.equal(Object.keys(H.P).length,23);assert.equal(Object.keys(H.S).length,22);assert.equal(Object.keys(H.O).length,18);
if(O){assert.equal(plain(C.OBJECTS),plain(O.OBJECTS));assert.equal(plain(C.SCENARIOS),plain(O.SCENARIOS));assert.equal(plain(C.GROUPS),plain(O.GROUPS));}
const forms=['none','self','ipnpd','ip','ooo','ano'];
const data=fs.readFileSync(path.join(root,'checks/v91_medical_consistency.test.cjs'),'utf8');const fixture=JSON.parse(data.match(/const \{base,cases,priorCases,forms,med\}=(\{[^\n]+\});/)[1]);
const {base,med,cases,priorCases}=fixture;
const counts={g:0,y:0,r:0},scenarios={g:0,y:0,r:0};let places=0,dialogs=0,comparisons=0;
for(const o of C.OBJECTS)for(const more of [true,false]){const data=H.objectSections(o,'ip',more);assert(data.items.length>=4);assert(data.sources.length>=4);assert(H.html({o,more,form:'ip'},esc).includes(o.name));dialogs++;}
for(const o of C.OBJECTS)for(const s of C.SCENARIOS){const sc=H.scenarioCard(s,o);scenarios[sc.risk]++;for(const more of [true,false]){const data=H.sections({s,o,more,form:'ip'});assert(data.items.length>=5);assert(data.sources.length>=3);dialogs++;}
 for(const p of C.destinations(s,o)){places++;const card=H.placeCard(p,s,o);assert.equal(card.id,p.id);assert.equal(card.name,p.name);counts[card.risk]++;
  for(const more of [true,false]){const data=H.sections({s,o,p,more,form:'ip'});assert(data&&data.items.length>=5);assert(data.items[0].text.includes(o.name)&&data.items[0].text.includes(p.name));assert(data.sources.every(x=>x[1].startsWith('https://')));assert(!H.html({s,o,p,more,form:'ip'},esc).includes('Используйте общий справочник'));dialogs++;}
  if(p.id==='instagram')assert.equal(card.risk,'r');
  if(O){assert.equal(plain(C.destinations(s,o)),plain(O.destinations(O.SCENARIOS.find(x=>x.id===s.id),O.OBJECTS.find(x=>x.id===o.id))));for(const form of forms)for(const values of [{},{ad:'yes'},base,{...base,...med,referral:'yes',medTarget:'bad'},{...base,ad:'social'}]){const rt={path:[o.id,s.id,p.id],values};assert.equal(C.inspect(rt,form).severity,O.inspect(rt,form).severity);assert.equal(plain(C.fields(s,values,o,p.id,form)),plain(O.fields(s,values,o,p.id,form)));comparisons++;}}
 }}
assert.equal(places,5922);assert(counts.g>0&&counts.y>0&&counts.r>0);
const s=C.SCENARIOS.find(x=>x.id==='А01'),o=C.OBJECTS.find(x=>x.id==='ordinary'),p=C.destinations(s,o).find(x=>x.id==='instagram');const liability=H.html({s,o,p,form:'ip',more:false},esc);assert(liability.includes('ч. 1 ст. 14.3')&&liability.includes('4 000–20 000')&&liability.includes('100 000–500 000')&&liability.includes('рекламопроизводителя'));assert(!liability.includes('30 000–100 000'));
assert.equal(H.risk(C.SCENARIOS.find(x=>x.id==='Д02'),o,'site'),'g');assert.equal(H.risk(C.SCENARIOS.find(x=>x.id==='А02'),o,'mail'),'g');const gp=C.destinations(s,o).find(x=>x.id==='vk');assert.equal(H.risk(s,o,gp.id),'g');assert.equal(H.risk(s,C.OBJECTS.find(x=>x.id==='rx'),'site'),'r');assert.equal(H.risk(s,o,'tg'),'y');
const off=C.SCENARIOS.find(x=>x.id==='А04'),event=C.destinations(off,o).find(x=>x.id==='offline');assert(!H.sections({s:off,o,p:event,more:false,form:'ip'}).items.some(x=>x.table?.some(t=>t[1].includes('ч. 16'))));
let legal=0;for(const [name,s,p,o,v,want,form='ip'] of [...cases,...priorCases]){assert.equal(C.inspect({path:[o,s,p],values:{...base,...v}},form).severity,want,name);legal++;}
console.log(JSON.stringify({groups:C.GROUPS.length,scenarios:C.SCENARIOS.length,objects:C.OBJECTS.length,places,counts,scenarioCardCounts:scenarios,dialogs,comparisons,legal},null,2));
