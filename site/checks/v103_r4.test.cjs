'use strict';
// node checks/v103_r4.test.cjs — decision rules and UI event handlers, no browser required.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const D=require('../organic-models.js');
const facts={result:'yes',pay:'work',rights:'yes',profession:'ordinary',object:'ordinary'};
const post={who:'own',platform:'vk',purpose:'promote',obligation:'publish',sponsor:'no',
  resource:'clear',registry:'clear',medimage:'clear',accent:'no',editorial:'yes'};
const check=(f={},u={},extra={})=>D.evaluate({format:'ugc',model:'production',mode:'public',
  facts:{...facts,...f},uses:[{...post,...u}],...extra});
const cases=[
  [{},{resource:'blocked'},'resource',/другой ресурс/],
  [{},{registry:'missing'},'registry',/включения страницы/],
  [{object:'prohibited'},{},'object',/Откажитесь от рекламы/],
  [{},{medimage:'forbidden'},'image',/Уберите этот образ/]
];
for(const [f,u,code,action] of cases){
  const res=check(f,u).results[0];
  assert.equal(res.risk,'r');
  assert.deepEqual(res.issues.map(x=>x.code),[code]);
  assert.match(res.issues[0].action,action);
}
const multi=check({object:'prohibited'},{registry:'missing',resource:'blocked',medimage:'forbidden'});
assert.deepEqual(multi.results[0].issues.map(x=>x.code),['resource','registry','object','image']);
assert.equal(check({},{platform:'site',registry:'missing'}).results[0].risk,'y');
assert.deepEqual(check({},{platform:'site',registry:'unknown'}).pending,[]);
assert.deepEqual(check({},{medimage:'unknown'}).pending.map(x=>x.key),['medimage']);
assert.deepEqual(check({},{accent:'unknown',editorial:'unknown'}).pending,[]);
assert.deepEqual(check({},{purpose:'info',medimage:'forbidden'}).results[0].issues,[]);
for(const platform of ['instagram','youtube','tg']){
  const info=check({},{platform,purpose:'organic',obligation:'none'}).results[0];
  assert.equal(info.risk,'y');
  assert.equal(info.issues[0].code,'platform');
  assert.equal(check({},{platform}).results[0].risk,'r');
}
const combined=check({}, {}, {uses:[post,{...post,registry:'missing'},{...post,who:'client',medimage:'unknown'}]});
assert.deepEqual(combined.results.map(x=>x.risk),['y','r','y']);
assert.equal(new Set(combined.results.map(x=>x.title)).size,3);
assert.deepEqual(combined.pending.map(x=>x.index),[2]);
assert.equal(check({pay:'exposure'}, {}, {mode:'private'}).results[0].issues[0].code,'exposure');
let privatePairs=0;
for(const f of D.formats) for(const m of D.options(f.id)){
  const privateUse={mode:'private',format:f.id,model:m.id};
  const normal=check({}, {registry:'missing'},privateUse);
  assert.equal(normal.risk,'g');
  const restricted=check({object:'prohibited'}, {registry:'missing'},privateUse);
  assert.equal(restricted.risk,'y');
  assert.equal(restricted.results.length,1);
  assert.equal(restricted.results[0].issues[0].code,'object');
  assert.match(restricted.results[0].notes.join(' '),/доказана его вина/);
  privatePairs++;
}
assert.equal(privatePairs,43);

// Exercise the actual UI in a minimal DOM fixture. Layout and native printing are not tested here.
function app(storage={}){
  const nodes={},handlers={},events={},focused=[],details={};
  function el(s){
    return nodes[s]??={hidden:true,textContent:'',innerHTML:'',focus(){},addEventListener:(k,fn)=>handlers[s+k]=fn};
  }
  const doc={documentElement:{dataset:{}},querySelector:el,querySelectorAll:()=>[],
    addEventListener:(k,fn)=>events[k]=fn,getElementById(id){
      assert.ok(el('#facts').innerHTML.includes('id="'+id+'"'),'unreachable input '+id);
      return {closest:()=>details,focus(){focused.push(id)},scrollIntoView(){}};
    }};
  const ctx={window:{OrganicModels:D,scrollTo(){}},document:doc,
    localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../organic-ui.js'),'utf8'),ctx);
  const click=(dataset={},id='')=>events.click({target:{closest:()=>({dataset,id})}});
  function change(scope,k,value,idx=0){
    events.change({target:{dataset:{[scope]:k,idx},value,closest:()=>['who','platform'].includes(k)}});
    assert.ok(el('#result').hidden);
  }
  const fill=(scope,values,idx)=>Object.entries(values).forEach(([k,v])=>change(scope,k,v,idx));
  function run(){
    assert.ok(!el('#evaluate').disabled);
    el('#evaluate').onclick();
    const html=el('#result').innerHTML;
    for(const match of html.matchAll(/data-question="([^"]+)"/g)){
      const question=match[1];
      handlers['#resultclick']({target:{closest:()=>({dataset:{question}})}});
      assert.equal(focused.at(-1),question);
      assert.equal(details.open,true);
    }
    return html;
  }
  return {el,click,change,fill,run,storage};
}
const a=app();
a.click({select:'format',id:'ugc'});
a.click({select:'model',id:'production'});
a.change('mode','mode','public');
assert.ok(a.el('#evaluate').disabled);
a.change('use','platform','vk');
assert.match(a.run(),/Что осталось выяснить/);
a.fill('fact',facts);
a.fill('use',post);
assert.doesNotMatch(a.run(),/Что осталось выяснить/);
a.change('use','medimage','unknown');
assert.match(a.run(),/data-question="use-medimage-0"/);
a.change('use','medimage','forbidden');
a.click({},'add');
assert.ok(a.el('#evaluate').disabled);
a.fill('use',{...post,registry:'missing'},1);
const result=a.run();
assert.match(result,/Размещение 1 · Автор → ВКонтакте[\s\S]*Уберите этот образ[\s\S]*Размещение 2 · Автор → ВКонтакте[\s\S]*Дождитесь включения/);
assert.doesNotMatch(result,/выбрать допустимую площадку/);
a.change('use','platform','site',1);
assert.doesNotMatch(a.el('#facts').innerHTML,/id="use-registry-1"/);
assert.doesNotMatch(a.run(),/включения страницы/);
a.change('use','platform','vk',1);
assert.match(a.run(),/data-question="use-registry-1"/);
a.change('mode','mode','private');
a.change('fact','object','prohibited');
assert.match(a.run(),/Рекламопроизводитель/);
assert.doesNotMatch(a.run(),/Размещение 1|data-question="use-/);
a.change('mode','mode','public');
assert.match(a.run(),/Размещение 2/);
a.change('fact','profession','medical');
a.change('fact','company','regulated');
assert.match(a.run(),/data-question="fact-medwork"/);
a.change('fact','pay','none');
assert.doesNotMatch(a.run(),/data-question="fact-medwork"/);
a.change('fact','patient','yes');
assert.match(a.run(),/data-question="fact-medwork"/);
const restored=app(a.storage);
assert.equal(restored.run(),a.run());
const previous={format:'ugc',model:'production',facts,mode:'public',uses:[post]};
const r3={'organic-v103-r3':JSON.stringify({state:previous,scenarios:{},lastModels:{}})};
const migrated=app(r3);
assert.match(migrated.run(),/data-question="use-medimage-0"/);
assert.doesNotMatch(migrated.run(),/data-question="use-registry-0"/);
migrated.el('#reset-top').onclick();
assert.ok(app(r3).el('#conditions').hidden);
console.log(JSON.stringify({privatePairs,distinctBanReasons:cases.length,combinedReasons:multi.results[0].issues.length,uiFixture:'passed',migration:'passed'}));
