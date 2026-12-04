import test from 'node:test';import assert from 'node:assert/strict';
import {sample} from '../fixtures/sample.js';
import {initialLayout,visibleGraph,toggleRegion} from '../src/hierarchy.js';
import {routeVisibleEdges} from '../src/routing.js';
import {optimizeLayout,geometryView,resolvedRoutes,signature,routeStrategy} from '../src/optimize.js';
import {evaluateGeometry,compareQuality} from '../src/quality.js';
import {serialize,deserialize} from '../src/storage.js';
const make=graph=>({version:1,graph:structuredClone(graph),layout:optimizeLayout(graph).layout});
test('whole-graph routed selection no worse than previous primary by common score',()=>{
 const baseline={version:1,graph:sample,layout:initialLayout(sample)};
 const v=geometryView(baseline),old=evaluateGeometry(v,routeVisibleEdges(v,baseline.layout),sample);
 const doc=make(sample),next=geometryView(doc),actual=evaluateGeometry(next,resolvedRoutes(doc),sample);
 assert.ok(compareQuality(actual,old)<=0);assert.deepEqual(optimizeLayout(sample),optimizeLayout(sample));
});
test('bend contacts counted once and shared lengths measured',()=>{
 const graph={nodes:[],regions:[]},v={nodes:[],regions:[],edges:[{id:'a'},{id:'b'},{id:'c'}]};
 const p=new Map([['a',[{x:0,y:0},{x:10,y:0},{x:10,y:10}]],['b',[{x:5,y:-5},{x:10,y:0},{x:15,y:5}]],['c',[{x:2,y:0},{x:7,y:0}]]]);
 const m=evaluateGeometry(v,p,graph);assert.ok(m.contacts>=1);assert.equal(m.sharedLength,5);
});
test('exact resolved routes survive save/load; cache invalidates on geometry and visibility changes',()=>{
 const doc=make(sample),p=resolvedRoutes(doc),loaded=deserialize(serialize(doc));
 assert.deepEqual(resolvedRoutes(loaded),p);assert.equal(loaded.layout.resolved.signature,signature(loaded));
 loaded.layout.positions.A.x+=10;resolvedRoutes(loaded);assert.equal(loaded.layout.resolved.signature,signature(loaded));
 toggleRegion(loaded,'R');const c=resolvedRoutes(loaded);assert.equal(c.size,visibleGraph(loaded).edges.length);
 toggleRegion(loaded,'R');assert.equal(resolvedRoutes(loaded).size,sample.edges.length);
});
test('100, 200, 500-node sparse graph placement is bounded and complete',()=>{
 for(const n of [100,200,500]){const graph={nodes:Array.from({length:n},(_,i)=>({id:'n'+i,parentId:null})),regions:[],edges:Array.from({length:n-1},(_,i)=>({id:'e'+i,source:'n'+i,target:'n'+(i+1)}))};
 const result=optimizeLayout(graph);assert.equal(result.bounded,true);assert.equal(Object.keys(result.layout.positions).length,n);assert.equal(Object.keys(result.layout.routes).length,n-1);const paths=resolvedRoutes({graph,layout:result.layout});assert.equal(paths.size,n-1);assert.ok([...paths.values()].every(p=>p.length>=2));}
});

test('true crossing at a bend is distinguished from a tangent contact',()=>{
 const v={nodes:[],regions:[],edges:[{id:'a'},{id:'b'}]},g={nodes:[],regions:[]};
 const p=new Map([['a',[{x:-10,y:0},{x:0,y:0},{x:0,y:10}]],['b',[{x:-10,y:10},{x:10,y:-10}]]]);
 const m=evaluateGeometry(v,p,g);assert.equal(m.crossings,1);assert.equal(m.contacts,0);
});
test('refinement keeps manual control points and cannot worsen its primary seed',()=>{
 const doc={version:1,graph:structuredClone(sample),layout:initialLayout(sample)};doc.layout.routes.e1={manual:true,waypoints:[{x:20,y:30}]};
 const v=geometryView(doc),old=routeStrategy(doc,'id'),next=routeStrategy(doc,'refine-id');assert.deepEqual(next.get('e1'),old.get('e1'));assert.ok(compareQuality(evaluateGeometry(v,next,doc.graph),evaluateGeometry(v,old,doc.graph))<=0);
});
