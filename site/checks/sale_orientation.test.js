/* Regression after removing the standalone Sale tab, 30.11.2026.
 * The historical book product selection remains; sale-only navigation is gone.
 */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',c={window:{}};
for(const f of ['data.js','route-matrix.js','book-ui.js','landing-review.js'])vm.runInNewContext(fs.readFileSync(root+f,'utf8'),c);
const D=c.window.SCHEMA,L=c.window.LandingReview;
const html=fs.readFileSync(root+'index.html','utf8');
assert(!html.includes('id="scope"'));
assert(!html.includes('function changeScope('));
assert(!html.includes('data-book-scope'));
assert(html.includes("S.scope = 'promotion'"));
assert.equal((html.match(/id="book-settings"/g)||[]).length,1);
assert(html.indexOf('id="book-settings"')<html.indexOf('id="steps"'));
const S={goal:'book',scope:'promotion',format:'file',product:'site_access',sample:false,salePlace:'donut',saleChosen:true,path:['telegram','tg-reply','site']};
const ui=c.window.BookUI.create({D,S,esc:String,curForm:()=>D.forms[0],saveBar:()=>''});
const destination={id:'site',name:'Свой сайт'};
assert(ui.outcome(null,destination).includes('Гигиена беременности'),'Approved hosted-access description disappeared');
assert(!ui.outcome(null,destination).includes('data-book-scope'),'Obsolete cross-tab button remains');
assert.equal(L.details('book','site',{product:'site_access'}).kind,'offer');
assert.equal(L.details('book','donut',{product:'site_access'}).kind,'offer');
assert.equal(L.classify('book','tg'),'intermediate');
assert.equal(L.classify('book','none'),'no_purchase');
console.log('PASS: legacy Sale UI removed, book formats and hosted-access advertisement paths remain available.');
