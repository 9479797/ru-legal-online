'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'..'),ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(dir,'collaboration-v78.js'),'utf8'),ctx);const C=ctx.window.CollaborationV78;
const old={ad:'yes',pay:'fixed',profession:'other',image:'no',audience:'general',owner:'self',resource:'ok',material:'ok',consent:'yes',automatic:'no',checked:'yes'};
const base={...old,systemCheck:'ok',agent:'service',contractCheck:'ok',marking:'ok',levy:'ok',data:'ok',contactFormat:'direct',actualPlatform:'other',eventFormat:'onsite',printFormat:'paper',controlledSamples:'none',medPractice:'ok'};
const probe=JSON.parse(fs.readFileSync(path.join(__dirname,'v82_audit_probes.json'),'utf8'));
let report=[];function check(id,v,form='ip'){const [s,o,p]=id.split('/');return C.inspect({path:[o,s,p],values:v},form);}
for(const p of probe){const v={...base,...p.over};if(p.id==='А03/ordinary/system')delete v.actualPlatform;if(p.name==='Не уточнён формат профильного мероприятия')delete v.eventFormat;if(p.name.startsWith('Реклама маркирована?'))delete v.marking;const r=check(p.id,v,p.form);report.push({name:p.name,expected:p.expected,actual:r.severity});assert.equal(r.severity,p.expected,p.name+' '+JSON.stringify(r.blocks[0]));}
const cases=[
 ['А01/ordinary/vk',{...old},1,'ip'],
 ['А01/ordinary/vk',{...base,material:'unknown'},1,'ip'],
 ['А01/ordinary/vk',{...base,material:'fix'},2,'ip'],
 ['А01/ordinary/vk',{...base,marking:'unknown'},1,'ip'],
 ['А01/ordinary/vk',{...base,marking:'fix'},2,'ip'],
 ['А01/ordinary/vk',{...base,levy:'unknown'},1,'ip'],
 ['А01/ordinary/vk',{...base,levy:'fix'},2,'ip'],
 ['А01/ordinary/vk',{...base,levy:'na'},1,'ip'],
 ['А01/ordinary/vk',{...base,levy:'na',pay:'none'},0,'ip'],
 ['А01/ordinary/vk',{...base,levy:'na',levyBasis:'chain'},0,'ip'],
 ['А01/ordinary/vk',{...base,levy:'na',levyBasis:'unknown'},1,'ip'],
 ['А01/ordinary/vk',{...base,contractCheck:'fix'},2,'ip'],
 ['А01/ordinary/vk',{...base,agent:'unknown'},1,'ip'],
 ['А01/ordinary/vk',{...base,pay:'barter',tax:'unknown'},1,'self'],
 ['А01/ordinary/vk',{...base,pay:'mixed',tax:'fix'},2,'ipnpd'],
 ['А02/ordinary/messenger',{...base,contactFormat:'unknown'},1,'ip'],
 ['А02/ordinary/messenger',{...base,contactFormat:'public'},1,'ip'],
 ['А02/ordinary/messenger',{...base,actualPlatform:'instagram'},3,'ip'],
 ['А02/ordinary/mail',{...base,data:'unknown'},1,'ip'],
 ['А02/ordinary/sms',{...base,data:'no'},2,'ip'],
 ['А03/ordinary/system',{...base,actualPlatform:'unknown'},1,'ip'],
 ['А03/ordinary/system',{...base,actualPlatform:'instagram'},3,'ip'],
 ['А03/ordinary/system',{...base,actualPlatform:'vk'},0,'ip'],
 ['А04/ordinary/proevent',{...base,eventFormat:'unknown'},1,'ip'],
 ['А04/ordinary/offline',{...base,eventFormat:'both',actualPlatform:'instagram'},3,'ip'],
 ['А04/ordinary/offline',{...base,eventFormat:'both',marking:'unknown'},1,'ip'],
 ['А01/ordinary/proprint',{...base,printFormat:'digital',actualPlatform:'instagram'},3,'ip'],
 ['А04/rx/proevent',{...base,controlledSamples:'controlled'},3,'ip'],
 ['А04/otc/offline',{...base,controlledSamples:'unknown'},1,'ip'],
 ['А04/otc/offline',{...base,controlledSamples:'none'},0,'ip'],
 ['А01/bad/vk',{...base,profession:'med',company:'bad',professionalContext:'yes',conflict:'no',exception:'none',referral:'no',recipient:'person'},3,'ooo'],
 ['А01/bad/vk',{...base,profession:'med',company:'bad',professionalContext:'yes',conflict:'no',exception:'none',referral:'no',recipient:'organization'},1,'ooo'],
 ['А01/bad/vk',{...base,profession:'med',company:'bad',professionalContext:'yes',conflict:'no',exception:'none',referral:'yes',recipient:'organization',ad:'no'},3,'ooo'],
];
for(const [id,v,want,form] of cases)assert.equal(check(id,v,form).severity,want,id+' '+JSON.stringify(v)+' '+JSON.stringify(check(id,v,form).blocks[0]));
let routes=0,probes=0;const severity={empty:[0,0,0,0],old:[0,0,0,0],full:[0,0,0,0]};let visibility=0;
for(const s of C.SCENARIOS.filter(x=>x.group==='A'))for(const o of C.OBJECTS)for(const p of C.destinations(s,o)){
 routes++;for(const form of ['none','self','ipnpd','ip','ooo','ano']){
  const id=[s.id,o.id,p.id].join('/');for(const [name,v] of [['empty',{}],['old',old],['full',base]]){const r=check(id,v,form);assert(r);severity[name][r.severity]++;probes++;if(name!=='full')assert(r.severity>0,'unconfirmed '+id+' '+form+' '+name);}
  const f=C.fields(s,base,o,p.id,form);assert(f.includes('material'));assert(f.includes('contractCheck'));if(p.id==='system')assert(f.includes('actualPlatform'));if(s.id==='А02')assert(f.includes('data'));visibility++;
 }
}
assert.equal(routes,486);console.log(JSON.stringify({priorProbes:report.length,newCases:cases.length,routes,probes,visibility,severity,report},null,2));
