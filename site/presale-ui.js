/* Goal 2 route outcomes: showing a link, channel or waiting-list form is NOT a purchase.
 * This module intentionally alters only goal='presale', never book or other approved routes.
 * Working v20.8 29.11.2026, ported onto approved main; preserve all original sources. Does not decide the legal status of a real campaign.
 */
(function(){
  'use strict';
  const transfer=new Set(['presale-tg-move','presale-yt-move','presale-yt-tg','presale-tt-move','presale-tt-tg']);
  const signup=new Set(['p-wl-form','p-tg-bot']);
  const information=new Set(['p-ig-info','p-ig-teaser','p-vk-teaser','presale-yt-expert','presale-rt-expert','presale-tt-expert']);
  const methodKind=n=>transfer.has(n.id)?'transfer':signup.has(n.id)?'signup':information.has(n.id)?'information':'offer';
  const titles={
    transfer:'Переход к другой площадке — не оформление заказа',
    signup:'Запись в лист ожидания — не покупка',
    information:'Просмотр информации о курсе — не покупка',
    offer:'Предложение предпродажи — оплата не подтверждена'
  };
  const notes={
    transfer:'Пользователь получил адрес другого канала либо возможность посмотреть копию публикации. Подписка, переход и покупка не происходят автоматически. Публикацию на новой площадке оценивают отдельно.',
    signup:'Человек может оставить запрос на уведомление. Этот этап не создаёт подтверждённый заказ и не доказывает согласие на последующую рекламную рассылку. Адресные рекламные предложения требуют предварительного согласия.',
    information:'Ссылка ведёт к сведениям о программе или авторе. По одному переходу нельзя установить, возникла ли покупка или даже намерение купить. Отдельную рекламную квалификацию исходного материала не пропускают.',
    offer:'Показан маршрут к предложению курса и условиям предпродажи. Ни заказ, ни предоплата, ни выдача чека этим маршрутом не подтверждены. Обязанности по сделке проверяются отдельно.'
  };
  const sources='Статус конкретной публикации зависит от содержания, площадки, даты и обстоятельств. Маркировка требуется только при наличии соответствующей рекламы. Наличие платного формата или договорённости не отменяет специальных запретов.';
  function create({D,S,esc,formNote,fineRows}) {
    function kind(n){return methodKind(n);}
    function destination(n,k) {
      const p=D.places[k];
      if(!p)throw Error('PRESALE-UI: missing destination '+k);
      const x={...p,id:k};
      const type=kind(n);
      x.routeResult=type;
      x.fines=[];
      x.check=[];
      if(type==='transfer'){
        const copy=['presale-yt-move','presale-tt-move'].includes(n.id);
        x.name=k==='vk'?(copy?(n.id==='presale-tt-move'?'VK Клипы (копия)':'VK Видео (копия)'):'Сообщество VK (переход)'):k==='rutube'?(copy?'Rutube (копия)':'Rutube (переход)'):k==='tg'?'Telegram-канал (переход)':p.name;
        x.short=copy?'Размещение копии; переход и покупка не подтверждены.':'Переход аудитории не подтверждён. Заказ и оплата — отдельные действия.';
        x.details='Здесь рассматривается размещение копии или справочная ссылка на канал. Переход и продажа не гарантированы.';
        x.can=['Проверить URL и оформление следующего канала','Отдельно оценить новую публикацию'];
        x.cannot=['Считать ссылку или повторную публикацию состоявшимся заказом','Переносить маркировку исходного рекламного креатива автоматически'];
      } else if(type==='signup'){
        x.name=k==='gc'?'GetCourse: форма ожидания':k==='plsite'?'Страница записи в лист ожидания':p.name;
        x.short='Запрос уведомления, не оплата. Согласие на рекламу проверяется отдельно.';
        x.details='Здесь пользователь только записывается для получения конкретного уведомления. Последующие рекламные рассылки требуют предварительного доказуемого согласия.';
        x.can=['Сообщить, какое уведомление запрошено','Зафиксировать условия согласия на рекламные письма при их наличии'];
        x.cannot=['Приравнивать запись к оплате','Считать сам факт записи согласием на любую рекламу'];
      } else if(type==='information'){
        x.name=k==='plsite'?'Страница с информацией о курсе':p.name;
        x.short='Открытие справочной страницы; заказ ещё не оформлен.';
        x.details='Переход показывает только доступ к сведениям. Если на странице появляется самостоятельный рекламный материал, его проверяют отдельно. Никакое действие по оплате не подтверждено.';
        x.can=['Дать корректную справочную информацию','Проверить соответствие исходного материала содержанию страницы'];
        x.cannot=['Считать просмотр страницы покупкой','Считать наличие цены автоматическим доказательством рекламы'];
      } else {
        x.name=k==='prepay'?'Страница условий предоплаты':k==='plsite'?'Страница предложения курса':p.name;
        x.short='Предложение доступно; заказ или платеж не подтверждён.';
        x.details='Показывается страница с предложением курса. Схема рекламы не отслеживает заказ и не подтверждает списание денег. Содержание и обещания в предложении должны быть достоверными; вопросы чеков, оферты и возврата проверяются отдельно.';
        x.can=['Проверить правдивость сведений о программе и дате старта','Сверить фактический путь к условиям предложения'];
        x.cannot=['Объявлять сам переход состоявшейся предоплатой','Подменять юридический аудит рекламы аудитом договорных условий'];
      }
      return x;
    }
    function hint(n){
      const type=kind(n);
      if(type==='transfer')return 'куда ведёт ссылка или где размещена копия (покупка не подтверждается)';
      if(type==='signup')return 'куда попадает запрос уведомления — без оплаты';
      if(type==='information')return 'где находится информация о курсе — не оформление заказа';
      return 'какая страница предложения открывается — не подтверждение оплаты';
    }
    const source=(n,origin)=>rootNotice(n,origin);
    function rootNotice(n,origin){return window.Goal2V45?window.PromotionAudit?.sourceNotice('presale',origin,n,S):null;}
    const offerChecks=type=>type==='offer'?(window.Goal2V45?.offerChecks||[]):[];
    const unique=xs=>[...new Set(xs)];
    function out(n,p,origin){
      const type=kind(n);
      const li=a=>'<ul>'+unique(a).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>';
      const actual=source(n,origin),checks=offerChecks(type),h=window.Goal2V45?.guides[n.id];
      const fines=(n.fines||[]).filter(k=>D.fines[k]);
      const finePart=fines.length?
        '<section class="note"><h3>Условные рекламные риски</h3><p>Следующие основания ответственности применимы только при установленном нарушении, а не из-за перехода по ссылке.</p>'+formNote()+fineRows(fines)+'</section>':
        '<p class="sub">Суммы штрафов этому информационному переходу автоматически не назначаются.</p>';
      return (actual&&origin.id==='bloggers'?'<section class="note attention"><h3>'+esc(actual.title)+'</h3><p>'+esc(actual.message)+'</p></section>':'')+'<section class="note attention"><h3>Исходная площадка: '+esc(origin.name)+'</h3><p>'+esc(origin.details||'')+'</p></section>'+
        '<section class="note"><h3>Условия выбранного способа</h3><p>'+esc(n.details||'')+'</p></section>'+
        '<section class="note"><h3>'+esc(titles[type])+'</h3><p>'+esc(notes[type])+'</p><p>'+esc(sources)+'</p></section>'+
        '<div class="row" style="align-items:stretch">'+
        '<section class="big" style="background:var(--g)"><h3>Что проверить</h3>'+li((n.here?.can||[]).concat(p.can||[]))+'</section>'+
        '<section class="big" style="background:var(--r)"><h3>Чего избегать</h3>'+li((n.here?.cannot||[]).concat(p.cannot||[]))+'</section>'+
        '</div>'+(checks.length?'<section class="note"><h3>Дополнительная проверка предпродажи</h3>'+li(checks)+'</section>':'')+(h?.technical?'<section class="note"><h3>Техническая проверка</h3><p>'+esc(h.technical)+'</p></section>':'')+finePart;
    }
    function summary(n,p,formName,origin){
      const type=kind(n);
      const actual=source(n,origin),checks=offerChecks(type),h=window.Goal2V45?.guides[n.id];
      const blocks=[
        ['Исходная площадка и её правовой режим',[origin.name,origin.details||'']],
        ['Особенности выбранного способа',[n.details||'']],
        ['Результат выбранного маршрута',[titles[type],notes[type],sources]],
        ['Что проверить',unique((n.here?.can||[]).concat(p.can||[]))],
        ['Чего избегать',unique((n.here?.cannot||[]).concat(p.cannot||[]))],
        ['Возможная рекламная ответственность (только при установленном нарушении)',(n.fines||[]).filter(k=>D.fines[k]).map(k=>D.fines[k].title+': '+D.fines[k].law)]
      ];
      if(actual&&origin.id==='bloggers')blocks.unshift(['Фактическая площадка блогера',[actual.title,actual.message]]);
      if(checks.length)blocks.push(['Дополнительная проверка предпродажи',checks]);
      if(h?.technical)blocks.push(['Техническая проверка',[h.technical]]);
      return {title:'Предпродажа курса · '+formName,path:origin.name+' → '+n.name+' → '+p.name,blocks,
        legal:(window.Goal2V45?'Рабочая редакция v45, на согласовании. ':'')+sources+' Эта проверка маршрута не является юридическим заключением и не подтверждает оплату.'};
    }
    return {kind,destination,hint,out,summary};
  }
  window.PresaleUI={create,methodKind};
})();
