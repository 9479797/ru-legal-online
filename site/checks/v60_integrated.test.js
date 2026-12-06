'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');const root=path.join(__dirname,'..');
function load(file,stop){const c={window:{}};for(const m of fs.readFileSync(path.join(root,file),'utf8').matchAll(/<script src="([^"]+)"/g)){vm.runInNewContext(fs.readFileSync(path.join(root,m[1]),'utf8'),c);if(m[1]===stop)break;}return c.window;}
const a=load('index.html','responsibility-v59.js'),b=load('markirovka.html','markirovka.js');
assert.equal(JSON.stringify(a.SCHEMA.fines),JSON.stringify(b.SCHEMA.fines));assert.equal(Object.keys(a.SCHEMA.fines).length,24);
for(const method of b.MARK.methods)for(const id of ['registry','publish'])assert(b.MARK.steps.find(s=>s.id===id).methods.includes(method.id));
const inventory=Object.entries(a.SCHEMA.start).flatMap(([g,as])=>as.flatMap(a=>a.children.map(n=>[g,a.id,n.id,n.risk,n.dest||[],n.fines||[]])));assert.equal(inventory.length,400);assert.equal(inventory.reduce((s,n)=>s+n[4].length,0),529);assert.equal(inventory.filter(n=>!n[4].length).length,83);assert.deepEqual(JSON.parse(JSON.stringify(inventory)),JSON.parse(fs.readFileSync(path.join(__dirname,'v53-inventory.json'),'utf8')));
console.log('PASS v60: 24 shared liability records; registry and publish for all three methods; unchanged promotion inventory.');
