(function(){'use strict';const D=window.OrganicModels,$=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blank=()=>({format:'',model:'',mode:'unknown',facts:{result:'unknown',pay:'unknown',rights:'unknown',profession:'unknown',company:'unknown',medwork:'unknown',patient:'unknown',object:'unknown'},uses:[],publicDraft:[]});
const storageKey='organic-v103-r4';let state=blank(),scenarios={},lastModels={};
const clone=x=>JSON.parse(JSON.stringify(x));const key=(f,m)=>f+'::'+m;
function normalize(v){const b=blank();if(!v||!D.formats.some(f=>f.id===v.format))return b;const m=D.options(v.format).some(m=>m.id===v.model)?v.model:'';const rows=a=>Array.isArray(a)?a.filter(u=>u&&['own','client'].includes(u.who)).map(u=>({...rowUse(u.who),...u})):[];return {...b,format:v.format,model:m,mode:['public','private','unknown'].includes(v.mode)?v.mode:'unknown',facts:{...b.facts,...v.facts},uses:v.mode==='public'?rows(v.uses):[],publicDraft:rows(v.publicDraft)};}
function stash(){if(state.format&&state.model){scenarios[key(state.format,state.model)]=clone(state);lastModels[state.format]=state.model;}}
function save(){stash();try{localStorage.setItem(storageKey,JSON.stringify({state,scenarios,lastModels}));}catch(e){}}
function restore(){
  try{
    const read=k=>JSON.parse(localStorage.getItem(k)||'null');
    const saved=read(storageKey);
    const previous=saved||read('organic-v103-r3');
    const old=previous?null:read('organic-v103-r2');
    if(!previous&&!old)return;
    const migrate=value=>{
      const v=normalize(value);
      for(const row of [...v.uses,...v.publicDraft]){
        if(old)row.resource=row.registry='unknown';
        if(!D.asksRegistry(row.platform))row.registry='unknown';
        // r3 did not ask about pharmacy worker imagery.
        if(!saved && row.medimage==='clear')row.medimage='unknown';
      }
      return v;
    };
    state=migrate(previous?previous.state:old);
    for(const entry of Object.values(previous?.scenarios||{})){
      const v=migrate(entry);
      if(v.format&&v.model)scenarios[key(v.format,v.model)]=v;
    }
    lastModels=previous?.lastModels||{};
    if(!saved)save();
  }catch(e){state=blank();scenarios={};lastModels={};}
}
function switchScenario(f,m){stash();state=m?normalize(scenarios[key(f,m)]||{...blank(),format:f,model:m}):{...blank(),format:f};}
const yn=[['unknown','Не уточнено'],['yes','Да'],['no','Нет']];const opts=(a,v)=>a.map(([k,n])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(n)}</option>`).join('');const field=(key,label,a,v,scope='fact',idx='')=>`<div class="field"><label>${esc(label)}<select id="${scope}-${esc(key)}${idx===''?'':'-'+idx}" data-${scope}="${esc(key)}" data-idx="${idx}">${opts(a,v)}</select></label></div>`;
const pOpts=[['','Выберите площадку'],...D.platforms.filter(p=>p.mode!=='private').map(p=>[p.id,p.id==='site'?'Сайт или онлайн-школа вне соцсетей':p.name])];const rowUse=who=>({who,platform:'',purpose:'unknown',obligation:'unknown',sponsor:'unknown',accent:'unknown',editorial:'unknown',resource:'unknown',registry:'unknown',medimage:'unknown'});
restore();
const sect=(t,s)=>`<h3>${esc(t)}</h3><p>${esc(s)}</p>`;const card=(x,key,desc)=>`<article class="opt ${state[key]===x.id?'sel':''} ${key==='model'?(x.rank===2?'primary-model':'secondary-model'):''}"><button type="button" class="pick" data-select="${key}" data-id="${x.id}" aria-pressed="${state[key]===x.id}">${key==='model'?`<span class="model-rank">${x.rank===2?'Основная модель':'Дополнительная модель'}</span>`:''}<b>${esc(x.name)}</b><small>${esc(desc)}</small></button><button type="button" class="details" data-detail="${key}" data-id="${x.id}">Подробнее</button></article>`;
function syncMessage(){const el=$('#status'),local=$('#conditions-status'),active=!$('#conditions').hidden;el.hidden=!el.textContent||active;local.hidden=!local.textContent||!active;}
function message(text){$('#status').textContent=text;$('#conditions-status').textContent=text;syncMessage();}
function invalidate(){const wasVisible=!$('#result').hidden;$('#result').hidden=true;$('#result').innerHTML='';message(wasVisible||$('#status').textContent.startsWith('Условия изменены.')?'Условия изменены. Получите решение повторно.':'');save();}
function updateReady(){const ready=state.mode==='private'||(state.mode==='public'&&state.uses.length>0&&state.uses.every(u=>u.platform));$('#evaluate').disabled=!ready;$('#evaluate').title=ready?'':'Выберите способ использования и площадку каждого размещения.';const hint=$('#ready-hint');if(hint)hint.textContent=ready?'':state.mode==='public'?'Выберите площадку для каждого размещения или добавьте размещение.':'Выберите способ использования результата.';}
function refresh(selector){const y=window.scrollY,x=window.scrollX;const open=new Set([...document.querySelectorAll('details[data-extra][open]')].map(e=>e.dataset.extra));render();for(const el of document.querySelectorAll('details[data-extra]'))if(open.has(el.dataset.extra))el.open=true;const target=selector&&document.querySelector(selector);target?.focus({preventScroll:true});window.scrollTo(x,y);}
function render(){const f=D.formats.find(x=>x.id===state.format),m=D.options(state.format).find(x=>x.id===state.model);$('#formats').innerHTML=D.formats.map(x=>card(x,'format',x.short)).join('');$('#models').innerHTML=f?D.options(f.id).map(x=>card(x,'model',x.example)).join(''):'<p class="muted">Выберите формат.</p>';$('#proposal').hidden=$('#use').hidden=$('#conditions').hidden=!m;syncMessage();if(!m){updateReady();return;}
$('#proposal').innerHTML=`<h3>Что предложить компании</h3><p><b>${esc(state.facts.object==='prohibited'?'Проверьте задание до начала работы. Реклама этого объекта запрещена.':m.example)}</b></p>${sect('За что обычно платят в этой модели',m.pay)}${sect('Результат',m.result)}${sect('Публичная деятельность',m.public)}${sect('Варианты расчёта',m.id==='license'?'Фиксированная плата, периодические платежи или роялти за использование произведения.':m.id==='ongoing'?'Периодическая оплата за согласованный объём самостоятельной работы.':'Фиксированная плата, оплата за единицу результата или по этапам; условия должны соответствовать реальной работе.')}`;
$('#use').innerHTML=field('mode','Способ использования',[['unknown','Не уточнено'],['public','Публикация автором и/или заказчиком'],['private','Только закрытая передача']],state.mode,'mode')+(state.mode==='public'?state.uses.map((u,i)=>`<div class="use-row"><h3>Размещение ${i+1}</h3>${field('who','Кто публикует',[['own','Автор'],['client','Заказчик']],u.who,'use',i)}${field('platform','Площадка',pOpts,u.platform,'use',i)}<button type="button" class="details" data-remove="${i}">Удалить размещение</button></div>`).join('')+'<button type="button" class="nav" id="add">+ Добавить размещение</button>':'');
const a=state.facts;const ff=(k,l,o)=>field(k,l,o,a[k]);let html=ff('result','Компания получает самостоятельный результат работы?',yn)+ff('pay','За что платит компания?',[['unknown','Не уточнено'],['work','Работа или права'],['exposure','Показ / охват / продвижение'],['barter','Товар или иное благо'],['none','Без вознаграждения']])+ff('rights','Согласованы права, использование и изображение (если применимо)?',yn)+ff('profession','Профессиональный статус',[['unknown','Не уточнено'],['ordinary','Специальные ограничения не выявлены'],['medical','Медицинский работник / руководитель медорганизации'],['pharma','Фармацевтический работник / руководитель аптечной организации']])+ff('object','Объект',[['unknown','Не уточнено'],['ordinary','Обычный товар / услуга'],['special','Регулируемый объект'],['prohibited','Реклама объекта запрещена']]);
if(D.hasProfession(a)){
  html+=ff('company','На компанию распространяется ст. 74 закона № 323-ФЗ (лекарства, БАД, медизделия и др.)?',[
    ['unknown','Не уточнено'],['ordinary','Нет'],['regulated','Да']
  ]);
  if(D.asksWork(a))html+=ff('medwork','Характер работы',[
    ['unknown','Не уточнено'],['teaching','Педагогическая деятельность'],['science','Научная деятельность'],
    ['clinical','Клиническое исследование или испытание в установленном порядке'],['other','Иная работа']
  ]);
  html+=ff('patient',a.profession==='pharma'?'Есть соглашение предлагать населению определённые лекарства или медицинские изделия компании?':
    'Есть договорённость с компанией рекомендовать или назначать пациентам её лекарства, БАД или медицинские изделия?',yn);
}
if(state.mode==='public')for(const [i,u] of state.uses.entries()){
  const uf=(k,l,o)=>field(k,l,o,u[k],'use',i);
  const place=D.platforms.find(p=>p.id===u.platform)?.name||'площадка не выбрана';
  html+='<fieldset class="publication"><legend>Размещение '+(i+1)+' · '+(u.who==='own'?'Автор':'Заказчик')+' → '+esc(place)+'</legend>'+
    uf('purpose','Назначение материала',[
      ['unknown','Не уточнено'],['info','Самостоятельная информационная или аналитическая задача'],
      ['organic','Органичное использование в произведении без рекламного сообщения'],['promote','Продвижение товара или компании']])+
    uf('obligation','Обязательства по публикации',[
      ['unknown','Не уточнено'],['none','Нет обязательной публикации или продвижения'],
      ['publish','Публикация без обязательного продвижения'],['promotion','Обязательное рекламное продвижение или показ']])+
    uf('sponsor','Упоминание спонсора',[
      ['unknown','Не уточнено'],['no','Нет рекламного представления'],
      ['disclosure','Раскрытие финансирования или участия'],['promo','Обязательное рекламное представление']]);
  if(!D.isAd(u))html+='<details class="publication-extra" data-extra="content-'+i+'"><summary>Дополнительные признаки содержания</summary><div class="extra-grid">'+
    uf('accent','Есть самостоятельные рекламные акценты или выделение преимуществ товара?',yn)+
    uf('editorial','Содержание сохраняет самостоятельную ценность и редакционную независимость?',yn)+'</div></details>';
  html+='<details class="publication-extra" data-extra="resource-'+i+'"><summary>Проверка площадки и специальных требований</summary><div class="extra-grid">'+
    uf('resource','Дополнительные запреты конкретного ресурса',[
      ['unknown','Не уточнено'],['clear','Проверены, не выявлены'],['blocked','Реклама запрещена']]);
  if(D.asksRegistry(u.platform))html+=uf('registry','Включение в перечень РКН для персональных страниц в соцсетях с аудиторией свыше 10 000 пользователей',[
    ['unknown','Не уточнено'],['clear','Не требуется / включение подтверждено'],['missing','Требуется, но страница не включена']]);
  if(D.asksImage(u,a))html+=uf('medimage','Использование образа медицинского или фармацевтического работника в рекламе',[
    ['unknown','Не уточнено'],['clear','Не используется / применимо исключение'],['forbidden','Используется без законного исключения']]);
  html+='</div></details></fieldset>';
}
$('#facts').innerHTML=html;
updateReady();
}
let invoker;$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')||e.target.closest('.close'))$('#detail').close()});$('#detail').addEventListener('close',()=>invoker?.focus({preventScroll:true}));document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.select){const k=t.dataset.select;if(state[k]===t.dataset.id)return;if(k==='format'){const f=t.dataset.id,m=lastModels[f];switchScenario(f,D.options(f).some(x=>x.id===m)?m:'');}else switchScenario(state.format,t.dataset.id);invalidate();refresh(`[data-select="${k}"][data-id="${t.dataset.id}"]`);}else if(t.dataset.detail){const x=t.dataset.detail==='format'?D.formats.find(f=>f.id===t.dataset.id):D.options(state.format).find(m=>m.id===t.dataset.id);if(!x)return;invoker=t;$('#detail-body').innerHTML=`<div class="dh"><h2>${esc(x.name)}</h2><button class="close" aria-label="Закрыть">×</button></div>`+(t.dataset.detail==='format'?sect('Как устроено',x.mechanism)+sect('За что платят',x.pay)+sect('Нерекламный пример',x.good)+sect('Рекламный пример',x.bad):sect('Пример',x.example)+sect('Оплата',x.pay)+sect('Результат',x.result)+sect('Договор',x.contract)+sect('Публикация',x.public));$('#detail').showModal();$('#detail .close').focus({preventScroll:true});}else if(t.id==='add'){state.uses.push(rowUse('client'));invalidate();refresh('#use [data-use="platform"][data-idx="'+(state.uses.length-1)+'"]')}else if(t.dataset.remove!==undefined){state.uses.splice(Number(t.dataset.remove),1);invalidate();refresh('#add')}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.fact){const k=t.dataset.fact,prev=state.facts[k];state.facts[k]=t.value;if(k==='profession'&&prev!==t.value){for(const x of ['company','medwork','patient'])state.facts[x]='unknown';}if(k==='company'&&prev!==t.value){state.facts.medwork='unknown';state.facts.patient='unknown';}if(!D.asksWork(state.facts))state.facts.medwork='unknown';invalidate();if(['profession','company','pay','object','patient'].includes(k))refresh(`[data-fact="${k}"]`);}else if(t.dataset.mode){if(state.mode==='public')state.publicDraft=clone(state.uses);state.mode=t.value;state.uses=t.value==='public'?(state.publicDraft.length?clone(state.publicDraft):[rowUse('own')]):[];invalidate();refresh('[data-mode="mode"]');}else if(t.dataset.use){const k=t.dataset.use,i=Number(t.dataset.idx),u=state.uses[i];if(!u)return;const prev=u[k];u[k]=t.value;if(['who','platform'].includes(k)&&prev!==t.value){u.resource='unknown';u.registry='unknown';}invalidate();if(['who','platform','purpose','obligation','sponsor','accent'].includes(k))refresh(`${t.closest('#use')?'#use':'#facts'} [data-use="${k}"][data-idx="${i}"]`);}});$('#facts').addEventListener('submit',e=>e.preventDefault());
const title={g:'Обычный порядок при условиях',y:'Нужны уточнения или проверка условий',r:'Запрет при указанных обстоятельствах'};
function line(n,x) {
  const issues=x.issues||[], notes=x.notes||[];
  const subhead=x.risk==='r'?'Почему нельзя и что делать':x.ad===false?'Если материал окажется рекламой':'Что нужно проверить';
  const detail=issues.length?
    '<h4>'+subhead+'</h4><ul class="issue-list">'+issues.map(z=>
      '<li><b>'+esc(z.reason)+'</b> '+esc(z.action)+'</li>').join('')+'</ul>':'';
  return '<div class="result-head '+x.risk+'"><b>'+esc(n)+'</b><span class="status-label '+x.risk+'">'+esc(title[x.risk])+
    '</span><p>'+(x.kind?esc(x.kind)+'. ':'')+esc(x.text)+'</p>'+detail+
    notes.map(t=>'<p>'+esc(t)+'</p>').join('')+(x.marking?'<p>'+esc(x.marking)+'</p>':'')+'</div>';
}
function pendingList(r) {
  if(!r.pending.length)return '';
  const groups=new Map();
  r.pending.forEach(({key,label,index})=>{
    const section=index==null?'По договорённости с компанией':r.results[index].title;
    if(!groups.has(section))groups.set(section,[]);
    const id=index==null?'fact-'+key:'use-'+key+'-'+index;
    groups.get(section).push('<li><button type="button" class="query-link" data-question="'+esc(id)+'">'+esc(label)+'</button></li>');
  });
  return '<div class="pending"><h3>Что осталось выяснить</h3><p class="screen-hint">Нажмите на вопрос, чтобы вернуться к нему.</p>'+
    [...groups].map(([heading,items])=>'<h4>'+esc(heading)+'</h4><ul>'+items.join('')+'</ul>').join('')+'</div>';
}
$('#result').addEventListener('click',event=>{
  const button=event.target.closest('button[data-question]');
  if(!button)return;
  const target=document.getElementById(button.dataset.question);
  if(!target)return;
  const box=target.closest('details');
  if(box)box.open=true;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center'});
});
$('#evaluate').onclick=()=>{
  if($('#evaluate').disabled)return;
  const r=D.evaluate(state);
  if(!r)return;
  message('');
  const restricted=state.facts.object==='prohibited';
  const example=restricted?'Уточните задание. Если речь идёт о рекламе этого объекта, откажитесь от рекламной части заказа.':r.model.example;
  const terms=r.pay.risk==='r'?'Откажитесь от запрещённого вознаграждения. Смена площадки не устраняет ограничение на оплату.':
    state.facts.pay==='none'?'Оплата не предусмотрена.':r.model.pay;
  const specific=r.work.risk==='r'?'<p>Исключите запрещённую договорённость с компанией до начала работы.</p>':'';
  $('#result').innerHTML='<h2>'+esc(r.format.name)+' → '+esc(r.model.name)+'</h2>'+
    '<h3>Раздельная правовая оценка</h3>'+line('Работа',r.work)+specific+line('Оплата',r.pay)+line('Права',r.rights)+
    r.results.map(x=>line(x.title,x)).join('')+pendingList(r)+
    sect('Предложение компании',example)+sect('Результат',r.model.result)+
    sect(state.facts.pay==='none'||r.pay.risk==='r'?'Условия оплаты':'За что обычно платят в этой модели',terms)+
    sect('Договор',r.model.contract)+sect('Особенности формата',r.format.contract)+
    sect('Как сохранить публичную деятельность',r.model.public)+
    sect('Что сохранить','Задание, договор, результат работы, подтверждение приёмки, права и все фактические публикации. При рекламе распределите обязанности по маркировке и передаче данных в ЕРИР.')+
    '<div class="pair"><div class="example">'+sect('Нерекламный пример',r.format.good)+'</div><div class="example">'+sect('Рекламный пример',r.format.bad)+'</div></div>'+
    '<p class="muted">Предварительная оценка для планирования на 2027 год. Редакция от 22.12.2026. Перед публикацией проверьте актуальные правила и статус площадки.</p><button class="nav" type="button" id="print-result">Печать / PDF</button>';
  $('#result').hidden=false;
  $('#print-result').onclick=()=>window.print();
};
function reset(){state=blank();scenarios={};lastModels={};invalidate();refresh('#reset-top');message('Выбор сброшен.');}$('#reset').onclick=reset;$('#reset-top').onclick=reset;
$('#sources').innerHTML='<ul class="legal-list">'+D.sources.map(([t,u,n])=>`<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a><p>${esc(n)}</p></li>`).join('')+'</ul>';let theme='auto';try{theme=localStorage.getItem('organic-theme')||'auto'}catch(e){}function setTheme(t){theme=['auto','light','dark'].includes(t)?t:'auto';if(theme==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=theme;document.querySelectorAll('button[data-theme]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.theme===theme)));try{localStorage.setItem('organic-theme',theme)}catch(e){}}document.querySelectorAll('button[data-theme]').forEach(x=>x.onclick=()=>setTheme(x.dataset.theme));setTheme(theme);render();})();
