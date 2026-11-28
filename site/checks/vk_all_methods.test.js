/* VK: 11 способов и 99 состояний цели book. Структурный тест, не юридическое заключение. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',c={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),c,{filename:file});
const D=c.window.SCHEMA,p=D.start.book.find(x=>x.id==='vk');
assert(p,'VK отсутствует в первой цели');
const expected=['vk-expert','vk-post','vk-shop','vk-mail','vk-ads','vk-adblogger','vk-posev','vk-donut','vk-promo','vk-tg','vk-reply'];
assert.deepEqual(Array.from(p.children,x=>x.id),expected,'Состав VK изменён');
assert.equal(D.routeMatrix.targets.length,9);
const counts={conditional:0,'not-applicable':0,terminal:0};
const seen=new Set();
for(const b of p.children){
  const key='vk/'+b.id;
  assert(!seen.has(key),'Дублируется способ '+key);
  seen.add(key);
  const row=D.routeMatrix.rows.find(r=>r.platform==='vk'&&r.method===b.id);
  assert(row,'Нет строки матрицы '+key);
  assert.equal(row.destinations.length,9);
  assert.equal(new Set(row.destinations.map(x=>x.id)).size,9);
  assert(b.name&&b.short,'Пустое название или описание: '+key);
  assert(['g','y','r'].includes(b.risk),'Некорректный риск: '+key);
  const warning=Boolean(b.why||b.uncommitted);
  if(warning)assert(!b.dest?.length,'У предупреждения есть продолжение '+key);
  else assert(b.dest?.length,'У способа нет продолжения '+key);
  for(const cell of row.destinations){
    assert(D.routeMatrix.targets.includes(cell.id),'Неизвестное назначение '+key);
    const expectedState=warning?'terminal':b.dest.includes(cell.id)?'conditional':'not-applicable';
    assert.equal(cell.state,expectedState,key+'/'+cell.id+' — расхождение состояния');
    assert(cell.reason?.trim(),'Нет объяснения '+key+'/'+cell.id);
    if(cell.state==='conditional'){
      assert(D.bookPlaces[cell.id],'Нет места назначения '+key+'/'+cell.id);
      assert(b.routeConditions?.[cell.id],'Нет условия перехода '+key+'/'+cell.id);
    }
    counts[cell.state]++;
  }
}
assert.deepEqual(counts,{conditional:58,'not-applicable':41,terminal:0},'Изменились 99 состояний VK');
const find=id=>p.children.find(b=>b.id===id);
assert.deepEqual(Array.from(find('vk-shop').dest),['vkshop']);
assert.deepEqual(Array.from(find('vk-donut').dest),['donut']);
assert.deepEqual(Array.from(find('vk-tg').dest),['tg']);
assert(find('vk-reply').dest.includes('none'),'Нет ответа без покупки');
assert(find('vk-promo').dest.includes('none'),'Нет розыгрыша без покупки');
const inventory=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inventory.rows.filter(x=>x.platform==='vk');
assert.equal(saved.length,expected.length,'Реестр VK содержит неверное число способов');
for(const entry of saved){
 const live=D.routeMatrix.rows.find(x=>x.platform==='vk'&&x.method===entry.method);
 assert(live,'Нет способа '+entry.method);
 for(const cell of live.destinations)
   assert.equal(entry.targets[cell.id],cell.state,entry.method+'/'+cell.id+' — реестр устарел');
}
console.log(JSON.stringify({platform:'vk',methods:11,cells:99,...counts}));
