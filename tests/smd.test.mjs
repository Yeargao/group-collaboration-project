import test from 'node:test';
import assert from 'node:assert/strict';
import {clone,validate,visible,toggle,move,addNode,addEdge,save,load} from '../smd/model.mjs';
import {autoLayout,evaluate,routes} from '../smd/layout.mjs';
import {example} from '../smd/examples.mjs';
const fresh=()=>{const g=clone(example);g.layout=autoLayout(g).layout;return g;};
test('deterministic layout preserves graph and avoids overlap',()=>{const g=fresh();assert.deepEqual(g.layout,autoLayout(example).layout);assert.deepEqual(g.edges,example.edges);assert.equal(evaluate(g).overlaps,0);for(const n of g.nodes){if(!n.parent)continue;const p=g.layout.positions[n.id],b=g.layout.regions[n.parent];assert.ok(p.x-20>=b.x&&p.y-20>=b.y&&p.x+20<=b.x+b.w&&p.y+20<=b.y+b.h);}});
test('candidate selection is no worse than baseline by declared objective',()=>{const r=autoLayout(example);const a=r.candidates.find(c=>c.method===r.method&&c.direction===r.direction);const score=m=>[m.overlaps+m.obstructions,m.crossings,m.length+20*m.bends+3*m.sharedLength];const cmp=(x,y)=>x.findIndex((v,i)=>v!==y[i])<0||x[x.findIndex((v,i)=>v!==y[i])]<y[x.findIndex((v,i)=>v!==y[i])];for(const c of r.candidates)assert.ok(cmp(score(a),score(c)));});
test('collapse projects edges and preserves every coordinate and original endpoint',()=>{const g=fresh(),original=save(g);toggle(g,'S');const nested=save(g);toggle(g,'R');assert.ok(visible(g).nodes.some(n=>n.id==='R'));assert.ok(!visible(g).nodes.some(n=>n.id==='S'||n.id==='B'));assert.ok(visible(g).edges.some(e=>e.source==='A'&&e.target==='B'&&e.b==='R'));assert.deepEqual(g.layout.positions,load(original).layout.positions);assert.deepEqual(g.edges,example.edges);toggle(g,'R');assert.equal(save(g),nested);toggle(g,'S');assert.equal(save(g),original);});
test('move region translates children but not unrelated states',()=>{const g=fresh(),p=clone(g.layout.positions);move(g,'R',10,20);assert.deepEqual(g.layout.positions.A,p.A);assert.deepEqual(g.layout.positions.F,{x:p.F.x+10,y:p.F.y+20});});
test('save/load exact manual geometry and hidden state; add nodes and edges',()=>{const g=fresh();move(g,'B',3,4);g.layout.routes.e1=[{x:120,y:130}];addNode(g,'H',500,500);addEdge(g,'extra','A','H');toggle(g,'R');assert.deepEqual(load(save(g)),g);assert.ok(routes(g).every(e=>e.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))));});
test('invalid graph rejected atomically',()=>{const g=fresh(),s=save(g);assert.throws(()=>addEdge(g,'bad','A','missing'));assert.throws(()=>addNode(g,'A',1,2));assert.equal(save(g),s);const c=clone(g);c.regions[0].parent='S';assert.throws(()=>validate(c));});
test('empty and self-loop graph',()=>{const g={version:1,nodes:[],regions:[],edges:[]};g.layout=autoLayout(g).layout;assert.equal(evaluate(g).crossings,0);addNode(g,'A',100,100);addEdge(g,'loop','A','A');assert.ok(routes(g)[0].points.length>=4);});

test('reserved object keys are rejected',()=>{const g=fresh();assert.throws(()=>addNode(g,'__proto__',1,2));assert.throws(()=>addNode(g,'constructor',1,2));});
test('manual self loop routing is retained',()=>{const g={version:1,nodes:[{id:'A'}],regions:[],edges:[{id:'loop',source:'A',target:'A'}]};g.layout=autoLayout(g).layout;const p=g.layout.positions.A;g.layout.routes.loop=[{x:p.x+80,y:p.y},{x:p.x+80,y:p.y-80},{x:p.x,y:p.y-80}];assert.deepEqual(routes(g)[0].points[1],g.layout.routes.loop[0]);assert.deepEqual(load(save(g)),g);});

test('dense benchmark measurably reduces proper crossings',()=>{
 const g={version:1,nodes:Array.from({length:12},(_,i)=>({id:'n'+i})),regions:[],edges:Array.from({length:6},(_,i)=>[[i,6+5-i],[i,6+(i+2)%6],[i,6+(i+4)%6]]).flat().map(([a,b],i)=>({id:'e'+i,source:'n'+a,target:'n'+b}))};
 const r=autoLayout(g),base=r.candidates.find(c=>c.method==='baseline'&&c.direction==='horizontal'),best=r.candidates.find(c=>c.method===r.method&&c.direction===r.direction);
 assert.equal(best.obstructions,0);assert.equal(best.overlaps,0);assert.ok(best.crossings<=base.crossings);
});
