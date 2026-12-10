'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../collaboration-v78.js'),'utf8'),ctx);const C=ctx.window.CollaborationV78;
const base={ad:'yes',pay:'fixed',profession:'other',image:'no',audience:'general',owner:'self',resource:'ok',material:'ok',consent:'yes',automatic:'no',checked:'yes',agent:'service',contractCheck:'ok',marking:'ok',levy:'ok',data:'ok',contactFormat:'direct',actualPlatform:'other',eventFormat:'onsite',printFormat:'paper',controlledSamples:'none',medPractice:'ok',systemCheck:'ok'};
const rows=[];const check=(name,s,p,o,v,want)=>{const r=C.inspect({path:[o,s,p],values:{...base,...v}},'ip');assert(r);assert.equal(r.severity,want,name+' '+JSON.stringify(r.blocks[0]));rows.push({name,severity:r.severity,expected:want});return r;};
// All seven proposed place families already represented in actualPlatform/site. No fabricated technical availability.
for(const [platform,expected] of [['vk',0],['tg',1],['youtube',1],['tiktok',1],['rutube',0],['zen',0],['instagram',3]]){
 check('A03 '+platform+' — функция не проверена','А03','system','ordinary',{actualPlatform:platform,systemCheck:'unknown'},platform==='instagram'?3:1);
 check('A03 '+platform+' — гипотетически подтверждённая функция','А03','system','ordinary',{actualPlatform:platform},expected);
}
check('Клуб/курс: функция неизвестна','А03','site','ordinary',{systemCheck:'unknown'},1);
check('Клуб/курс: гипотетически подтверждённая функция','А03','site','ordinary',{},0);
check('Функция недоступна','А03','system','ordinary',{actualPlatform:'vk',systemCheck:'fix'},2);
check('Фактическое место неизвестно','А03','system','ordinary',{actualPlatform:'unknown'},1);
check('Техническая доступность не отменяет запрет','А03','system','ordinary',{actualPlatform:'instagram'},3);
for(const p of ['stream','offline','proevent'])check('A01 мероприятие — нужен А04 '+p,'А01',p,'ordinary',{eventFormat:p==='stream'?'live':'onsite'},1);
check('A04 вебинар без формата','А04','stream','ordinary',{eventFormat:'unknown'},1);
check('A04 вебинар только очно — несовместимо','А04','stream','ordinary',{eventFormat:'onsite'},2);
check('A04 запись на запрещённом ресурсе','А04','stream','ordinary',{eventFormat:'record',actualPlatform:'instagram'},3);
check('A04 вебинар — гипотетически подтверждённые условия','А04','stream','ordinary',{eventFormat:'live',actualPlatform:'vk'},0);
check('Push — адресная проверка','А02','messenger','ordinary',{contactFormat:'push'},1);
check('Push — нет согласия','А02','messenger','ordinary',{contactFormat:'push',consent:'no'},2);
const r=check('Проверка срока учёта в итоге','А01','vk','ordinary',{},0);assert(r.blocks.some(([t,a])=>t.startsWith('Сроки учёта')&&a[0].includes('30 календарных')&&a[0].includes('авторских видеороликов')));
assert.equal(C.SCENARIOS.length,22);let count=0,aCount=0;for(const s of C.SCENARIOS)for(const o of C.OBJECTS)for(const p of C.destinations(s,o)){count++;if(s.group==='A')aCount++;}assert.equal(count,5058);assert.equal(aCount,486);
const a3=C.SCENARIOS.find(s=>s.id==='А03'),a4=C.SCENARIOS.find(s=>s.id==='А04');assert(C.fields(a3,base,C.OBJECTS[0],'system','ip').includes('systemCheck'));assert(C.fields(a4,base,C.OBJECTS[0],'stream','ip').includes('eventFormat'));assert(!C.fields(a4,base,C.OBJECTS[0],'offline','ip').includes('systemCheck'));
console.log(JSON.stringify({cases:rows.length,routes:count,groupA:aCount,rows},null,2));
