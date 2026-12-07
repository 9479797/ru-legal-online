/* Two parallel review modes share one card/step renderer; Sale uses a purple accent only.
 * Legal statuses and the Promotion route graph are not altered by this UI layer.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx={window:{}};
for(const f of ['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js','presale-legal.js','presale-platforms.js','promotion-audit.js','landing-review.js','sale-audit.js','sale-ui.js','sale-flow.js'])vm.runInNewContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const D=ctx.window.SCHEMA,U=ctx.window.SaleUI,A=ctx.window.SaleAudit,L=ctx.window.LandingReview,F=ctx.window.SaleFlow;
assert.equal(D.goals.length,10);
let places=0,modeCases=0;
for(const g of D.goals){
 const nodes=F.build(D,g.id);assert(nodes.length>0,'No Sale options for '+g.id);places+=nodes.length;
 for(const p of nodes){
  assert(p.saleNode&&p.saleKind==='place'&&p.children.length===3,'Shared card structure missing '+g.id+'/'+p.id);
  assert.equal(p.risk,'g','Sale card style must not mislabel legal risk');
  for(const m of p.children){
   modeCases++;
   const d=F.inspect(D,g.id,p.id,m.id,{product:'material',format:'file'});
   assert(d.destination?.requirement&&d.destination?.risk&&d.destination?.fix&&d.destination?.law,'Landing legal review incomplete '+g.id+'/'+p.id);
   assert(d.modeCheck?.risk&&d.modeCheck?.fix&&d.modeCheck?.law,'Message-type review incomplete '+g.id+'/'+p.id+'/'+m.id);
   const html=F.renderResult(D,g.id,p.id,m.id,s=>String(s),{product:'material',format:'file'});
   const summary=F.summary(D,g.id,p.id,m.id,'ИП',{product:'material',format:'file'});
   assert(html.includes('Правовая квалификация')&&html.includes('Что проверить и исправить'));
   assert(summary.blocks.some(x=>x[1].includes(d.destination.requirement)),'Legal requirement must survive the v70 report redesign');
   assert(html.includes(d.destination.requirement),'Legal requirement missing on screen');
   assert(summary.blocks.some(x=>x[0]==='Главное условие'),'Brief conclusion missing');
   assert(summary.blocks.some(x=>x[0]==='Нормативное основание'));
  }
 }
}
assert.equal(places,28,'Five book destinations plus 23 other goal locations');
assert.equal(modeCases,84,'Three message modes for every place/step');
const edges=A.matrix(D,U.locations);
assert.equal(edges.length,508,'All promotion destination handoffs must stay mapped');
assert.equal(edges.filter(x=>x.kind==='unresolved').length,0);
assert.equal(edges.filter(x=>x.kind==='sale').length,419);
assert.equal(edges.filter(x=>x.kind==='intermediate').length,88);
assert.equal(edges.filter(x=>x.kind==='no_purchase').length,1);
assert.equal(Object.keys(L.rules).length,9);
const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'frontend.css'),'utf8');
assert(html.includes('id="scope"')&&html.includes('option value="promotion"')&&html.includes('option value="sale"'));
assert(html.includes('window.SaleFlow.renderResult')&&html.includes("S.scope === 'sale'"));
assert(html.includes('const sel = selected === n.id, saleNode=!!n.saleNode;')&&html.includes('function step('),'Sale cards must use the shared Promotion card and step renderer');
assert(css.includes('.route-board.sale-board')&&css.includes('#685ad4')&&css.includes('#8A63DE'));
assert(!html.includes('sale-choice'),'Old non-matching button grid must not return');
console.log(JSON.stringify({status:'PASS',goals:10,places,modeCases,promotionHandoffs:edges.length,kinds:{sale:419,intermediate:88,no_purchase:1,unresolved:0}}));

// v75 activation is tested separately from the historical inventory.
require('./v75_practical.test.js');
