'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=dir=>{const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.resolve(dir,'collaboration-v78.js'),'utf8'),ctx);return ctx.window.CollaborationV78};
const base={"ad":"yes","pay":"fixed","profession":"other","company":"ordinary","image":"no","audience":"general","owner":"buyer","resource":"ok","material":"ok","checked":"yes","agent":"service","contractCheck":"ok","marking":"ok","agencyScope":"manage","chainCheck":"ok","budgetCheck":"ok","foreignContract":"domestic","foreignCheck":"ok","levy":"ok","levyBasis":"chain","levyModel":"direct","levyProof":"ok","networkCheck":"ok","systemCheck":"ok","dataFlow":"none","statusCheck":"ok","nonAdCheck":"ok","consent":"yes","automatic":"no","actualPlatform":"site","contactFormat":"direct","eventFormat":"onsite","printFormat":"paper"};
const cases=[
  [
    "Подбор блогеров: собственная услуга и прямой договор",
    "Д01",
    "site",
    "ordinary",
    {},
    0
  ],
  [
    "Ведение кабинета заказчика",
    "Д02",
    "system",
    "ordinary",
    {},
    0
  ],
  [
    "Партнёрская сеть с проверенными участниками",
    "Д03",
    "site",
    "ordinary",
    {},
    0
  ],
  [
    "Неизвестны полномочия",
    "Д01",
    "site",
    "ordinary",
    {
      "agent": "unknown"
    },
    1
  ],
  [
    "Нет проверки цепочки",
    "Д01",
    "site",
    "ordinary",
    {
      "chainCheck": "unknown"
    },
    1
  ],
  [
    "Не согласованы участники",
    "Д03",
    "site",
    "ordinary",
    {
      "chainCheck": "fix"
    },
    2
  ],
  [
    "Нет разграничения бюджета и дохода",
    "Д02",
    "system",
    "ordinary",
    {
      "budgetCheck": "fix"
    },
    2
  ],
  [
    "Нет подтверждения бюджета",
    "Д01",
    "site",
    "ordinary",
    {
      "budgetCheck": "unknown"
    },
    1
  ],
  [
    "Агентская цепочка с распределением",
    "Д01",
    "site",
    "ordinary",
    {
      "agent": "agency",
      "levyModel": "agentSplit"
    },
    0
  ],
  [
    "Прямой агент уплачивает весь сбор",
    "Д01",
    "site",
    "ordinary",
    {
      "agent": "agency",
      "levyModel": "agentFull"
    },
    0
  ],
  [
    "Агентская модель против собственной услуги",
    "Д01",
    "site",
    "ordinary",
    {
      "levyModel": "agentSplit"
    },
    2
  ],
  [
    "НПД и агентирование",
    "Д01",
    "site",
    "ordinary",
    {
      "agent": "agency",
      "levyModel": "agentSplit"
    },
    2,
    "self"
  ],
  [
    "НПД и самостоятельная услуга",
    "Д02",
    "system",
    "ordinary",
    {},
    0,
    "self"
  ],
  [
    "НПД: статус не проверен",
    "Д02",
    "system",
    "ordinary",
    {
      "statusCheck": "unknown"
    },
    1,
    "self"
  ],
  [
    "НПД: натуральное вознаграждение",
    "Д01",
    "site",
    "ordinary",
    {
      "pay": "barter"
    },
    1,
    "self"
  ],
  [
    "НПД: ошибочный учёт бартера",
    "Д01",
    "site",
    "ordinary",
    {
      "pay": "barter",
      "tax": "fix"
    },
    2,
    "self"
  ],
  [
    "Отсутствие повторного начисления подтверждено",
    "Д01",
    "site",
    "ordinary",
    {
      "levy": "na",
      "levyModel": "downstream",
      "levyBasis": "chain"
    },
    0
  ],
  [
    "Отдельная услуга без облагаемого дохода подтверждена",
    "Д02",
    "system",
    "ordinary",
    {
      "levy": "na",
      "levyModel": "separate",
      "levyBasis": "separate"
    },
    0
  ],
  [
    "Неверное основание отсутствия начисления",
    "Д02",
    "system",
    "ordinary",
    {
      "levy": "na",
      "levyModel": "separate",
      "levyBasis": "chain"
    },
    2
  ],
  [
    "Законное исключение подтверждено",
    "Д01",
    "site",
    "ordinary",
    {
      "levy": "na",
      "levyModel": "exempt",
      "levyBasis": "chain"
    },
    0
  ],
  [
    "Нет модели отчислений",
    "Д01",
    "site",
    "ordinary",
    {
      "levyModel": "unknown"
    },
    1
  ],
  [
    "Агент заявляет отсутствие сбора",
    "Д01",
    "site",
    "ordinary",
    {
      "agent": "agency",
      "levyModel": "agentSplit",
      "levy": "na"
    },
    2
  ],
  [
    "Расчёт и документы не подтверждены",
    "Д01",
    "site",
    "ordinary",
    {
      "levyProof": "unknown"
    },
    1
  ],
  [
    "ЕРИР и первичные документы расходятся",
    "Д03",
    "site",
    "ordinary",
    {
      "levyProof": "fix"
    },
    2
  ],
  [
    "Прямой договор российского РД с иностранцем",
    "Д02",
    "system",
    "ordinary",
    {
      "foreignContract": "rfForeign"
    },
    0
  ],
  [
    "Иностранный договор без проверки удержания",
    "Д02",
    "system",
    "ordinary",
    {
      "foreignContract": "rfForeign",
      "foreignCheck": "unknown"
    },
    1
  ],
  [
    "Не обеспечено удержание при иностранном договоре",
    "Д02",
    "system",
    "ordinary",
    {
      "foreignContract": "rfForeign",
      "foreignCheck": "fix"
    },
    2
  ],
  [
    "Не установлены иностранные звенья",
    "Д02",
    "system",
    "ordinary",
    {
      "foreignContract": "unknown"
    },
    1
  ],
  [
    "Иная иностранная цепочка требует адресной проверки",
    "Д01",
    "third",
    "ordinary",
    {
      "foreignContract": "otherForeign",
      "foreignCheck": "unknown"
    },
    1
  ],
  [
    "Только консультация, без размещения",
    "Д02",
    "none",
    "ordinary",
    {
      "agencyScope": "advice",
      "ad": "no"
    },
    0
  ],
  [
    "Консультация, но выбрана рекламная публикация",
    "Д02",
    "site",
    "ordinary",
    {
      "agencyScope": "advice"
    },
    2
  ],
  [
    "Организация рекламы без места показа",
    "Д01",
    "none",
    "ordinary",
    {},
    1
  ],
  [
    "Проект сам размещает — нужен второй сценарий",
    "Д01",
    "site",
    "ordinary",
    {
      "agencyScope": "spread",
      "owner": "self"
    },
    1
  ],
  [
    "Противоречие роли распространителя",
    "Д02",
    "site",
    "ordinary",
    {
      "owner": "self"
    },
    2
  ],
  [
    "Неизвестен характер действий",
    "Д02",
    "site",
    "ordinary",
    {
      "agencyScope": "unknown"
    },
    1
  ],
  [
    "Не подтверждён нерекламный характер",
    "Д02",
    "none",
    "ordinary",
    {
      "agencyScope": "advice",
      "ad": "no",
      "nonAdCheck": "unknown"
    },
    1
  ],
  [
    "Нет контроля партнёров",
    "Д03",
    "site",
    "ordinary",
    {
      "networkCheck": "fix"
    },
    2
  ],
  [
    "Партнёрская сеть не проверена",
    "Д03",
    "site",
    "ordinary",
    {
      "networkCheck": "unknown"
    },
    1
  ],
  [
    "Не проверен кабинет",
    "Д02",
    "system",
    "ordinary",
    {
      "systemCheck": "unknown"
    },
    1
  ],
  [
    "Нет доступа и контроля рекламного кабинета",
    "Д02",
    "system",
    "ordinary",
    {
      "systemCheck": "fix"
    },
    2
  ],
  [
    "Реальная площадка не указана",
    "Д02",
    "system",
    "ordinary",
    {
      "actualPlatform": "unknown"
    },
    1
  ],
  [
    "Скрытое размещение в Instagram",
    "Д02",
    "system",
    "ordinary",
    {
      "actualPlatform": "instagram"
    },
    3
  ],
  [
    "Запрещённая страница блогера",
    "Д01",
    "vk",
    "ordinary",
    {
      "resource": "unregistered"
    },
    3
  ],
  [
    "Не согласован erid и отчётность",
    "Д03",
    "site",
    "ordinary",
    {
      "marking": "fix"
    },
    2
  ],
  [
    "Email без предварительного согласия",
    "Д03",
    "mail",
    "ordinary",
    {
      "consent": "no"
    },
    2
  ],
  [
    "SMS с автодозвоном",
    "Д03",
    "sms",
    "ordinary",
    {
      "automatic": "yes"
    },
    2
  ],
  [
    "Публичный канал, не личная рассылка",
    "Д01",
    "messenger",
    "ordinary",
    {
      "contactFormat": "public",
      "consent": "no"
    },
    0
  ],
  [
    "Обработка данных по поручению проверена",
    "Д02",
    "system",
    "ordinary",
    {
      "dataFlow": "processor",
      "dataScope": "ordinary",
      "dataPurpose": "no",
      "data": "ok"
    },
    0
  ],
  [
    "Не определены данные",
    "Д02",
    "system",
    "ordinary",
    {
      "dataFlow": "unknown"
    },
    1
  ],
  [
    "Передача контактов без основания",
    "Д03",
    "site",
    "ordinary",
    {
      "dataFlow": "transfer",
      "dataScope": "ordinary",
      "dataPurpose": "no",
      "data": "no"
    },
    2
  ],
  [
    "Данные о здоровье не проверены",
    "Д02",
    "site",
    "ordinary",
    {
      "dataFlow": "processor",
      "dataScope": "sensitive",
      "dataPurpose": "no",
      "data": "ok",
      "healthCheck": "unknown"
    },
    1
  ],
  [
    "Прямое продвижение без согласия на ПД",
    "Д03",
    "mail",
    "ordinary",
    {
      "dataFlow": "processor",
      "dataScope": "ordinary",
      "dataPurpose": "yes",
      "data": "ok",
      "marketingDataConsent": "no"
    },
    2
  ],
  [
    "Согласия для прямых контактов проверены",
    "Д03",
    "mail",
    "ordinary",
    {
      "dataFlow": "processor",
      "dataScope": "ordinary",
      "dataPurpose": "yes",
      "data": "ok",
      "marketingDataConsent": "yes"
    },
    0
  ],
  [
    "Медицинский образ в рекламе обычного товара",
    "Д01",
    "site",
    "ordinary",
    {
      "image": "yes"
    },
    3
  ],
  [
    "Медработник: оплачиваемая реклама БАД",
    "Д03",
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
    "Рецептурные лекарства на общем сайте",
    "Д02",
    "site",
    "rx",
    {},
    3
  ],
  [
    "Запрещённый объект",
    "Д01",
    "site",
    "ordinary",
    {
      "material": "forbidden"
    },
    3
  ],
  [
    "Нарушения креатива",
    "Д03",
    "site",
    "ordinary",
    {
      "material": "fix"
    },
    2
  ],
  [
    "Недостаточно данных о креативе",
    "Д02",
    "site",
    "ordinary",
    {
      "material": "unknown"
    },
    1
  ],
  [
    "Печатное размещение: офлайн",
    "Д01",
    "pack",
    "ordinary",
    {},
    0
  ],
  [
    "Электронная версия на запрещённом ресурсе",
    "Д01",
    "pack",
    "ordinary",
    {
      "printFormat": "digital",
      "actualPlatform": "instagram"
    },
    3
  ],
  [
    "Реклама на YouTube требует адресной сверки",
    "Д02",
    "system",
    "ordinary",
    {
      "actualPlatform": "youtube"
    },
    1
  ]
];
const forms=["none","self","ipnpd","ip","ooo","ano"];
const med={"profession":"med","company":"bad","professionalContext":"yes","conflict":"no","referral":"no","medPractice":"ok","recipient":"person","exception":"none"};
const run=(C,Old,base,cases,forms,med)=>{
 const rows=[],failures=[],routes=[],severity=Array.from({length:6},()=>[0,0,0,0]);let calls=0,visible=0,comparison=0,total=0;
 const norm=x=>JSON.stringify(x).replaceAll(/v8[67]/g,'vXX');
 for(const [name,s,p,o,v,want,form='ip'] of cases){const values={...base,...v},r=C.inspect({path:[o,s,p],values},form),actual=r?.severity;rows.push({name,scenario:s,place:p,object:o,form,values,expected:want,actual,result:r?.blocks[0][1].join(' | ')});if(actual!==want)failures.push({name,want,actual,reason:r?.blocks[0]});}
 const sets=[{},{ad:'yes'},{ad:'no'},base,{...base,...med},{...base,material:'forbidden',chainCheck:'fix',levyProof:'fix'}];
 for(const s of C.SCENARIOS)for(const o of C.OBJECTS)for(const p of C.destinations(s,o)){total++;if(s.group==='E'){const codes=[];for(const form of forms){for(let i=0;i<sets.length;i++){const r=C.inspect({path:[o.id,s.id,p.id],values:sets[i]},form);if(!r||!Number.isInteger(r.severity)||r.severity<0||r.severity>3)throw Error('invalid result');severity[i][r.severity]++;calls++;if(i===3)codes.push(r.severity);}
 const f=C.fields(s,base,o,p.id,form);if(!f.includes('chainCheck')||!f.includes('agencyScope')||!f.includes('checked')||(s.id==='Д03'&&!f.includes('networkCheck')))throw Error('field missing');visible++;}
 routes.push({id:o.id+'/'+s.id+'/'+p.id,scenario:s.id,object:o.id,objectName:o.name,place:p.id,placeName:p.name,codes:codes.join('/')});}
 else if(Old){for(const form of forms)for(const values of sets.slice(0,4)){const route={path:[o.id,s.id,p.id],values};if(norm(Old.inspect(route,form))!==norm(C.inspect(route,form))||JSON.stringify(Old.fields(s,values,o,p.id,form))!==JSON.stringify(C.fields(s,values,o,p.id,form)))throw Error('Regression '+route.path.join('/')+' '+form);comparison++;}}}
 if(severity.slice(0,3).some(x=>x[0]))throw Error('Positive incomplete');
 return {rows,failures,routes,calls,visible,severity,comparison,total};
};
const r=run(read(path.resolve(__dirname,'..')),process.argv[2]?read(process.argv[2]):null,base,cases,forms,med);if(r.failures.length||r.routes.length!==1080||r.total!==5598)throw Error(JSON.stringify(r.failures));console.log(JSON.stringify({cases:r.rows.length,routes:r.routes.length,total:r.total,calls:r.calls,visible:r.visible,comparison:r.comparison,severity:r.severity}));
