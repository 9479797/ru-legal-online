'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=dir=>{const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.resolve(dir,'collaboration-v78.js'),'utf8'),ctx);return ctx.window.CollaborationV78};
const base={"ad":"yes","pay":"fixed","profession":"other","company":"ordinary","image":"no","audience":"general","owner":"buyer","resource":"ok","material":"ok","checked":"yes","agent":"service","contractCheck":"ok","marking":"ok","useScope":"only","peopleData":"ordinary","distributionPlan":"ok","rights":"yes","licenseUse":"ok","appearanceCheck":"ok","personDataCheck":"ok","endorsementCheck":"ok","statusCheck":"ok","nonAdCheck":"ok","consent":"yes","automatic":"no","actualPlatform":"site","contactFormat":"direct","eventFormat":"onsite","printFormat":"paper","synthesisPermission":"ok","digitalData":"ok","digitalReview":"ok","healthCheck":"ok"};
const cases=[
  [
    "Лицензия на старый ролик",
    "Г01",
    "site",
    "ordinary",
    {},
    0
  ],
  [
    "Имя и фото в рекламе компании",
    "Г02",
    "site",
    "ordinary",
    {},
    0
  ],
  [
    "Цифровой образ: адресная проверка",
    "Г03",
    "site",
    "ordinary",
    {},
    0
  ],
  [
    "Лицензиару не назначается сбор автоматически",
    "Г01",
    "site",
    "ordinary",
    {
      "levy": "unknown"
    },
    0
  ],
  [
    "Неясен правообладатель",
    "Г01",
    "site",
    "ordinary",
    {
      "licenseUse": "unknown"
    },
    1
  ],
  [
    "Права прежнего продюсера не получены",
    "Г01",
    "site",
    "ordinary",
    {
      "licenseUse": "fix"
    },
    2
  ],
  [
    "Нет прав на исходник",
    "Г01",
    "site",
    "ordinary",
    {
      "rights": "no"
    },
    2
  ],
  [
    "Не проверен договор",
    "Г01",
    "site",
    "ordinary",
    {
      "contractCheck": "unknown"
    },
    1
  ],
  [
    "Не согласовано использование",
    "Г01",
    "site",
    "ordinary",
    {
      "distributionPlan": "fix"
    },
    2
  ],
  [
    "Не известен объём действий",
    "Г01",
    "site",
    "ordinary",
    {
      "useScope": "unknown"
    },
    1
  ],
  [
    "Только права, но эксперт размещает",
    "Г01",
    "site",
    "ordinary",
    {
      "owner": "self"
    },
    2
  ],
  [
    "Эксперт также размещает",
    "Г01",
    "site",
    "ordinary",
    {
      "useScope": "spread",
      "owner": "self",
      "levy": "ok"
    },
    1
  ],
  [
    "Организация размещения",
    "Г01",
    "site",
    "ordinary",
    {
      "useScope": "organize",
      "levy": "ok"
    },
    1
  ],
  [
    "НПД и агентирование",
    "Г01",
    "site",
    "ordinary",
    {
      "useScope": "organize",
      "agent": "agency",
      "levy": "ok"
    },
    2,
    "self"
  ],
  [
    "НПД: статус не проверен",
    "Г01",
    "site",
    "ordinary",
    {
      "statusCheck": "unknown"
    },
    1,
    "self"
  ],
  [
    "Нет согласования имени и фото",
    "Г02",
    "site",
    "ordinary",
    {
      "appearanceCheck": "fix"
    },
    2
  ],
  [
    "Данные не проверены",
    "Г02",
    "site",
    "ordinary",
    {
      "personDataCheck": "unknown"
    },
    1
  ],
  [
    "Незаконное распространение данных",
    "Г02",
    "site",
    "ordinary",
    {
      "personDataCheck": "no"
    },
    2
  ],
  [
    "Нет идентифицируемого образа",
    "Г02",
    "site",
    "ordinary",
    {
      "peopleData": "none"
    },
    1
  ],
  [
    "Сведения о здоровье не проверены",
    "Г02",
    "site",
    "ordinary",
    {
      "peopleData": "sensitive",
      "healthCheck": "unknown"
    },
    1
  ],
  [
    "Незаконное раскрытие тайны",
    "Г01",
    "site",
    "ordinary",
    {
      "peopleData": "sensitive",
      "healthCheck": "no"
    },
    2
  ],
  [
    "Искажённая рекомендация",
    "Г02",
    "site",
    "ordinary",
    {
      "endorsementCheck": "fix"
    },
    2
  ],
  [
    "Не проверены высказывания",
    "Г03",
    "site",
    "ordinary",
    {
      "endorsementCheck": "unknown"
    },
    1
  ],
  [
    "Разрешение на фото, не на синтез",
    "Г03",
    "site",
    "ordinary",
    {
      "synthesisPermission": "no"
    },
    2
  ],
  [
    "Не определены права на копию",
    "Г03",
    "site",
    "ordinary",
    {
      "synthesisPermission": "unknown"
    },
    1
  ],
  [
    "Неправомерная передача данных",
    "Г03",
    "site",
    "ordinary",
    {
      "digitalData": "fix"
    },
    2
  ],
  [
    "Не проверен сервис",
    "Г03",
    "site",
    "ordinary",
    {
      "digitalData": "unknown"
    },
    1
  ],
  [
    "Не проведена проверка ИИ",
    "Г03",
    "site",
    "ordinary",
    {
      "digitalReview": "unknown"
    },
    1
  ],
  [
    "Нет контроля высказываний",
    "Г03",
    "site",
    "ordinary",
    {
      "digitalReview": "fix"
    },
    2
  ],
  [
    "Instagram",
    "Г01",
    "instagram",
    "ordinary",
    {},
    3
  ],
  [
    "Instagram через третье лицо",
    "Г02",
    "third",
    "ordinary",
    {
      "actualPlatform": "instagram"
    },
    3
  ],
  [
    "Электронная упаковка на запрещённом ресурсе",
    "Г02",
    "pack",
    "ordinary",
    {
      "printFormat": "digital",
      "actualPlatform": "instagram"
    },
    3
  ],
  [
    "Страница не включена в перечень",
    "Г02",
    "vk",
    "ordinary",
    {
      "resource": "unregistered"
    },
    3
  ],
  [
    "Нет маркировки",
    "Г03",
    "site",
    "ordinary",
    {
      "marking": "fix"
    },
    2
  ],
  [
    "Печатная упаковка",
    "Г02",
    "pack",
    "ordinary",
    {},
    0
  ],
  [
    "Не установлен вид носителя",
    "Г02",
    "pack",
    "ordinary",
    {
      "printFormat": "unknown"
    },
    1
  ],
  [
    "Нерекламная упаковка",
    "Г02",
    "pack",
    "ordinary",
    {
      "ad": "no"
    },
    0
  ],
  [
    "Нерекламный характер не подтверждён",
    "Г02",
    "pack",
    "ordinary",
    {
      "ad": "no",
      "nonAdCheck": "unknown"
    },
    1
  ],
  [
    "Email без согласия",
    "Г01",
    "mail",
    "ordinary",
    {
      "consent": "no"
    },
    2
  ],
  [
    "SMS с автоматическим выбором номера",
    "Г02",
    "sms",
    "ordinary",
    {
      "automatic": "yes"
    },
    2
  ],
  [
    "Публичный канал, не личная рассылка",
    "Г02",
    "messenger",
    "ordinary",
    {
      "contactFormat": "public",
      "consent": "no"
    },
    0
  ],
  [
    "Скрытый YouTube",
    "Г03",
    "third",
    "ordinary",
    {
      "actualPlatform": "youtube"
    },
    1
  ],
  [
    "Внутренняя передача без рекламы",
    "Г01",
    "none",
    "ordinary",
    {
      "ad": "no",
      "peopleData": "none"
    },
    0
  ],
  [
    "Будущий рекламный носитель не установлен",
    "Г01",
    "none",
    "ordinary",
    {},
    1
  ],
  [
    "Медицинский образ в рекламе обычного товара",
    "Г03",
    "site",
    "ordinary",
    {
      "image": "yes"
    },
    3
  ],
  [
    "Медработник: оплачиваемая реклама БАД",
    "Г02",
    "site",
    "bad",
    {
      "profession": "med",
      "company": "bad",
      "professionalContext": "yes",
      "conflict": "no",
      "referral": "no",
      "medPractice": "ok",
      "recipient": "person",
      "exception": "none"
    },
    3
  ],
  [
    "Объект запрещено рекламировать",
    "Г01",
    "site",
    "ordinary",
    {
      "material": "forbidden"
    },
    3
  ],
  [
    "Нет проверки содержания",
    "Г02",
    "site",
    "ordinary",
    {
      "material": "unknown"
    },
    1
  ],
  [
    "НПД: бартер не проверен",
    "Г01",
    "site",
    "ordinary",
    {
      "pay": "barter"
    },
    1,
    "self"
  ],
  [
    "Профессиональный статус неизвестен",
    "Г03",
    "site",
    "ordinary",
    {
      "profession": "unknown"
    },
    1
  ],
  [
    "Внутреннее использование, договор не проверен",
    "Г01",
    "none",
    "ordinary",
    {
      "ad": "no",
      "contractCheck": "unknown"
    },
    1
  ],
  [
    "Рецептурное лекарство на общем сайте",
    "Г02",
    "site",
    "rx",
    {},
    3
  ]
];
const forms=["none","self","ipnpd","ip","ooo","ano"];
const med={"profession":"med","company":"bad","professionalContext":"yes","conflict":"no","referral":"no","medPractice":"ok","recipient":"person","exception":"none"};
const run=(C,Old,base,cases,forms,med)=>{
 const rows=[],failures=[],routes=[],severity=Array.from({length:6},()=>[0,0,0,0]);let calls=0,visible=0,comparison=0,total=0;
 const norm=x=>JSON.stringify(x).replaceAll(/v8[56]/g,'vXX');
 for(const [name,s,p,o,v,want,form='ip'] of cases){const values={...base,...v},r=C.inspect({path:[o,s,p],values},form),actual=r?.severity;rows.push({name,scenario:s,place:p,object:o,form,values,expected:want,actual,result:r?.blocks[0][1].join(' | ')});if(actual!==want)failures.push({name,want,actual,reason:r?.blocks[0]});}
 const sets=[{},{ad:'yes'},{ad:'no'},base,{...base,...med},{...base,material:'forbidden',rights:'no',synthesisPermission:'no'}];
 for(const s of C.SCENARIOS)for(const o of C.OBJECTS)for(const p of C.destinations(s,o)){total++;if(s.group==='D'){const codes=[];for(const form of forms){for(let i=0;i<sets.length;i++){const r=C.inspect({path:[o.id,s.id,p.id],values:sets[i]},form);if(!r||!Number.isInteger(r.severity))throw Error('invalid result');severity[i][r.severity]++;calls++;if(i===3)codes.push(r.severity);}
 const f=C.fields(s,base,o,p.id,form);if(!f.includes('licenseUse')||!f.includes('useScope')||!f.includes('checked')||(s.id==='Г03'&&!f.includes('digitalReview')))throw Error('field missing');visible++;}
 routes.push({id:o.id+'/'+s.id+'/'+p.id,scenario:s.id,object:o.id,objectName:o.name,place:p.id,placeName:p.name,codes:codes.join('/')});}
 else if(Old){for(const form of forms)for(const values of sets.slice(0,4)){const route={path:[o.id,s.id,p.id],values};if(norm(Old.inspect(route,form))!==norm(C.inspect(route,form))||JSON.stringify(Old.fields(s,values,o,p.id,form))!==JSON.stringify(C.fields(s,values,o,p.id,form)))throw Error('Regression '+route.path.join('/')+' '+form);comparison++;}}}
 if(severity.slice(0,3).some(x=>x[0]))throw Error('Positive incomplete');
 return {rows,failures,routes,calls,visible,severity,comparison,total};
};
const r=run(read(path.resolve(__dirname,'..')),process.argv[2]?read(process.argv[2]):null,base,cases,forms,med);if(r.failures.length||r.routes.length!==1026||r.total!==5382)throw Error(JSON.stringify(r.failures));console.log(JSON.stringify({cases:r.rows.length,routes:r.routes.length,total:r.total,calls:r.calls,visible:r.visible,comparison:r.comparison,severity:r.severity}));
