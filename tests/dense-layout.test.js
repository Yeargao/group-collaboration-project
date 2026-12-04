import test from 'node:test';
import assert from 'node:assert/strict';
import {compareLayouts,baselineLayout,scalableLayout,layoutMetrics} from '../src/layout.js';
import {randomCase} from '../fixtures/layout-cases.js';
import {relevantPrior} from '../src/routing.js';
import {serialize,deserialize} from '../src/storage.js';
import {initialLayout} from '../src/hierarchy.js';
test('dense rank search preserves old candidate quality and is deterministic',()=>{
 const {ids,edges,sizes}=randomCase(91,40,.22),old=compareLayouts(ids,edges,sizes,{denseSearch:false}),next=compareLayouts(ids,edges,sizes);
 assert.ok(next.candidates.some(c=>c.strategy.startsWith('dense-swap/')));
 assert.ok(next.best.metrics.crossings<=old.best.metrics.crossings);
 assert.ok(next.best.metrics.nodeHits<=next.candidates[0].metrics.nodeHits);
 assert.ok(next.best.metrics.overlapPairs<=next.candidates[0].metrics.overlapPairs);
 assert.deepEqual(next.best,compareLayouts(ids,edges,sizes).best);
});
test('large placement retains baseline quality constraints and all nodes',()=>{
 const {ids,edges,sizes}=randomCase(123,200,.015),base=layoutMetrics(ids,edges,sizes,baselineLayout(ids,edges,sizes)),out=scalableLayout(ids,edges,sizes),m=layoutMetrics(ids,edges,sizes,out);
 assert.equal(Object.keys(out.positions).length,ids.length);assert.ok(m.crossings<=base.crossings);assert.ok(m.nodeHits<=base.nodeHits);assert.ok(m.overlapPairs<=base.overlapPairs);
 for(let i=0;i<ids.length;i++)for(let j=0;j<i;j++){const a=out.positions[ids[i]],b=out.positions[ids[j]],s=sizes[ids[i]],t=sizes[ids[j]];assert.ok(a.x+s.w<=b.x||b.x+t.w<=a.x||a.y+s.h<=b.y||b.y+t.h<=a.y);}
});
test('spatial conflict window retains an old crossing among distant recent routes',()=>{
 const v={nodes:[{id:'a',x:0,y:0},{id:'b',x:100,y:0}]},edge={visibleSource:'a',visibleTarget:'b'};
 const crossing=[{x:50,y:-80},{x:50,y:80}],prior=[crossing,...Array.from({length:40},(_,i)=>[{x:1000+i,y:1000},{x:1100+i,y:1100}])];
 const chosen=relevantPrior(edge,v,prior);assert.equal(chosen.length,32);assert.ok(chosen.includes(crossing));assert.ok(!prior.slice(-32).includes(crossing));assert.deepEqual(chosen,relevantPrior(edge,v,prior));
});
test('new routing orders round-trip without changing the saved layout',()=>{
 const graph={nodes:[{id:'a',parentId:null},{id:'b',parentId:null}],regions:[],edges:[{id:'e',source:'a',target:'b'}]};
 for(const routingOrder of ['dense-spatial','dense-long']){const doc={version:1,graph,layout:{...initialLayout(graph),routingOrder}};assert.deepEqual(deserialize(serialize(doc)),doc);}
});
