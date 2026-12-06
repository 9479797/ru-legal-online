/* Sale mode uses the same step/card renderer as Promotion.
 * Data is reused from the reviewed SaleUI/SaleAudit and current LandingReview.
 * UI-only revision 30.11.2026; no route or legal approval implied.
 */
window.SaleFlow=(function(){
 'use strict';
 const U=window.SaleUI,A=window.SaleAudit,L=window.LandingReview;
 function rows(D,goal){
  if(goal==='book')return (A.bookPlaces||[]).map(id=>{const p=D.places[id]||{};return [id,p.name||id,p.short||p.details||'Место представления текстового материала'];});
  return (U.locations[goal]||[]).filter(row=>!!D.places[row[0]]);
 }
 function modes(){return U.modes.slice();}
 // v57: qualification of the actual material, not automatic permission based on a purple card.
 const seller='Если применима ст. 8 38-ФЗ, в рекламе дистанционной продажи укажите сведения именно о продавце: организация — наименование, место нахождения, ОГРН; ИП (включая ИП на НПД) — ФИО, ОГРНИП; плательщик НПД без ИП — ФИО, ИНН. Для иных статусов сначала подтвердите право на соответствующую деятельность. Не подменяйте данные продавца данными рекламодателя или платформы.';
 const source='Если выбранное предложение связано с предыдущей рекламой, отдельно оцените исходный материал, площадку и роли. Ни смена площадки, ни erid не устраняют запрет исходного размещения.';
 function extraChecks(goal,place,mode,options){
  const a=[];
  if(mode==='info') a.push('Если сведения фактически выделены как реклама, повторите проверку в режиме рекламного акцента; название режима не определяет квалификацию.');
  if(['dchat','adcontract','pcontract'].includes(place))a.push('Индивидуальный ответ на конкретный запрос или переговоры с определённым контрагентом отличайте от рассылки рекламного предложения. Для рекламы по сетям электросвязи проверяется предварительное согласие (ст. 18 38-ФЗ).');
  if(['clubtg','tgbot'].includes(place))a.push('Для рекламы в Telegram действует переходная позиция ФАС до конца 2026 года, а не разрешение законом. Для цифровой покупки внутри бота или мини-приложения отдельно проверяйте правила Stars; выдача доступа после внешней покупки не равна продаже внутри бота.');
  if(['presale','course','marathon','club'].includes(goal))a.push('Если фактическая деятельность образовательная, проверьте необходимость лицензии; ИП, осуществляющий образовательную деятельность непосредственно, подпадает под исключение ч. 2 ст. 91 273-ФЗ. При рекламе оплаты частями различайте рассрочку продавца, сервис рассрочки по 283-ФЗ и потребительский кредит: для финансовой рекламы проверяйте ст. 28, для кредита — в том числе ч. 2.1, 3, 3.1.');
  if(goal==='presale')a.push('Отличайте запись в лист ожидания от предложения внести предоплату; не обещайте запуск, дату или скидку без подтверждения.');
  if(goal==='club')a.push('В рекламном предложении не скрывайте условия пробного периода, периодичность и цену продления. Договорные и платёжные правила — вне этой схемы.');
  if(goal==='book')a.push('Если рекламируется информационная продукция, для которой обязательна возрастная классификация, укажите её категорию по ч. 10.1 ст. 5 38-ФЗ; не назначайте 16+ автоматически. Проверяйте фактический формат и наличие карточки на площадке.');
  if(goal==='consult'&&place==='consmed')a.push('Содержание медицинской услуги, лицензия и правомерность дистанционного формата проверяются отдельно; применимое предупреждение по ст. 24 не заменяет эти проверки.');
  if(goal==='partner'||goal==='adsell')a.push('Рекламная услуга не равна агентскому договору автоматически. Проверяйте фактическую роль, применимость НПД, маркировку, отчисления и обязанности каждого участника.');
  if(mode!=='info')a.push('При публичной интернет-рекламе проверьте фактический ресурс, применимость ст. 18.1, пометку, сведения о рекламодателе, erid и передачу сведений; при рекламе в личной переписке дополнительно оцените применимость учёта и ст. 18.');
  return a;
 }
 function inspect(D,goal,place,mode,options={}){
  const row=rows(D,goal).find(x=>x[0]===place),m=U.modes.find(x=>x.id===mode);
  if(!row||!m)throw Error('Unknown sale choice '+goal+'/'+place+'/'+mode);
  const kind=A.kinds[place]||'page',context=A.explanations[kind]||'Нужно установить фактическое место и форму представления предложения.';
  const destination=L.details(goal,place,goal==='book'?{...options,mode}:options),modeCheck=A.modeCheck(goal,place,mode);
  const goalContext=goal==='book'?'Проверьте, что предложение соответствует выбранному продукту: цифровому файлу, печатному материалу или доступу к содержимому сайта.':(U.goals[goal]||'Проверьте фактический предмет предложения и содержание материала.');
  modeCheck.differences=[...(modeCheck.differences||[]),...extraChecks(goal,place,mode,options)];
  return {row,mode:m,kind,kindTitle:A.title(place),context,destination,modeCheck,goalContext,product:goal==='book'?(options.product==='site_access'?'Доступ к содержимому сайта':options.format==='print'?'Печатный материал':'Цифровой файл'):''};
 }
 function build(D,goal){
  return rows(D,goal).map(([id,name,short])=>({
   id,name,short,risk:'g',saleNode:true,saleKind:'place',fines:[],
   details:A.explanations[A.kinds[id]]||'Выберите фактическое место или этап, где представлено предложение.',
   children:U.modes.map(m=>({id:m.id,name:m.name,short:m.short,risk:'g',saleNode:true,saleKind:'mode',salePlace:id,details:m.details,fines:[]}))
  }));
 }
 function nodeDetails(D,goal,node,options={}){
  if(node.saleKind==='place'){
   const d=L.details(goal,node.id,options),kind=A.kinds[node.id]||'page';
   return {title:A.title(node.id),paragraphs:[A.explanations[kind],d.requirement,d.risk,d.fix,d.law].filter(Boolean)};
  }
  const m=U.modes.find(x=>x.id===node.id),c=A.modeCheck(goal,node.salePlace,node.id);
  return {title:m?.name||node.name,paragraphs:[m?.details,c?.risk,c?.fix,c?.law,...(c?.differences||[]),...extraChecks(goal,node.salePlace,node.id,options)].filter(Boolean)};
 }
 function renderResult(D,goal,place,mode,esc,options={}){
  const x=inspect(D,goal,place,mode,options),g=D.goals.find(q=>q.id===goal);
  const p=(label,value)=>'<p><b>'+esc(label)+':</b> '+esc(value||'Нужно уточнить по фактическому материалу.')+'</p>';
  const list=(items)=>items?.length?'<ul>'+items.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul>':'';
  const placeRecord=D.places[place]||{};
  const bookExtra=goal==='book'&&placeRecord.can?.length?'<section class="note"><h3>Особенности выбранного места</h3><h4>Что предусмотрено</h4>'+list(placeRecord.can)+'<h4>Чего избегать</h4>'+list(placeRecord.cannot||[])+'</section>':'';
  const differences=list(x.modeCheck.differences||[]);
  const remote=mode==='info'?'':'<section class="note attention"><h3>Дистанционная реклама</h3><p>'+esc(L.remote)+'</p><p>'+esc(seller)+'</p></section>';
  return '<p class="intro">Проверяется не факт оплаты, а то, как представлено предложение и какой материал размещён в выбранном месте. Цена, ссылка или кнопка сами по себе не устанавливают рекламный статус.</p>'+
   '<div class="row sale-result-grid" style="align-items:stretch">'+
   '<div class="big" style="background:var(--sale-panel)"><h3>Что выбрано</h3>'+p('Цель',g?.name||goal)+p(x.kindTitle,x.row[1])+p('Тип материала',x.mode.name)+(x.product?p('Формат продукта',x.product):'')+'</div>'+
   '<div class="big" style="background:var(--sale-panel-2)"><h3>Правовая квалификация</h3>'+p('Контекст',x.context)+p('Для этой цели',x.goalContext)+p('Требование',x.destination.requirement)+p('Риск',x.destination.risk)+'</div>'+
   '<div class="big" style="background:var(--sale-panel-3)"><h3>Что проверить и исправить</h3>'+p('По месту предложения',x.destination.fix)+p('По характеру сообщения',x.modeCheck.fix)+differences+'</div>'+
   '<div class="big" style="background:var(--sale-panel)"><h3>Нормативное основание</h3>'+p('Место предложения',x.destination.law)+p('Тип сообщения',x.modeCheck.law)+'</div>'+
   '</div>'+bookExtra+remote+
   '<section class="note attention"><h3>Границы проверки</h3><p>Это предварительная проверка представления предложения, а не разрешение конкретной рекламы. Для реальной публикации отдельно проверяются креатив, фактический ресурс, дата, аудитория и роли участников.</p><p>Оплата, кассовые чеки, оферта, возвраты, выдача доступа и оказание услуги в эту схему не входят.</p><p>Если сюда ведёт рекламный маршрут, его исходная площадка и способ распространения по-прежнему проверяются в разделе «Продвижение».</p></section>';
 }
 function summary(D,goal,place,mode,formName,options={}){
  const x=inspect(D,goal,place,mode,options),g=D.goals.find(q=>q.id===goal);
  const blocks=[
   ['Что проверено',[g?.name||goal]],['Место или этап предложения',[x.row[1],x.kindTitle,x.context]],
   ['Характер материала',[x.mode.name,x.mode.details]],['Правовое требование',[x.destination.requirement]],
   ['Риски',[x.destination.risk,x.modeCheck.risk]],['Что проверить и исправить',[x.destination.fix,x.modeCheck.fix,...(x.modeCheck.differences||[])]],
   ['Нормативное основание',[x.destination.law,x.modeCheck.law]],
   ['Границы проверки',['Оплата, чеки, оферта, возвраты, выдача доступа и оказание услуги не проверяются.','Итог не является разрешением конкретной рекламной кампании.',source]]
  ];
  if(mode!=='info')blocks.splice(7,0,['Условие дистанционной рекламы',[L.remote,seller]]);
  if(x.product)blocks.splice(1,0,['Формат продукта',[x.product]]);
  return {title:(g?.name||goal)+' · проверка предложения · '+formName,path:x.row[1]+' → '+x.mode.name,blocks,legal:'Предварительная учебная проверка места и характера представления предложения. Конкретный материал, ресурс, дата, аудитория и рекламные роли требуют отдельной оценки.'};
 }
 return {rows,build,modes,inspect,nodeDetails,renderResult,summary};
})();
