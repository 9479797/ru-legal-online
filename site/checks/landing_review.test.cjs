/* Single advertising path and destination review: 30.11.2026 DRAFT.
 * Verify every existing promotion handoff without granting campaign approval.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),c={window:{}};
for(const name of ['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js','telegram-funnels.js','p0-legal-review.js','presale-legal.js','presale-platforms.js','promotion-audit.js','landing-review.js'])
 vm.runInNewContext(fs.readFileSync(path.join(root,name),'utf8'),c,{filename:name});
const D=c.window.SCHEMA,L=c.window.LandingReview;
assert.equal(D.goals.length,10);
assert.equal(Object.keys(L.rules).length,9);
assert.equal(Object.values(L.rules).reduce((n,x)=>n+Object.keys(x).length,0),23);
const actual={offer:0,intermediate:0,no_purchase:0,unknown:0},byGoal={};
for(const g of D.goals){
 const counts={offer:0,intermediate:0,no_purchase:0,unknown:0};
 for(const p of D.start[g.id]||[])for(const method of p.children||[])for(const destination of method.dest||[]){
  const dest=typeof destination==='string'?destination:destination.id;
  const classification=L.classify(g.id,dest);
  assert(['offer','intermediate','no_purchase'].includes(classification),`Unknown ${g.id}/${p.id}/${method.id}/${dest}`);
  actual[classification]++;counts[classification]++;
  const content=L.render(g.id,dest,x=>String(x).replace(/[&<>\"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])),{format:'file',product:'material'});
  const blocks=L.summaryBlocks(g.id,dest,{format:'file',product:'material'});
  assert(content.includes('data-landing-kind="'+classification+'"'),'Incorrect route check');
  assert(content.includes('не разрешение рекламы'),'Automatic approval claim');
  assert.equal(blocks.length,1);
  assert(Array.isArray(blocks[0][1]) && blocks[0][1].length>=4);
  if(classification==='offer')assert(content.includes('ст. 8 № 38-ФЗ'),'Missing conditional distance-ad check');
  else assert(!content.includes('ст. 8 № 38-ФЗ'),'Unwarranted remote-sale check on intermediary');
 }
 byGoal[g.id]=counts;
}
assert.deepEqual(actual,{offer:419,intermediate:88,no_purchase:1,unknown:0});
assert.equal(Object.values(actual).reduce((n,x)=>n+x,0),508);
for(const g of Object.keys(L.rules))for(const [place,r]of Object.entries(L.rules[g])){
 assert(r.requirement&&r.risk&&r.fix&&r.law,`${g}/${place} lost a legal dimension`);
 const d=L.details(g,place);
 assert.equal(d.kind,'offer');assert.equal(d.risk,r.risk);
}
assert.equal(L.details('book','market',{product:'site_access',format:'file'}).kind,'offer');
assert.equal(L.details('book','site',{product:'site_access'}).title.includes('доступ к содержимому сайта'),true);
for(const invalid of ['none','tg','vk','rutube'])assert.notEqual(L.classify('book',invalid),'offer');
assert.equal(L.classify('marathon','marchat'),'intermediate');
assert.equal(L.details('consult','consmed').kind,'offer');
assert.equal(L.details('consult','conslay').kind,'offer');
assert.equal(L.details('partner','pcontract').kind,'offer');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(html.includes('id="scope"')&&html.includes('option value="promotion"')&&html.includes('option value="sale"'),'Both review modes must be available');
assert(html.includes('>Что рекламируем</label>')&&html.includes('Что продаём'),'Mode-specific product label missing');
assert(html.includes('window.SaleFlow.renderResult')&&html.includes('document.body.dataset.routeScope = S.scope'),'Sale review must use shared renderer and separate scope');
assert(html.includes('data-book-scope')===false&&html.includes('data-sale-place')===false,'Old custom sale controls must not return');
assert(html.includes('<script src="landing-review.js"></script>'));
assert(html.includes('landingReview(p)'));
assert(html.includes('LandingReview?.summaryBlocks'));
assert(html.includes("S.scope === 'sale' ? 'sale' : 'promotion'"));
const book=fs.readFileSync(path.join(root,'book-ui.js'),'utf8');
assert(!book.includes('data-book-scope'),'Unreachable link to deleted tab');
const out={status:'PASS',goals:10,legalDestinationRules:23,promotionDestinations:508,kinds:actual};
console.log(JSON.stringify(out));
