'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../collaboration-v78.js'),'utf8'),ctx);const C=ctx.window.CollaborationV78;
const tests=["v83_legal_A_finish","v84_legal_B","v85_legal_C","v86_legal_D","v87_legal_E","v88_legal_F","v89_legal_G"];
const additions={
  "v84_legal_B|БАД: соглашение без оплаты": {
    "benefitMedical": "none",
    "medTarget": "bad"
  },
  "v85_legal_C|Медработник: оплаченный комментарий производителя БАД": {
    "benefitMedical": "money"
  },
  "v85_legal_C|Медработник: договор о рекомендации пациентам без оплаты": {
    "benefitMedical": "none",
    "medTarget": "bad"
  },
  "v86_legal_D|Медработник: оплачиваемая реклама БАД": {
    "benefitMedical": "money"
  },
  "v87_legal_E|Медработник: оплачиваемая реклама БАД": {
    "benefitMedical": "money"
  },
  "v88_legal_F|Обязательная рекомендация БАД пациентам": {
    "medTarget": "bad"
  },
  "v89_legal_G|Медработник: образцы БАД пациентам": {
    "medSampleTarget": "bad"
  },
  "v89_legal_G|Фармработник: образцы лекарств населению": {
    "medSampleTarget": "drug"
  },
  "v89_legal_G|Медработник: реальный педагогический доклад": {
    "medExceptionCheck": "ok"
  },
  "v89_legal_G|Медработник: обязательная рекомендация без публикации": {
    "medTarget": "bad"
  }
};
const extract=function extract(t,idx){
 if(idx<3){
  let x=t.slice(t.indexOf("const base="));const end=x.indexOf(idx===0?"assert.equal(C.SCENARIOS.length":"const forms=");if(end<0)throw Error("end");x=x.slice(0,end);
  const a=x.indexOf("const rows=[];const check="),b=x.indexOf("\n",a);
  if(a<0||b<0)throw Error("check");
  x=x.slice(0,a)+`const check=(name,s,p,o,v,want,form='ip',pattern)=>{cases.push({name,s,p,o,values:{...base,...v},want,form,pattern:pattern?.source});return {blocks:[['Сроки учёта',['30 календарных авторских видеороликов']]]}};`+x.slice(b);
  return new Function("const cases=[];const assert=()=>{};"+x+"\nreturn cases;")();
 }
 const x=t.slice(t.indexOf("const base="),t.indexOf("const run="));const vals=new Function(x+"\nreturn {base,cases};")();
 return vals.cases.map(([name,s,p,o,v,want,form=idx===5?"ano":"ip"])=>({name,s,p,o,values:{...vals.base,...v},want,form}));
};
const evaluate=function evaluate(C,items,additions){
 const results=[];
 for(const item of items){
  const values={...item.values};
  const adapt={promotionKind:'none',reciprocalCheck:'ok'};
  if(item.s.startsWith("А")&&item.form!=="ip"&&values.pay!=="none")adapt.statusCheck="ok";
  const rt={path:[item.o,item.s,item.p],values:{...adapt,...values}};
  const before=C.inspect(rt,item.form);
  const extra=additions[item.file+"|"+item.name]||{};
  const r=C.inspect({...rt,values:{...rt.values,...extra}},item.form);
  const patternOk=!item.pattern||new RegExp(item.pattern).test(JSON.stringify(r?.blocks||[]));
  const match=r?.severity===item.want&&patternOk;
  results.push({...item,adapt,extra,before:before?.severity,actual:r?.severity,match,patternOk,reason:r?.blocks?.[0]?.[1]});
 }
 return results;
};
const items=tests.flatMap((file,idx)=>extract(fs.readFileSync(path.resolve(__dirname,file+'.test.cjs'),'utf8'),idx).map(x=>({...x,file})));const results=evaluate(C,items,additions);const failures=results.filter(x=>!x.match);if(items.length!==351||failures.length)throw Error(JSON.stringify(failures));console.log(JSON.stringify({total:items.length,matched:results.length,additionalFacts:results.filter(x=>Object.keys(x.extra).length).length}));
