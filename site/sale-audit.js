/* Sale audit, 29.11.2026, draft. Data model and routing checks, NOT permission to advertise.
 * Independent of promotion routes; reads current window.SCHEMA without modifying it.
 */
window.SaleAudit = (function(){
  'use strict';
  const bookPlaces=['site','vkshop','market','donut','tgbot'];
  const kinds={
    site:'page',vkshop:'catalog',market:'marketplace',donut:'subscription',tgbot:'bot',
    plsite:'page',prepay:'payment',gc:'platform',csite:'page',marpage:'page',
    clubsite:'page',clubvk:'subscription',clubtg:'subscription',boosty:'platform',
    dsite:'page',dvk:'community',dchat:'conversation',
    conscall:'page',conslay:'service',consmed:'service',
    evpage:'page',evstream:'broadcast',
    adcontract:'commercial_offer',adexchange:'intermediary',
    gcpartner:'partner_platform',pcontract:'contract',cpanet:'intermediary'
  };
  // Explicit service-type nodes are not automatically websites or stores.
  const explanations={
    page:'Страница: место публикации сведений о собственном предложении; отдельные рекламные элементы проверяются самостоятельно.',
    catalog:'Каталог: обычная карточка и выделенное рекламное размещение различаются.',
    marketplace:'Внешний каталог: подтвердите конкретную площадку, формат товара и условия продвижения.',
    platform:'Сервис размещения предложения: проверьте, кто владеет страницей и какие форматы сервиса доступны.',
    payment:'Этап расчёта, не площадка. Укажите реальное место, где человек видит предложение, а предоплату проверяйте как условие этого предложения.',
    subscription:'Подписка: проверьте, за что платят, и не путайте описание уровней доступа с отдельным рекламным материалом.',
    bot:'Бот: публикация предложения и платёж внутри бота — разные события; условия Telegram Stars проверяются по фактическому формату.',
    community:'Собственное сообщество: обычные сведения и отдельно выделенная реклама могут различаться.',
    conversation:'Переписка или звонок: индивидуальный ответ и рекламная рассылка имеют разные требования.',
    service:'Вид услуги, не место продажи. Определите медицинский статус предложения, затем выберите реальную страницу/переписку, где оно опубликовано.',
    broadcast:'Контент эфира: нейтральное упоминание и оплаченный рекламный блок анализируются отдельно.',
    commercial_offer:'Предложение рекламного размещения рекламодателю — B2B-сделка, не уже опубликованная реклама клиента.',
    intermediary:'Посреднический канал: обязанности проверяются по фактическим рекламным и договорным ролям.',
    partner_platform:'Программа привлечения партнёров: будущие рекламные публикации участников оцениваются отдельно.',
    contract:'Договор, не место продажи. Договор с партнёром не является рекламным креативом, даже если затем создаются рекламные публикации.'
  };
  const transitional=new Set(['vk','tg','rutube','marchat']);
  const excluded=new Set(['none']);
  const remote='Статья 8 закона № 38-ФЗ применяется к рекламе товаров при дистанционном способе продажи при наличии условий нормы. По п. 3 ст. 3 № 38-ФЗ «товар» охватывает также работы и услуги. Для применимой рекламы проверьте сведения о продавце в зависимости от его статуса (организация, ИП, плательщик НПД — физическое лицо). Одна кнопка оплаты или удалённый формат сами по себе рекламный статус не создают.';
  const source='При переходе из «Продвижения» первоначальная площадка, рекламный материал, договорённости с блогером, erid и ограничения ресурса оцениваются отдельно. Выбор новой площадки предложения не снимает предыдущих запретов.';
  function handoff(goal,dest,opts){
    const id=dest&&typeof dest==='object'?dest.id:dest;
    const places=goal==='book'?bookPlaces:(opts||[]);
    if(places.includes(id))return {kind:'sale',id,note:'Совпадает с местом предложения в разделе «Продажа». Это не разрешение размещения.'};
    if(excluded.has(id))return {kind:'no_purchase',id,note:'Результат без перехода к продаже; место покупки не подтверждено.'};
    if(transitional.has(id))return {kind:'intermediate',id,note:'Переход в канал, беседу или копию публикации. Место покупки выбирается отдельно.'};
    return {kind:'unresolved',id,note:'Не найдено соответствующее место продажи; нужен разбор назначения перехода.'};
  }
  function matrix(D,locations){
    const result=[];
    for(const goal of D.goals.map(g=>g.id)){
      const opts=goal==='book'?bookPlaces:(locations[goal]||[]).map(row=>row[0]);
      for(const group of D.start[goal]||[]){
        for(const method of group.children||[]){
          for(const dest of method.dest||[]){
            const id=typeof dest==='string'?dest:dest.id;
            result.push({goal,platform:group.id,method:method.id,destination:id,...handoff(goal,id,opts)});
          }
        }
      }
    }
    return result;
  }
  function auditOptions(locations){
    const rows=[];
    for(const [goal,places] of Object.entries(locations)){
      for(const [place] of places){
        for(const mode of ['info','banner','partner']){
          rows.push({goal,place,mode,kind:kinds[place],requiresContext:!['page','catalog','community','subscription','bot','platform','marketplace','broadcast'].includes(kinds[place])});
        }
      }
    }
    return rows;
  }
  const modeConditions={
    info:{
      law:'Ст. 3 №38-ФЗ; руководство ФАС №821/23, раздел 9',
      risk:'Справочную информацию без анализа называют рекламой либо скрывают рекламное выделение.',
      fix:'Установить владельца ресурса, место публикации, оформление, цель и содержание; не квалифицировать по одной кнопке или цене.'
    },
    banner:{
      law:'Ст. 3, 5, 8 и 18.1 №38-ФЗ (при выполнении условий соответствующих статей)',
      risk:'Отдельное рекламное сообщение выглядит допустимым лишь из-за наличия ссылки или erid.',
      fix:'Определить рекламный статус и площадку, достоверность обещаний, рекламодателя, пометку, erid, ОРД/ЕРИР и при дистанционной продаже сведения о продавце.'
    },
    partner:{
      law:'Ст. 3, 5, 18.1, 18.2 №38-ФЗ при применимости',
      risk:'Чужой рекламный блок, вознаграждение или договор автоматически считают разрешённой интеграцией.',
      fix:'Проверить фактическое размещение, роли рекламодателя и распространителя, вознаграждение, площадку, маркировку, отчётность и базу рекламного сбора по конкретной цепочке.'
    }
  };
  function modeCheck(goal,place,mode){
    const base=modeConditions[mode];if(!base)return null;
    const kind=kinds[place];
    const differences=[];
    if(['payment','service','contract','commercial_offer','intermediary'].includes(kind))
      differences.push('Выбранный элемент сам по себе не является рекламной публикацией или площадкой; проверяется сопровождающее предложение на фактическом ресурсе.');
    if(['clubtg','tgbot'].includes(place))
      differences.push('Разделите содержание публикации, ограничения рекламы в Telegram и платёж цифровых товаров внутри бота/мини-приложения (Telegram Stars).');
    if(goal==='consult'&&place==='consmed')
      differences.push('Медицинскую рекламу проверить по ст. 24 №38-ФЗ, включая применимое предупреждение; наличие лицензии и формат помощи подтвердить до запуска.');
    if(goal==='doula'||(goal==='consult'&&place==='conslay'))
      differences.push('Не подменять немедицинскую консультацию/сопровождение обещаниями лечения или гарантированного исхода.');
    if(goal==='event'&&place==='evstream')
      differences.push('Оплаченный рекламный блок спонсора внутри эфира/записи проверяется независимо от анонса мероприятия.');
    if(goal==='marathon'&&mode!=='info')
      differences.push('Ст. 9 №38-ФЗ проверяется, только если реклама касается конкурса, для участия в котором нужно приобрести товар.');
    if(goal==='adsell'||goal==='partner')
      differences.push('Реклама самой B2B-услуги и распространение последующих материалов клиентов/партнёров — разные объекты и расчётные цепочки.');
    if(mode==='info'&&['marketplace','platform','partner_platform','intermediary'].includes(kind))
      differences.push('Сторонний ресурс не автоматически является официальным сайтом продавца; проверьте роль владельца страницы и выделение предложений.');
    return {...base,differences};
  }
  function title(place){
    return kinds[place]==='payment'?'Этап расчёта':kinds[place]==='service'?'Вид услуги':kinds[place]==='contract'?'Договорная модель':kinds[place]==='intermediary'?'Посредническая модель': 'Место и формат предложения';
  }
  return {bookPlaces,kinds,explanations,remote,source,handoff,matrix,auditOptions,title,modeCheck};
})();
