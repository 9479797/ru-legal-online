/* v75.3 — A01/A03/A05, C01 матрицы v74.
 * Выбор контекста не подтверждает фактическую допустимость рекламы.
 * Старые ID, назначения и оценки риска не удаляются и не понижаются.
 */
(function(root){'use strict';
const choices={
 actualOffer:[['','Не указано'],['site','Свой сайт'],['gc','GetCourse'],['other','Иная страница — уточнить']],
 prepayment:[['','Не указано'],['yes','Предложение с предоплатой'],['no','Без предоплаты']],
 consultKind:[['','Не определён'],['lay','Немедицинская консультация'],['med','Медицинская консультация']],
 consultPlace:[['','Не указано'],['site','Свой сайт / страница записи'],['platform','Сервис записи / другая площадка'],['chat','Переписка или индивидуальный контакт'],['other','Иное место — уточнить']],
 partnerRole:[['','Не определена'],['invite','Приглашаю партнёра к сотрудничеству'],['pay','Продвигается мой продукт, выплачиваю вознаграждение'],['receive','Продвигаю чужой продукт, получаю вознаграждение']]
};
const labels={actualOffer:'Фактическое место предложения',prepayment:'Условие предложения',consultKind:'Вид услуги',consultPlace:'Фактическое место предложения или записи',partnerRole:'Моя роль'};
const referenceIds=new Set(['cl-tg-bot','cl-base-auto']);
const corrections={
 'tt-direct':['Ролик → профиль → сайт','Последовательность от ролика через доступную ссылку профиля; не просто ссылка в профиле.'],
 'p-web-program':['Анонс частично готовой программы','Состояние будущего продукта и достоверность анонса, а не отдельный канал.'],
 'c-pt-lecturer':['Врач-лектор: анонс и урок — разные материалы','Урок внутри приобретённого курса относится к исполнению. Публичный анонс с участием лектора проверяется отдельно.'],
 'c-pt-agent':['Чужой курс за вознаграждение','Получение комиссии — отдельная роль; фактическая услуга и договор определяют требования, не только процент.'],
 'm-tg-chat':['Информация о чате марафона / чат участников','Переход в чат не подтверждает покупку. Содержание рекламы в чате оценивается отдельно.'],
 'm-free-reg':['Регистрация на бесплатный этап','Запись на бесплатный марафон не является покупкой или автоматически согласием на рекламу.']
};
const ready=new WeakSet();
function apply(D){
 if(ready.has(D))return;
 for(const ps of Object.values(D.start))for(const p of ps)for(const n of p.children||[]){
  if(corrections[n.id]){[n.name,n.short]=corrections[n.id];}
  if(referenceIds.has(n.id))n.v75Reference=true;
 }
 ready.add(D);
}
function spec(S,a,b,d){
 if(!a)return null;
 const sale=S.scope==='sale',id=sale?a.id:d?.id;
 if(!id)return null;
 const g=S.goal,m=b?.id;
 const items=[];
 const add=(name,fixed)=>items.push({name,label:labels[name],options:choices[name],fixed});
 if(g==='presale'&&['prepay','plsite','gc'].includes(id)&&!( !sale&&['signup','information'].includes(d?.routeResult))){
  add('actualOffer',id==='prepay'?undefined:id==='gc'?'gc':'site');
  add('prepayment',id==='prepay'?'yes':undefined);
 }else if(g==='consult'&&['conscall','conslay','consmed'].includes(id)){
  add('consultKind',id==='conslay'?'lay':id==='consmed'?'med':undefined);
  add('consultPlace');
 }else if(g==='partner'&&(sale||['pt-link','pt-promo'].includes(m))){
  add('partnerRole');
 }else if(g==='course'&&!sale&&m==='c-pt-agent'){
  add('partnerRole','receive');
 }
 return items.length?{key:JSON.stringify([S.scope,g,a.id,sale?'':m||'',id]),items}:null;
}
function values(S,s){
 const saved=S.v75Context?.[s.key]||{};
 return Object.fromEntries(s.items.map(f=>[f.name,f.fixed??(f.options.some(x=>x[0]===saved[f.name])?saved[f.name]:'')]));
}
function set(S,s,k,v){
 const f=s?.items.find(x=>x.name===k);
 if(!f||f.fixed!==undefined||!f.options.some(x=>x[0]===v))return false;
 if(!S.v75Context||typeof S.v75Context!=='object'||Array.isArray(S.v75Context))S.v75Context={};
 const current=values(S,s);current[k]=v;S.v75Context[s.key]=current;return true;
}
function panel(S,a,b,d,esc){
 const s=spec(S,a,b,d);if(!s)return '';
 const v=values(S,s);
 return '<div class="note publication-settings" data-v75-context><b>Уточните контекст выбранного предложения</b><p>Это дополнительные параметры, а не подтверждение сделки или права размещать рекламу.</p>'+s.items.map(f=>{
  const id='v75-context-'+f.name;
  return '<label for="'+id+'">'+esc(f.label)+'</label><select id="'+id+'" data-v75-context-field="'+esc(f.name)+'"'+(f.fixed!==undefined?' disabled':'')+'>'+f.options.map(([k,t])=>'<option value="'+esc(k)+'"'+(v[f.name]===k?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
 }).join('')+'</div>';
}
const referenceNote='Смежная справка: относится к исполнению и расчётам, а не к самостоятельному способу привлечения. Правила оплаты, автосписания и согласия на подписку проверяются отдельно. Это не новый запрет рекламной площадки.';
function blocks(D,S,a,b,d){
 const out=[],s=spec(S,a,b,d);
 if(s){
  const v=values(S,s);
  const items=s.items.map(f=>f.label+': '+f.options.find(x=>x[0]===v[f.name])[1]+'.');
  if(s.items.some(f=>!v[f.name]))items.push('Неуказанные параметры нужно установить до вывода о конкретном предложении.');
  out.push(['Выбранный контекст',items]);
  if('prepayment' in v)out.push(['Предложение и расчёты — разные этапы',['Предоплата — условие предложения, не отдельное место продажи. Выбор условий не подтверждает оплату, договор или исполнение. Проверяется фактическая страница.']]);
  if('consultKind' in v){
   out.push(['Вид и место консультации',['Название услуги или выбранный вариант не определяет её правовой характер; установите фактического исполнителя, содержание и формат. Запись не означает оказание услуги.']]);
   if(v.consultPlace==='chat')out.push(['Формат контакта',['Различайте ответ на конкретный запрос, индивидуальные переговоры и рекламную рассылку. Сохраняются применимые требования к рекламному сообщению.']]);
   if(v.consultKind==='med'){
    const model=root.SaleFlow.inspect(D,'consult','consmed','banner',{}).service;
    out.push(['Медицинская консультация — обязательная отдельная проверка',model.items.slice()]);
   }
  }
  if('partnerRole' in v){
   const role=v.partnerRole,lines=[
    'Предложение партнёру, его рекламная публикация и страница предложения покупателю — разные материалы. Прямой договор или CPA-сеть не являются автоматически местом назначения покупателя.',
    role==='invite'?'Вы рассматриваете B2B-приглашение. Будущая рекламная публикация партнёра ещё не размещена.':
    role==='pay'?'Вы организуете продвижение своего продукта. Для пути покупателя выберите соответствующую цель продукта и фактическую страницу предложения.':
    role==='receive'?'Вы получаете вознаграждение за продвижение чужого продукта. Проверьте также раздел «Продажа рекламы» как модель рекламной услуги; не считайте получение комиссии выплатой своим партнёрам.':
    'Определите роль до применения выводов о договоре и вознаграждении.',
    'Сохраняются проверки фактической площадки, рекламных ролей, НПД и отчислений из исходного маршрута. Процент не определяет вид договора.'
   ];
   out.push(['Разграничение партнёрских ролей',lines]);
  }
 }
 if(b?.v75Reference||referenceIds.has(b?.id))out.push(['Смежная справка — вне продвижения',[referenceNote]]);
 if(b?.id==='c-pt-lecturer')out.push(['Анонс и исполнение',['Урок внутри приобретённого курса и публичный рекламный анонс с указанием лектора — разные материалы. Сохраняются проверки рекламы с медицинской тематикой; сам урок не означает рекламное размещение.']]);
 if(b?.id==='m-free-reg')out.push(['Бесплатная регистрация',['Регистрация на бесплатный этап не подтверждает покупку или согласие на дальнейшую рекламу.']]);
 return out;
}
function renderBlocks(D,S,a,b,d,esc){
 return blocks(D,S,a,b,d).map(([t,items])=>'<section class="note"><h3>'+esc(t)+'</h3><ul>'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>').join('');
}
function methodCards(nodes,selected,card){
 const main=nodes.filter(n=>!n.v75Reference),refs=nodes.filter(n=>n.v75Reference);
 return '<div class="row">'+main.map(n=>card(n,1,selected)).join('')+'</div>'+(refs.length?'<details class="note" data-v75-references'+(refs.some(n=>n.id===selected)?' open':'')+'><summary>Смежные предупреждения (не способы продвижения)</summary><div class="row">'+refs.map(n=>card(n,1,selected)).join('')+'</div></details>':'');
}
root.ContextV75={apply,spec,values,set,panel,blocks,renderBlocks,methodCards,referenceIds,corrections,referenceNote};
})(window);
