/* Sale section for goals 2–10; preserves existing book UI and promotion topology. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const context={window:{}};
for(const name of ['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js','presale-legal.js','presale-platforms.js','promotion-audit.js','sale-audit.js','sale-ui.js'])
 vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
const D=context.window.SCHEMA,SaleUI=context.window.SaleUI;
assert.equal(Object.values(SaleUI.saleLegal).reduce((sum,g)=>sum+Object.keys(g).length,0),23);
const goalIds=D.goals.map(x=>x.id);
assert.equal(goalIds.length,10);assert.equal(Object.keys(SaleUI.locations).length,9);
assert.equal(JSON.stringify(goalIds.filter(x=>x!=='book')),JSON.stringify(Object.keys(SaleUI.locations)));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(html.includes('<script src="book-ui.js"></script>\n<script src="sale-audit.js"></script>\n<script src="sale-ui.js"></script>'));
assert(!html.includes("if (S.goal !== 'book') S.scope = 'promotion'"));
assert(!html.includes("o.disabled = S.goal !== 'book' && o.value !== 'promotion'"));
assert(html.includes("html = saleUI.renderStage(S.goal)"));
assert(html.includes("if (S.scope === 'sale') return saleUI.summary(S.goal,curForm().name)"));
assert(html.includes("const otherPlace=e.target.closest('[data-other-sale-place]')"));
// One D.goals catalog for both scopes; no second, divergent product list.
assert(html.includes('id="goal-label"'));
assert(html.includes("S.scope === 'sale' ? 'Что продаём' : 'Цель'"));
assert(html.includes("[...$('#goal').options].forEach"));
assert(html.includes('<b>Вид текстового продукта</b>'));
assert(html.includes('.book-settings[hidden]{display:none!important}'));
assert(html.includes("$('#book-settings').hidden = S.goal !== 'book'"));
const esc=s=>String(s).replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]));
const S={saleByGoal:{},scope:'sale',goal:'course',path:['vk','c-vk-post','csite']};
const u=SaleUI.create({D,S,esc,step:(n,t,h,b)=>`<section id="step-${n}"><h2>${t}</h2>${b}</section>`,saveBar:()=>'<button data-save="file">Экспорт</button>'});
let total=0;
for(const goal of goalIds.filter(x=>x!=='book')) {
  const opts=u.options(goal);assert(opts.length>0,goal+' must have places');
  assert(!u.selection(goal).place,'Selection must start empty for '+goal);
  for(const [id] of opts){
    assert(D.places[id],goal+'/'+id+' not grounded in data.js');
    const legal=u.placeLegal(goal,id);assert(legal?.requirement&&legal?.risk&&legal?.fix&&legal?.law,goal+'/'+id+' audit missing');
    u.set(goal,'place',id);u.set(goal,'mode','banner');
    const view=u.renderStage(goal),out=u.summary(goal,'ИП');
    assert(view.includes(legal.requirement)&&view.includes(legal.fix),'UI audit missing '+goal+'/'+id);
    assert(view.includes('Статья 8 закона № 38-ФЗ'),'Art.8 conditional check missing');
    assert(out.blocks.some(([label])=>label==='Правовое требование места продажи'),'Export missing review');
  }
  assert(u.set(goal,'place',opts[0][0]));
  assert(!u.selection(goal).mode,'place change should clear mode');
  assert(u.set(goal,'mode','info'));
  const stage=u.renderStage(goal),summary=u.summary(goal,'ИП');
  assert(stage.includes('step-3')&&stage.includes('Сведения о своём предложении'));
  assert(summary.blocks.some(b=>b[0]==='Границы модели'));
  assert(!summary.legal.includes('разрешена'));
  assert(u.set(goal,'mode','banner'));
  assert(u.summary(goal,'ИП').blocks.some(b=>b[1].some(x=>x.includes('erid'))));
  assert(!u.set(goal,'place','instagram'),'Cannot select unverified selling place');
  total+=opts.length;
}
S.goal='course';const before=S.saleByGoal.course.place;
u.set('presale','mode','partner');
assert.equal(S.saleByGoal.course.place,before,'Cross-goal selection leak');
assert(html.includes('S.path?.[2]'),'Promotion destination reuse lost');
console.log(JSON.stringify({status:'PASS',saleGoals:9,salePlaces:total,types:3,promotionGoals:10,bookUI:'preserved'}));
