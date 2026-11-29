/* Доступ к содержимому сайта — отдельная продуктовая модель, не PDF/печать/подписка.
 * Технический тест, не проверяет реальную систему авторизации или платежей. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',c={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js','desktop-board.js','book-ui.js','instagram-codeword-flow.js']){
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),c,{filename:file});
}
const D=c.window.SCHEMA,page=fs.readFileSync(root+'index.html','utf8');
assert(page.includes('id="product"')&&page.includes('value="site_access"'),'Нет отдельного выбора модели доступа');
assert(page.includes("S.product = e.target.value === 'site_access'"),'Нет изменения продукта при выборе');
assert(page.includes("'skhema-state-all'"),'Не используется сохранение общего состояния');
assert(page.includes("$('#product').value = S.product"),'Выбор продукта не восстанавливается в интерфейсе');
const a=D.start.book.find(n=>n.id==='site'),b=a.children.find(n=>n.id==='book-site-page');
assert(a&&b,'Сценарий собственной страницы исчез');
const S={goal:'book',scope:'promotion',form:D.forms[0].id,format:'file',product:'site_access',
  sample:true,salePlace:'site',saleChosen:true,path:['site',b.id,'site'],publisher:''};
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const curForm=()=>D.forms.find(f=>f.id===S.form);
const bookUI=c.window.BookUI.create({D,S,esc,curForm,saveBar:()=>''});
const destination={...D.bookPlaces.site,id:'site'};
const asText=b=>JSON.stringify(b);
const blocks=bookUI.summaryBlocks(b,destination,a);
const contentText=asText(blocks);
assert(contentText.includes('Гигиена беременности'),'Модель доступа не названа');
assert(contentText.includes('Покупатель')||contentText.includes('Читатель'),'Нет описания получения доступа');
assert(contentText.includes('содержимому сайта'),'Доступ к содержимому не определён');
assert(!/PDF|скачать книгу|доставлена книга|оформлена подписка/i.test(contentText),'Модель доступа ошибочно стала файлом или подпиской');
assert(blocks.some(x=>x[0]==='Путь до оформления заказа'),'Собственный сайт должен иметь путь до оформления доступа');
assert(blocks.some(x=>x[0]==='Бесплатный фрагмент'),'Вариант открытого ознакомления потерян');
assert(contentText.includes('HTML-разделы'),'Открытое ознакомление подменено пересылкой файла');
Object.assign(c,{D,S,esc,curForm,bookUI,saveBar:()=>'',routeMode:'all',fv:x=>x.ip||x.self||''});
const routeStart=page.indexOf('const place ='),routeEnd=page.indexOf('\nfunction card(',routeStart);
const sumStart=page.indexOf('function summaryParts()'),sumEnd=page.indexOf('/* Скачивание файла:',sumStart);
assert(routeStart>=0&&routeEnd>routeStart&&sumStart>=0&&sumEnd>sumStart,'Не найдены функции пути/итога');
vm.runInNewContext(page.slice(routeStart,routeEnd)+'\n'+page.slice(sumStart,sumEnd)+
 '\nglobalThis.actualChain=chain; globalThis.actualSummary=summaryParts;',c);
const route=c.actualChain(),out=c.actualSummary();
assert.equal(route.length,3,'Переход к собственному сайту не завершён');
assert(out.blocks.some(x=>x[0]==='Модель продукта'),'Модель доступа отсутствует в итоговом экспорте');
assert(out.blocks.some(x=>x[0]==='Путь до оформления заказа'),'Нет результата оформления доступа');
assert(!/PDF|скачать книгу|доставлена книга|оформлена подписка/i.test(asText(out.blocks)),
 'В итоговом экспорте модель сайта заменена файлом/подпиской');
S.scope='sale';S.salePlace='site';
const siteSale=bookUI.summary();
assert(siteSale.blocks.some(x=>x[0]==='Модель продукта'),'В режиме продажи модель не указана');
S.salePlace='market';
const marketplace=bookUI.summary();
assert(marketplace.blocks.some(x=>x[0]==='Доступ к содержимому сайта: внешний сервис не подтверждён'),
 'Внешний сервис ошибочно признан подтверждённым продавцом доступа');
assert(!marketplace.blocks.some(x=>x[0]==='Путь до оформления заказа'),
 'Внешняя карточка ошибочно стала продажей доступа');
S.scope='promotion';S.path=['instagram','word'];
assert.equal(c.window.InstagramCodewordFlow.active(S,'all'),false,
 'Сценарий с отправкой PDF не должен применяться к доступу на сайт');
// HTML export and printable review are independent of delivery of the paid content.
const exportStart=page.indexOf('/* Скачивание файла:',sumEnd);
const exportEnd=page.indexOf('/* Календарь обязанностей',exportStart);
assert(exportStart>=0&&exportEnd>exportStart,'Не найден экспорт итогов');
S.scope='sale';S.salePlace='site';S.path=['site',b.id,'site'];
const saved=[],prints=[],printNode={innerHTML:''},message={textContent:''};
c.window.claude={use:async()=>({save:async x=>saved.push(x)})};
c.window.print=()=>prints.push(printNode.innerHTML);
c.document={querySelector:()=>message};
c.$=()=>printNode;
vm.runInNewContext(page.slice(exportStart,exportEnd),c);
async function checkExport(){
 await c.saveResult('file');
 c.saveResult('print');
 assert.equal(saved.at(-1).filename,'itog-skhemy.html');
 for(const exported of [saved.at(-1).data,prints.at(-1)]){
   assert(exported.includes('Гигиена беременности')&&exported.includes('содержимому сайта'),
     'Экспорт теряет модель доступа');
   assert(exported.includes('Модель продукта'),'Экспорт потерял описание продукта');
   assert(!exported.includes('Памятка PDF'),'Экспорт подменяет доступ файлом');
 }
 assert.equal(message.textContent,'Файл сохранён.');
 console.log(JSON.stringify({model:'site_access',siteRoute:true,summary:true,sale:true,
   sample:'HTML',marketplace:'conditional',codewordPdfTutorial:'not-applicable',exports:2}));
}
checkExport().catch(e=>{console.error(e);process.exitCode=1;});