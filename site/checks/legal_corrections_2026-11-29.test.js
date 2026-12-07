/* Regression gate for the legal amendments of 29.11.2026.
 * Checks wording and review statuses, not legality of a specific campaign.
 */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = __dirname + '/../';
const context = {window:{}};
for(const name of ['data.js','instagram-legal.js','consult-legal.js','youtube-funnels.js',
  'telegram-funnels.js','p0-legal-review.js','route-matrix.js']){
  vm.runInNewContext(fs.readFileSync(root+name,'utf8'),context,{filename:name});
}
const D = context.window.SCHEMA;
const data = fs.readFileSync(root+'data.js','utf8');
const index = fs.readFileSync(root+'index.html','utf8');
assert.equal(D.goals.length,10);
assert(D.goals.every(g=>g.ready===true && ['partial','pending'].includes(g.legal_review_state)),
  'Technical readiness and legal-review state must be separate');
assert.equal(D.goals.find(g=>g.id==='book').legal_review_state,'partial');
assert(D.goals.filter(g=>g.legal_review_state==='pending').length>=8);
assert(index.includes('id="legal-review-status"'));
assert(index.includes('goal.legal_review_state'));
assert(index.includes('v77 — проект правок интерфейса · основа v76, утверждена 07.12.2026') && index.includes('Конкретную рекламную кампанию необходимо проверить отдельно.') && index.includes('Конкретная кампания не проверена'), 'Approved site must still flag unverified real campaigns');
assert(!data.includes('Любой пост со ссылкой на покупку маркируется'));
assert(!data.includes('Каждый пост партнёра со ссылкой — реклама'));
assert(!data.includes('Образ медицинского работника запрещён в рекламе всего, что не является медицинской услугой, лекарством или медизделием'));
assert(data.includes('средств личной гигиены'));
assert(data.includes('для радио — от 3 секунд'));
const calendar=D.calendar;
const register=calendar.find(x=>x.when.includes('10 рабочих дней'));
assert(register && register.law.includes('1963'), 'RKN entry deadline must be 10 working days after threshold');
assert(!calendar.some(x=>x.what.includes('Пока пост висит — отчёт за каждый месяц')),
  'Do not count permanent ads as automatically requiring monthly reports');
assert(calendar.some(x=>x.what.includes('в течение года со дня исполнения обязательства')),
  'Contract-performance reporting nuance is missing');
const sell=D.start.adsell.flatMap(p=>p.children||[]);
const exchange=sell.find(x=>x.id==='a-exchange');
assert(exchange && exchange.details.includes('может выполнять часть задач'));
assert(!exchange.details.includes('Платформа берёт на себя'));
console.log('Legal corrections: classifications, RKN working days, ORД deadlines, medical/BAD text and 10 goal statuses pass text regression.');
