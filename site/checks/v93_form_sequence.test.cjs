'use strict';
const fs=require('node:fs'),path=require('node:path');
const formSequence=function formSequence(src,test){
 const hs=test.slice(test.indexOf("const harness="),test.indexOf("\nconst run="));const hfn=new Function(hs+"\nreturn harness;")();
 const d=JSON.parse(test.match(/const \{base,chains,cases,priorCases,forms\}=(\{[^\n]+\});/)[1]);
 const results=[];
 for(const [name,form,actions,expected] of d.chains)for(let i=0;i<actions.length;i++){
  const a=actions[i],h=hfn(src,{active:true,group:'A',routes:{},included:[]},form),C=h.C,s=C.SCENARIOS.find(x=>x.id===a.path[1]),o=C.OBJECTS.find(x=>x.id===a.path[0]);
  h.ui.chooseGroup(s.group);for(const [j,id] of a.path.entries())h.click({pick:String(j),id});
  const tried=new Set(),log=[];let guard=0;
  while(++guard<100){
   const v=h.state().routes[s.group].values,fields=C.fields(s,v,o,a.path[2],form);
   const k=fields.find(k=>!tried.has(k)&&a.values[k]!==undefined);if(!k)break;tried.add(k);h.change(k,a.values[k]);const n=h.state().routes[s.group].values;const lost=Object.keys(v).filter(x=>x!=='checked'&&v[x]!==undefined&&n[x]===undefined);if(lost.length)log.push({set:k,lost});
  }
  const v=h.state().routes[s.group].values,actual=C.inspect({path:a.path,values:v},form),miss=C.fields(s,v,o,a.path[2],form).filter(k=>a.values[k]!==undefined&&v[k]!==a.values[k]);
  results.push({name,path:a.path,form,expected:expected[i],actual:actual.severity,missing:miss,resets:log,why:actual.severity===expected[i]?[]:actual.blocks[0][1].slice(1)});
 }
 return {cases:results.length,matched:results.filter(x=>x.actual===x.expected).length,withResets:results.filter(x=>x.resets.length).length,missing:results.filter(x=>x.missing.length).length,results};
};
const r=formSequence(fs.readFileSync(path.resolve(__dirname,'../collaboration-v78.js'),'utf8'),fs.readFileSync(path.resolve(__dirname,'v93_practical_audit.test.cjs'),'utf8'));if(r.cases!==24||r.matched!==24||r.withResets||r.missing)throw Error(JSON.stringify(r));console.log(JSON.stringify(r,null,2));
