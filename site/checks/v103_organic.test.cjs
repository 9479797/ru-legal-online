const assert=require('node:assert/strict');const D=require('../organic-data.js');
const base={format:'ugc',platform:'vk',date:'2027-01-01',distribution:'client',content:'neutral',pay:'work',obligation:'none',sponsor:'no',object:'ordinary',profession:'ordinary',resource:'clear',registry:'clear',checked:'yes'};
const e=(x)=>D.evaluate({...base,...x});
assert.equal(D.formats.length,6);assert.equal(D.platforms.length,11);
for(const f of D.formats)for(const k of ['mechanism','pay','neutral','ad','contract','good','bad','risk'])assert(f[k]?.length>20);
assert.equal(e({}).risk,'g');assert.equal(e({content:'promote'}).risk,'y');assert.equal(e({content:'promote'}).classification,'ad');
for(const platform of ['instagram','tg','youtube']){for(const content of ['promote','neutral','unknown']){let r=e({platform,content});assert.equal(r.risk,content==='promote'?'r':'y');}assert.equal(e({platform,obligation:'promotion'}).risk,'r');assert.equal(e({platform,sponsor:'promo'}).risk,'r');}
assert.equal(e({platform:'tg',date:'2026-12-30',content:'promote'}).risk,'r');
assert.match(e({platform:'tg',date:'2026-12-30',content:'promote'}).red.join(' '),/переходный/);
assert.match(e({platform:'tg',date:'2027-01-01',content:'promote'}).red.join(' '),/01.01.2027/);
assert.equal(e({platform:'private',distribution:'private'}).risk,'g');assert.equal(e({platform:'private',distribution:'private'}).classification,'private');
assert.equal(e({platform:'private',distribution:'private',content:'promote'}).risk,'y');
assert.equal(e({platform:'private',distribution:'own'}).risk,'y');assert.equal(e({platform:'vk',distribution:'private'}).risk,'y');
assert.equal(e({platform:'tiktok',content:'neutral'}).risk,'y');assert.equal(e({platform:'other',content:'promote'}).risk,'y');
assert.equal(e({content:'promote',registry:'missing'}).risk,'r');assert.equal(e({content:'promote',resource:'blocked'}).risk,'r');assert.equal(e({content:'promote',object:'prohibited'}).risk,'r');
assert.equal(e({profession:'medical'}).risk,'y');assert.equal(e({platform:'private',distribution:'private',profession:'medical'}).risk,'y');
assert.equal(e({object:'special'}).risk,'y');assert.equal(e({pay:'exposure'}).risk,'y');assert.equal(e({pay:'barter'}).risk,'y');assert.equal(e({content:'unknown'}).risk,'y');assert.equal(e({checked:'unknown'}).risk,'y');assert.equal(e({distribution:'both'}).risk,'y');assert.equal(e({date:''}).risk,'y');
let counts={g:0,y:0,r:0},cases=0;for(const f of D.formats)for(const p of D.platforms)for(const content of ['neutral','promote','unknown'])for(const obligation of ['none','promotion','publish','unknown'])for(const date of ['2026-12-30','2027-01-01']){const r=e({format:f.id,platform:p.id,content,obligation,date,distribution:p.id==='private'?'private':'own'});assert(r.reasons.length&&r.actions.length&&r.marking);if(['tg','youtube','instagram'].includes(p.id)&&(content==='promote'||obligation==='promotion'))assert.equal(r.risk,'r');if(r.risk==='g')assert.equal(r.red.length+r.yellow.length,0);counts[r.risk]++;cases++;}
console.log(JSON.stringify({cases,counts,formats:D.formats.length,platforms:D.platforms.length},null,2));
