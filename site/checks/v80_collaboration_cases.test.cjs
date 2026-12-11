'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','collaboration-v78.js'),'utf8'),ctx);const C=ctx.window.CollaborationV78;
const base={ad:'yes',pay:'fixed',profession:'other',company:'ordinary',image:'no',audience:'general',owner:'self',resource:'ok',material:'ok',checked:'yes',agent:'service',rights:'yes',consent:'yes',automatic:'no',commitment:'no',data:'ok',contractCheck:'ok',marking:'ok',levy:'ok'};
const med={profession:'med',professionalContext:'yes',company:'device',exception:'none',referral:'no',conflict:'no',samples:'no'};
const pharm={...med,profession:'pharm'};
const cases=[
 ['Коляска: обычная рекламная услуга',['ordinary','А01','vk'],{},0],
 ['Незарегистрированная страница',['ordinary','А01','vk'],{resource:'unregistered'},3,/перечень РКН/],
 ['Не проверен ресурс',['ordinary','А01','site'],{resource:'unknown'},1],
 ['Реклама на запрещённом ресурсе через кабинет',['ordinary','Д02','system'],{resource:'blocked'},3],
 ['Изготовление ролика для сайта заказчика',['ordinary','В01','site'],{owner:'buyer',productionScope:'only',peopleData:'none',distributionPlan:'ok'},0,/не назначать эксперту обязанности распространителя автоматически/],
 ['Свой ресурс, но публикует заказчик',['ordinary','А01','site'],{owner:'buyer'},1],
 ['Смесь: отсутствуют обязательные сведения',['formula','А01','vk'],{material:'fix'},2],
 ['БАД: объект запрещён',['bad','А01','vk'],{material:'forbidden'},3],
 ['БАД: образ акушерки',['bad','Г02','site'],{owner:'buyer',image:'yes'},3],
 ['БАД: рекомендация пациентам, прикрытая исследованием',['bad','Б02','personal'],{...med,company:'bad',ad:'no',exception:'research',referral:'yes'},3,/П\. 2 ч\. 1 ст\. 74/],
 ['Лекарство: реальный исследовательский договор требует проверки',['otc','Б02','personal'],{...med,company:'pharma',ad:'no',exception:'research',referral:'yes'},1],
 ['Образцы БАД для пациенток без оплаты',['bad','А04','offline'],{...med,company:'bad',ad:'no',pay:'none',samples:'yes'},3,/П\. 3 ч\. 1 ст\. 74/],
 ['Временное личное тестирование изделия',['device','Ж02','none'],{...med,ad:'no',pay:'none',samples:'no'},1],
 ['Образцы изделий для населения: фармработник',['device','Ж02','none'],{...pharm,ad:'no',pay:'none',samples:'yes'},3,/П\. 2 ч\. 2 ст\. 74/],
 ['Фармработник: договор о предложении лекарства',['otc','Б02','personal'],{...pharm,company:'pharma',ad:'no',pay:'none',referral:'yes'},3,/П\. 3 ч\. 2 ст\. 74/],
 ['Фармработник: образцы БАД не подменять запретом для лекарств',['bad','Ж02','none'],{...pharm,company:'bad',ad:'no',pay:'none',samples:'yes'},1],
 ['Развлечения за счёт компании',['device','Ж03','none'],{...med,ad:'no',pay:'none',invite:'entertainment'},3],
 ['Профессиональная конференция',['device','Ж03','none'],{...med,ad:'no',pay:'none',invite:'professional'},1],
 ['Клиника: платное направление, конфликт',['medservice','Б02','personal'],{...med,company:'ordinary',ad:'no',pay:'result',conflict:'yes'},2,/Урегулировать конфликт интересов/],
 ['Клиника: конфликт не проверен',['medservice','Б02','personal'],{...med,company:'ordinary',ad:'no',pay:'result',conflict:'unknown'},1],
 ['Автоматический набор при наличии согласия',['ordinary','А02','sms'],{automatic:'yes'},2,/Даже согласие адресата/],
 ['Email: алгоритм не проверен',['ordinary','А02','mail'],{automatic:'unknown'},1],
 ['Рекламное личное сообщение без согласия',['ordinary','Б02','messenger'],{consent:'no'},2],
 ['Контакты беременных: нет основания передачи',['ordinary','Б03','form'],{ad:'no',data:'no'},2,/Не собирать и не передавать/],
 ['Подарок вне профконтекста: не автоматическое разрешение',['bad','Ж01','none'],{...med,company:'bad',ad:'no',pay:'none',professionalContext:'no'},1],
 ['НПД: обычная реклама за процент',['ordinary','Б01','vk'],{pay:'result',partnerCheck:'ok',dataFlow:'none',statusCheck:'ok'},0,null,'self'],
 ['НПД: агентирование',['ordinary','Б01','vk'],{pay:'result',agent:'agency'},2,null,'self'],
];
for(const [title,route,overrides,expected,pattern,form] of cases){const r=C.inspect({path:route,values:{...base,...overrides}},form||'ip');assert.equal(r.severity,expected,title+' '+JSON.stringify(r.blocks[0]));if(pattern)assert.match(JSON.stringify(r.blocks),pattern,title);}
assert.equal(C.inspect({path:['ordinary','А02','instagram'],values:base},'ip'),null,'incompatible route');
console.log('PASS v80: '+cases.length+' substantive cases + invalid route.');
