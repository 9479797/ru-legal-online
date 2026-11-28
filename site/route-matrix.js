/* Полнота окончаний первой цели. Это карта сценариев, не разрешение размещения. */
(function () {
  const D = window.SCHEMA;
  const targets = ['none','site','vk','vkshop','tg','market','donut','tgbot','rutube'];
  const offers = ['site','vk','vkshop','tg','market','donut','tgbot'];
  const informational = new Set(['author','bio','source','dm','tg-expert','tg-reply','vk-expert','vk-reply','yt-expert','rt-expert','tt-expert','tt-bio','tt-dm','book-site-page','book-site-article','book-site-sample']);
  const external = new Set(['tg-post','tg-posev','vk-post','vk-mail','vk-ads','vk-adblogger','vk-posev','yt-desc','yt-blogger','rt-desc','dzen-promo','rt-blogger','tt-video','tt-blogger','bl-paid','bl-barter','bl-partner','bl-mutual','dir-search','dir-rsya','dir-retarget','dir-tg','book-site-email']);
  const fixed = {
    'ig-info':['none','site','vk','vkshop','tg','market'],
    'tglink':['tg'], 'tg-move':['vk'], 'vk-tg':['tg'], 'book-yt-tg':['tg'], 'book-tt-tg':['tg'],
    'yt-move':['vk','rutube'], 'tt-move':['vk','rutube'],
    'vk-shop':['vkshop'], 'vk-donut':['donut'], 'book-market-card':['market'], 'book-market-ads':['market'],
    'tg-bot':['tgbot','site'], 'tg-ads':['tg','tgbot','site'],
    'tg-promo':['none','site','vkshop','market'], 'vk-promo':['none','site','vkshop','market']
  };
  const conditions = {
    none:'Без перехода к покупке: ответ, полезная публикация или условия розыгрыша имеют самостоятельный результат.',
    site:'Описание и условия на сайте должны соответствовать публикации. Оцените рекламный характер конкретного материала.',
    vk:'Это переход в сообщество, а не подтверждённая покупка. Место заказа выбирается отдельно.',
    tg:'Это переход в канал, а не подтверждённая покупка. Риск рекламы в Telegram сохраняется.',
    vkshop:'Проверьте конкретную карточку и формат. Для цифрового файла правила каталога пока не подтверждены.',
    market:'Выберите конкретный сервис, карточку и поддерживаемый формат материала. Для файла маршрут остаётся условным.',
    donut:'Это отдельная модель регулярной подписки на материалы; условия подключения сервиса требуют проверки.',
    tgbot:'Проверьте правила Telegram и содержание предложения. Для цифровых продаж внутри бота применяются правила Stars; оформление заказа проверяется отдельно.',
    rutube:'Публикация копии ролика. Переход аудитории и покупка этим не подтверждаются.'
  };
  D.bookPlaces.none = {
    name:'Без перехода к покупке',risk:'g',short:'Ответить на вопрос или дать полезную информацию без ссылки на заказ.',
    details:'Не каждый вопрос или полезная публикация должен вести к покупке. Например: читатель спрашивает, какие темы разобраны, а автор отвечает списком тем. Рекламный характер и условия исходного сообщения всё равно оцениваются отдельно.',
    can:['Завершить ответ или публикацию без предложения покупки'],cannot:['Считать любой личный ответ разрешением на последующую рекламную рассылку'],check:[],fines:[]
  };
  for (const [id,title] of [['vk','Свое сообщество в VK'],['tg','Свой канал в Telegram']]) {
    const p=D.bookPlaces[id];p.name=title;p.short='Переход к информации в '+(id==='vk'?'сообществе':'канале')+'. Место заказа проверяется отдельно.';
  }
  D.bookPlaces.tgbot.name='Предложение материала в Telegram-боте';
  // Примеры подтверждённых моделей распространения, не обещание допуска
  // произвольного PDF конкретным маркетплейсом. Сверка 29.11.2026:
  // https://docs.ozon.ru/common/tovary/tsifrovye-tovary-i-elektronika/
  // https://seller.ozon.ru/media/news/cifrovye-tovary-novye-pravila-prodazhi-i-tarify/
  // https://www.litres.ru/cms/selfpub/
  // https://ridero.ru/l/distribution/
  // https://seller.wildberries.ru/instructions/ru/uz/material/product-cetegories
  const market=D.bookPlaces.market;
  market.details += ' Для цифрового материала проверьте допустимость конкретного файла и способа его получения в выбранном сервисе. Электронные книги на Ozon предлагаются через Литрес, но это не подтверждает возможность самостоятельной загрузки произвольного PDF в кабинет Ozon. Для электронных книг можно отдельно рассмотреть Литрес Авторы или Ridero; приём отдельной PDF-памятки не гарантирован.';
  market.check.push(
    {text:'Электронная книга и отдельный PDF — разные проверки: уточнить приём файла и права распространения в Литрес Авторы или Ridero; наличие книг Литрес на Ozon не означает допуска произвольного PDF'}
  );
  // Бумажные экземпляры временно исключены из рабочей модели. Их
  // прежние данные в исходном файле сохраняются только для возможного возврата.
  for(const key of ['site','market']) {
    D.bookPlaces[key].check=D.bookPlaces[key].check
      .map(c=>({ ...c, text:c.text.replace(/; при дистанционной рекламе печатной книги — сведения о продавце по статье 8/,'') }))
      .filter(c=>!(/печатных материалов|печатн(ой|ую|ого)|печать по требованию/i.test(c.text)));
  }
  D.bookPlaces.vkshop.short='Цифровой файл в каталоге VK — поддержка формата требует проверки.';
  D.bookPlaces.vkshop.details=D.bookPlaces.vkshop.details.replace(/ Для печатной книги проверьте состав предложения, сведения о продавце и возрастную категорию, если применима\./,'');
  D.bookPlaces.donut.details=D.bookPlaces.donut.details.replace(/ Он не заменяет карточку заказа печатного экземпляра\./,'');
  D.bookPlaces.tgbot.details=D.bookPlaces.tgbot.details.replace(/ Печатная книга рассматривается отдельно\./,'');
  const rows=[];
  for(const a of D.start.book) for(const b of a.children||[]) {
    const previous=(b.dest||[]).slice();
    const rename=t=>t.replace(/Печатная книга/g,'Печатные материалы').replace(/печатная книга/g,'печатные материалы').replace(/печатной книги/g,'печатных материалов').replace(/печатную книгу/g,'печатные материалы').replace(/о книге/g,'о материале').replace(/книги/g,'материала').replace(/книгу/g,'материал');
    a.short=rename(a.short);
    b.name=rename(b.name); b.short=rename(b.short);
    if(b.id==='book-site-sample') b.short='Фрагмент на сайте → предложение полной версии материала.';
    if(a.nextTitle) a.nextTitle=rename(a.nextTitle);
    if(b.id==='book-market-card') b.details += ' Электронные книги распространяются, в частности, через Литрес. Для отдельного PDF нужно проверить, принимает ли выбранный сервис такой материал и доступна ли продажа вашему статусу; наличие электронной книги на Ozon не подтверждает допуск любого PDF.';
    if(b.id==='dm' && b.guide?.examples?.[0]) b.guide.examples[0].text='Читатель: «Где посмотреть состав материала и условия?» Автор отвечает по запросу, не превращая разговор в рекламную рассылку.';
    if(b.id==='tg-bot') b.details=b.details.replace(/ Печатная книга рассматривается отдельно\./,'');
    if(b.id==='vk-shop') {
      b.short='Цифровой файл в каталоге VK — поддержка требует подтверждения.';
      b.details=b.details.replace(/ Для печатной книги проверьте состав предложения, сведения о продавце и возрастную категорию, если применима\./,'');
      b.here.can=b.here.can.map(x=>x.replace('Описать печатный экземпляр и правдивые условия предложения','Описать электронный материал и правдивые условия предложения'));
    }
    if(b.id==='vk-ads') b.details=b.details.replace(/ При дистанционной рекламе продажи печатной книги проверьте сведения о продавце по статье 8\./,'');
    if(b.id==='vk-donut') b.details=b.details.replace(/ Он не заменяет карточку заказа печатного экземпляра\./,'');
    if(b.id==='vk-reply') {
      b.details=b.details.replace(/; каталог VK здесь рассматривается для печатной книги, пока правила цифрового формата не подтверждены\./,'; размещение цифрового файла в каталоге VK требует проверки условий.');
      b.here.can=b.here.can.map(x=>x.replace('карточку печатной книги','карточку электронного материала после проверки правил площадки'));
    }
    if(b.id==='dir-search') b.details=b.details.replace(/ При дистанционной продаже печатной книги учитывайте специальные сведения о продавце по статье 8 закона о рекламе\./,'');
    if(b.id==='tg-expert') b.name='Экспертная публикация в канале';
    if(b.id==='tg-reply') b.short='Ответьте по существу вопроса; ссылка на предложение нужна не всегда.';
    if(b.id==='bl-mutual') b.details='Оцените каждую встречную публикацию по содержанию, оформлению и фактической договорённости. Обмен рекламными размещениями без денежной оплаты не освобождает от рекламных обязанностей. Если конкретный материал признан рекламой, проверьте допустимость площадки, применимость включения страницы в перечень РКН, маркировку и учёт. Обычное экспертное сотрудничество нельзя автоматически приравнивать к рекламе.';
    if(b.id==='bl-mutual') b.here.can=['Согласовать содержание и даты встречных публикаций','Для каждой рекламной публикации определить маркировку и учёт'];
    if(b.id==='bl-partner') b.here.cannot=b.here.cannot.map(x=>x==='Выплаты физлицу без статуса без удержания налога'?'Выплачивать вознаграждение без проверки обязанностей плательщика и статуса получателя':x);
    if(b.id==='bl-partner') b.here.can=b.here.can.map(x=>x==='Отдельный erid под каждого партнёра'?'Определить erid и учёт для фактического креатива и цепочки размещения':x);
    if(b.id==='tg-reply') b.here.can[1]='При необходимости дать ссылку на выбранное предложение после проверки его условий';
    if(b.id==='dir-search') b.here.can=b.here.can.map(x=>x==='Ведёт на страницу памятки на сайте'?'Выбрать подходящую страницу предложения и проверить поддержку ссылки':x);
    if(b.id==='book-site-sample') b.here.can=b.here.can.map(x=>x==='Дать понятный переход к предложению полной версии'?'При необходимости дать понятный переход к предложению полной версии':x);
    const terminal=!!(b.why||b.uncommitted);
    if(!terminal && !fixed[b.id] && !informational.has(b.id) && !external.has(b.id)) throw new Error('Не разобран способ первой цели: '+b.id);
    if(!terminal) b.dest=fixed[b.id] ? fixed[b.id].slice() : (informational.has(b.id)?['none',...offers]:offers.slice());
    const allowed=terminal?[]:b.dest;
    if (['tt-video','tt-blogger'].includes(b.id)) b.publicationPlatform='tiktok';
    b.routeFormatCheck = /^(dir-|vk-ads|vk-adblogger|dzen-promo)/.test(b.id) ? allowed.filter(k=>!previous.includes(k) && k !== 'none') : [];
    b.routeConditions={};
    for(const k of allowed) b.routeConditions[k]=conditions[k]+(b.republish?' Копия должна пройти отдельную оценку содержания на новой площадке.':'')+(/^(dir-|vk-ads|vk-adblogger|dzen-promo|tg-ads)/.test(b.id)?' Подтвердите поддержку такой ссылки выбранным рекламным форматом.':'');
    rows.push({platform:a.id,method:b.id,name:b.name,previous,destinations:targets.map(k=>({id:k,state:allowed.includes(k)?'conditional':terminal?'terminal':'not-applicable',reason:allowed.includes(k)?b.routeConditions[k]:terminal?(b.uncommitted?'Подарок не гарантирует публикацию или переход.':b.review?'Модель требует отдельной проверки; готовое продолжение не подтверждено.':'Предупреждающий маршрут сохраняет запрет; окончание не делает его допустимым.'):'Узкий сценарий: '+(b.republish?'размещение копии':b.transfer?'переход в указанный канал':'действие внутри выбранного сервиса')+'. Для другого действия выберите соответствующий способ.'}))});
  }
  D.routeMatrix={date:'25.11.2026',targets,rows,scope:'Полнота сценариев первой цели; условные переходы не являются правовым разрешением.'};
  D.review.date='25.11.2026';
  D.review.status='Рабочая версия · v9';
  D.review.scope='Учтены окончания 65 способов первой цели. Добавлены отсутствующие переходы и результат без покупки; переход в канал отделён от заказа. Условия сервисов и спорные правовые вопросы остаются открытыми.';
})();
