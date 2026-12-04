import {initialLayout,visibleGraph} from './hierarchy.js';
import {compareLayouts,baselineLayout} from './layout.js';
import {routeVisibleEdges} from './routing.js';
import {evaluateGeometry,compareQuality} from './quality.js';
import {arrange} from '../smd/layout.mjs';
const transpose=l=>{const out=structuredClone(l);for(const p of Object.values(out.positions))[p.x,p.y]=[p.y,p.x];for(const p of Object.values(out.regions)){[p.x,p.y]=[p.y,p.x];[p.width,p.height]=[p.height,p.width];}return out;};
export function geometryView(doc){const v=visibleGraph(doc);return {...v,parent:new Map([...doc.graph.nodes,...doc.graph.regions].map(n=>[n.id,n.parentId])),regions:v.regions.map(r=>({...r,bounds:doc.layout.regions[r.id]}))};}
export function alternativePlacement(graph,method,direction){
 const g={nodes:graph.nodes.map(n=>({id:n.id,parent:n.parentId})),regions:graph.regions.map(n=>({id:n.id,parent:n.parentId})),edges:graph.edges};
 const l=arrange(g,method,direction);
 return {positions:Object.fromEntries(Object.entries(l.positions)),regions:Object.fromEntries(Object.entries(l.regions).map(([id,b])=>[id,{x:b.x,y:b.y,width:b.w,height:b.h,collapsed:false}])),routes:Object.fromEntries(graph.edges.map(e=>[e.id,{manual:false,waypoints:[]}]))};
}
// The previous primary placement is always a candidate. Full routed scoring
// is deliberately bounded; large graphs retain the existing scalable placement.
export function optimizeLayout(graph){
 const n=graph.nodes.length+graph.regions.length,m=graph.edges.length;
 const baseline=initialLayout(graph,n>150||m>500?baselineLayout:undefined);
 if(n>60||m>100)return {layout:baseline,selected:'bounded-primary',candidates:[],bounded:true};
 const candidates=[],seen=new Set();let best;
 function offer(name,layout){
  const key=JSON.stringify([layout.positions,layout.regions]);if(seen.has(key))return;seen.add(key);
  const v=geometryView({graph,layout});let winner;
  for(const order of (m<=40?['id','reverse','long']:['id'])){
   const routes=routeVisibleEdges(v,layout,order),metrics=evaluateGeometry(v,routes,graph);
   const item={name,order,metrics,layout,routes};
   if(!winner||compareQuality(metrics,winner.metrics)<0)winner=item;
  }
  candidates.push({name,order:winner.order,metrics:winner.metrics});
  if(!best||compareQuality(winner.metrics,best.metrics)<0)best=winner;
 }
 offer('primary',baseline);offer('primary-vertical',transpose(baseline));
 if(n<=40&&m<=65){
  for(const method of ['barycenter','median'])offer('alternative-'+method,alternativePlacement(graph,method,'horizontal'));
  offer('alternative-vertical',alternativePlacement(graph,'median','vertical'));
  offer('primary-second',initialLayout(graph,(ids,edges,sizes)=>{
   const {best,candidates}=compareLayouts(ids,edges,sizes);
   const other=candidates.filter(c=>c.eligible&&JSON.stringify(c.layout.positions)!==JSON.stringify(best.layout.positions)).sort((a,b)=>a.metrics.crossings-b.metrics.crossings||a.metrics.nodeHits-b.metrics.nodeHits||a.metrics.length-b.metrics.length)[0];
   return other?.layout??best.layout;
  }));
 }
 const layout=best.layout;layout.routingOrder=best.order;
 return {layout,selected:best.name,candidates,bounded:false};
}
export function signature(doc){const {positions,regions,routes,routingOrder}=doc.layout;return JSON.stringify([doc.graph,positions,regions,routes,routingOrder??'id']);}
export function resolvedRoutes(doc){
 const key=signature(doc),v=geometryView(doc),cache=doc.layout.resolved;
 if(cache?.signature===key&&v.edges.length===Object.keys(cache.paths).length&&v.edges.every(e=>Object.hasOwn(cache.paths,e.id)))return new Map(Object.entries(cache.paths));
 const paths=routeVisibleEdges(v,doc.layout,doc.layout.routingOrder??'id');
 doc.layout.resolved={signature:key,paths:Object.fromEntries(paths)};return paths;
}
