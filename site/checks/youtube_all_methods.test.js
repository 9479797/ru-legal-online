/* YouTube — шесть способов и 54 состояния первой цели. Структурный тест, не правовое заключение. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../',c={window:{}};
for(const file of ['data.js','instagram-legal.js','route-matrix.js'])
  vm.runInNewContext(fs.readFileSync(root+file,'utf8'),c,{filename:file});
const D=c.window.SCHEMA,p=D.start.book.find(x=>x.id==='youtube');
assert(p,'Площадка YouTube отсутствует');
const expected=['yt-expert','yt-desc','yt-blogger','yt-move','book-yt-tg','yt-vpn'];
assert.deepEqual(Array.from(p.children,n=>n.id),expected,'Состав сценариев YouTube изменился');
const inv=JSON.parse(fs.readFileSync(root+'checks/goal1-route-inventory.json','utf8'));
const saved=inv.rows.filter(x=>x.platform==='youtube');
assert.equal(saved.length,6,'Не все сценарии YouTube присутствуют в реестре');
const count={conditional:0,'not-applicable':0,terminal:0};
for(const b of p.children){
 const row=D.routeMatrix.rows.find(x=>x.platform==='youtube'&&x.method===b.id);
 const previous=saved.find(x=>x.method===b.id);
 assert(row&&previous,b.id+' отсутствует в матрице или реестре');
 assert.equal(row.destinations.length,9);
 assert.equal(new Set(row.destinations.map(x=>x.id)).size,9);
 assert(b.name&&b.short,b.id+' — пустая карточка');
 assert(['g','y','r'].includes(b.risk),b.id+' — неизвестный риск');
 const warning=!!(b.why||b.uncommitted);
 if(warning)assert(!b.dest?.length,b.id+' — предупреждение с продолжением');
 else assert(b.dest?.length,b.id+' — нет продолжения');
 for(const cell of row.destinations){
   const state=warning?'terminal':b.dest.includes(cell.id)?'conditional':'not-applicable';
   assert.equal(cell.state,state,b.id+'/'+cell.id+' — неверное состояние');
   assert.equal(previous.targets[cell.id],state,b.id+'/'+cell.id+' — устаревший реестр');
   assert(cell.reason?.trim(),b.id+'/'+cell.id+' — отсутствует объяснение');
   if(state==='conditional'){
      assert(D.bookPlaces[cell.id],b.id+'/'+cell.id+' — место назначения отсутствует');
      assert(b.routeConditions?.[cell.id]?.trim(),b.id+'/'+cell.id+' — отсутствует условие');
   }
   count[state]++;
 }
}
assert.deepEqual(count,{conditional:25,'not-applicable':20,terminal:9},'Изменились 54 состояния YouTube');
const find=id=>p.children.find(x=>x.id===id);
assert.deepEqual(Array.from(find('yt-move').dest),['vk','rutube']);
assert(find('yt-move').republish===true,'Копия видео не должна выглядеть как перенос аудитории');
assert.deepEqual(Array.from(find('book-yt-tg').dest),['tg']);
assert(!find('yt-vpn').dest?.length&&find('yt-vpn').why?.length,'Предупреждение о VPN должно быть терминальным');
console.log(JSON.stringify({platform:'youtube',methods:6,cells:54,...count}));
